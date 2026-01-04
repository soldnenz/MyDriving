use sqlx::PgPool;
use uuid::Uuid;
use chrono::{DateTime, Utc, Duration};
use tracing::{debug, info, error};

use crate::utils::errors::AppError;
use crate::services::notification::in_memory::InMemoryNotificationService;

/// Сервис для автоматической очистки и обработки просроченных бронирований
#[derive(Clone)]
pub struct BookingCleanupService {
    pool: PgPool,
}

impl BookingCleanupService {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Проверяет и обрабатывает занятия, которые инструктор не отметил как проведенные в течение 24 часов
    pub async fn check_unmarked_completed_lessons(&self) -> Result<usize, AppError> {
        debug!("Проверка неотмеченных занятий");
        let now = Utc::now();
        let cutoff_time = now - Duration::hours(24);

        // Находим завершенные занятия (end_time прошло более 24 часов назад),
        // которые еще не отмечены как completed или no_show
        #[derive(sqlx::FromRow)]
        struct UnmarkedBooking {
            id: Uuid,
            student_id: Uuid,
            instructor_id: Uuid,
            student_package_id: Option<Uuid>,
            start_time: DateTime<Utc>,
            end_time: DateTime<Utc>,
        }
        let unmarked_bookings: Vec<UnmarkedBooking> = sqlx::query_as::<_, UnmarkedBooking>(
            r#"
            SELECT 
                id, student_id, instructor_id, student_package_id, start_time, end_time
            FROM bookings
            WHERE end_time < $1
            AND end_time >= $2
            AND status NOT IN ('completed', 'no_show', 'cancelled', 'late_cancel')
            AND status IN ('confirmed', 'pending')
            "#
        )
        .bind(cutoff_time)
        .bind(cutoff_time - Duration::hours(1)) // Проверяем только последний час
        .fetch_all(&self.pool)
        .await?;

        debug!("Найдено {} неотмеченных занятий для проверки", unmarked_bookings.len());
        let mut processed = 0;

        for booking in unmarked_bookings {
            debug!("Обработка неотмеченного занятия: booking_id={}, end_time={:?}", booking.id, booking.end_time);
            
            // Возвращаем урок студенту, если был из пакета (в транзакции)
            if let Some(student_package_id) = booking.student_package_id {
                let mut tx = self.pool.begin().await?;
                
                // Возвращаем урок
                sqlx::query!(
                    r#"
                    UPDATE student_packages
                    SET 
                        lessons_used = GREATEST(0, lessons_used - 1),
                        lessons_remaining = lessons_remaining + 1,
                        updated_at = NOW()
                    WHERE id = $1
                    "#,
                    student_package_id
                )
                .execute(&mut *tx)
                .await?;
                
                tx.commit().await?;
                debug!("Урок возвращен в пакет: student_package_id={}", student_package_id);
            }

            // Обновляем статус (можно оставить как есть или пометить специальным статусом)
            // По требованию: "если инструктор не провел занятие, то это его косяк"
            // Оставляем статус как есть, но возвращаем урок

            // Создаем уведомления
            let notification_service = InMemoryNotificationService::new(self.pool.clone());
            if let Err(e) = notification_service
                .create_notification(
                    booking.student_id,
                    "Урок возвращен".to_string(),
                    "Инструктор не отметил занятие как проведенное в течение 24 часов. Урок возвращен вам.".to_string(),
                    "lesson_returned_auto",
                    Some(booking.id),
                )
                .await
            {
                error!("Ошибка создания уведомления для бронирования {}: {:?}", booking.id, e);
            } else {
                debug!("Уведомление создано для студента: booking_id={}", booking.id);
            }

            if let Err(e) = notification_service
                .create_notification(
                    booking.instructor_id,
                    "Занятие не отмечено".to_string(),
                    "Вы не отметили занятие как проведенное в течение 24 часов. Урок возвращен студенту.".to_string(),
                    "lesson_not_marked",
                    Some(booking.id),
                )
                .await
            {
                error!("Ошибка создания уведомления инструктору для бронирования {}: {:?}", booking.id, e);
            } else {
                debug!("Уведомление создано для инструктора: booking_id={}", booking.id);
            }

            processed += 1;
        }

        if processed > 0 {
            info!("✅ Обработано {} неотмеченных занятий", processed);
        }
        Ok(processed)
    }

    /// Проверяет и обрабатывает просроченные подтверждения переноса
    pub async fn check_expired_reschedules(&self) -> Result<usize, AppError> {
        debug!("Проверка просроченных переносов");
        let now = Utc::now();

        // Находим переносы, у которых истек дедлайн подтверждения
        #[derive(sqlx::FromRow)]
        struct ExpiredReschedule {
            id: Uuid,
            student_id: Uuid,
            instructor_id: Uuid,
            start_time: DateTime<Utc>,
            reschedule_deadline: Option<DateTime<Utc>>,
        }
        let expired: Vec<ExpiredReschedule> = sqlx::query_as::<_, ExpiredReschedule>(
            r#"
            SELECT id, student_id, instructor_id, start_time, reschedule_deadline
            FROM bookings
            WHERE status = 'reschedule_pending'
            AND reschedule_deadline < $1
            AND reschedule_deadline IS NOT NULL
            "#
        )
        .bind(now)
        .fetch_all(&self.pool)
        .await?;

        debug!("Найдено {} просроченных переносов", expired.len());
        let mut processed = 0;

        for booking in expired {
            debug!("Обработка просроченного переноса: booking_id={}, deadline={:?}", booking.id, booking.reschedule_deadline);
            
            // Обновляем статус на expired (или оставляем на прежнее время)
            // По требованию: "урок продолжается, но если инструктор не провел, то это его косяк"
            // Оставляем на прежнее время, но помечаем как expired для отслеживания
            sqlx::query!(
                r#"
                UPDATE bookings
                SET 
                    status = 'expired',
                    reschedule_proposed_start = NULL,
                    reschedule_proposed_end = NULL,
                    reschedule_deadline = NULL,
                    updated_at = NOW()
                WHERE id = $1
                "#,
                booking.id
            )
            .execute(&self.pool)
            .await?;

            // Создаем уведомления
            let notification_service = InMemoryNotificationService::new(self.pool.clone());
            notification_service
                .create_notification(
                    booking.student_id,
                    "Время подтверждения истекло".to_string(),
                    "Вы не подтвердили перенос в течение 24 часов. Занятие остается на прежнее время.".to_string(),
                    "reschedule_expired",
                    Some(booking.id),
                )
                .await?;

            notification_service
                .create_notification(
                    booking.instructor_id,
                    "Подтверждение переноса истекло".to_string(),
                    "Студент не подтвердил перенос в течение 24 часов. Занятие остается на прежнее время.".to_string(),
                    "reschedule_expired",
                    Some(booking.id),
                )
                .await?;

            processed += 1;
        }

        if processed > 0 {
            info!("✅ Обработано {} просроченных переносов", processed);
        }
        Ok(processed)
    }
}

