use sqlx::PgPool;
use uuid::Uuid;
use chrono::Utc;
use tracing::{debug, info, warn};

use crate::services::booking_cleanup::BookingCleanupService;
use crate::services::notification::in_memory::InMemoryNotificationService;

/// Event-driven система для обработки событий
/// Вместо планировщика с фиксированным временем, проверяем при необходимости
pub struct EventService {
    pool: PgPool,
    cleanup_service: BookingCleanupService,
    notification_service: InMemoryNotificationService,
}

impl EventService {
    pub fn new(pool: PgPool) -> Self {
        Self {
            pool: pool.clone(),
            cleanup_service: BookingCleanupService::new(pool.clone()),
            notification_service: InMemoryNotificationService::new(pool.clone()),
        }
    }

    /// Обрабатывает событие завершения занятия
    /// Вызывается после того, как занятие должно было завершиться
    pub async fn on_lesson_ended(&self, booking_id: Uuid) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        debug!("Обработка события завершения занятия: booking_id={}", booking_id);
        
        // Проверяем, не отмечено ли занятие как проведенное
        #[derive(sqlx::FromRow)]
        struct BookingInfo {
            id: uuid::Uuid,
            student_id: uuid::Uuid,
            instructor_id: uuid::Uuid,
            student_package_id: Option<uuid::Uuid>,
            end_time: chrono::DateTime<chrono::Utc>,
            status: crate::models::booking::BookingStatus,
        }
        let booking = sqlx::query_as::<_, BookingInfo>(
            r#"
            SELECT 
                id, student_id, instructor_id, student_package_id, 
                end_time, status
            FROM bookings
            WHERE id = $1
            "#
        )
        .bind(booking_id)
        .fetch_optional(&self.pool)
        .await?;

        if let Some(booking) = booking {
            use crate::models::booking::BookingStatus;
            let now = Utc::now();
            
            // Если занятие завершилось более 24 часов назад и не отмечено
            if booking.end_time < now - chrono::Duration::hours(24) {
                if !matches!(booking.status, BookingStatus::Completed | BookingStatus::NoShow) {
                    debug!("Занятие не отмечено в течение 24 часов: booking_id={}", booking_id);
                    
                    // Возвращаем урок в пакет, если был из пакета
                    if let Some(student_package_id) = booking.student_package_id {
                        sqlx::query(
                            r#"
                            UPDATE student_packages
                            SET 
                                lessons_used = GREATEST(0, lessons_used - 1),
                                lessons_remaining = lessons_remaining + 1,
                                updated_at = NOW()
                            WHERE id = $1
                            "#
                        )
                        .bind(student_package_id)
                        .execute(&self.pool)
                        .await?;
                    }

                    // Создаем уведомления
                    self.notification_service
                        .create_notification(
                            booking.student_id,
                            "Урок возвращен".to_string(),
                            "Инструктор не отметил занятие как проведенное в течение 24 часов. Урок возвращен вам.".to_string(),
                            "lesson_returned_auto",
                            Some(booking_id),
                        )
                        .await?;

                    self.notification_service
                        .create_notification(
                            booking.instructor_id,
                            "Занятие не отмечено".to_string(),
                            "Вы не отметили занятие как проведенное в течение 24 часов. Урок возвращен студенту.".to_string(),
                            "lesson_not_marked",
                            Some(booking_id),
                        )
                        .await?;
                }
            }
        }

        Ok(())
    }

    /// Обрабатывает событие истечения дедлайна подтверждения переноса
    pub async fn on_reschedule_deadline_expired(&self, booking_id: Uuid) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        debug!("Обработка события истечения дедлайна переноса: booking_id={}", booking_id);
        
        #[derive(sqlx::FromRow)]
        struct RescheduleInfo {
            id: uuid::Uuid,
            student_id: uuid::Uuid,
            instructor_id: uuid::Uuid,
            status: crate::models::booking::BookingStatus,
            reschedule_deadline: Option<chrono::DateTime<chrono::Utc>>,
        }
        let booking = sqlx::query_as::<_, RescheduleInfo>(
            r#"
            SELECT 
                id, student_id, instructor_id, status,
                reschedule_deadline
            FROM bookings
            WHERE id = $1 AND status = 'reschedule_pending'
            "#
        )
        .bind(booking_id)
        .fetch_optional(&self.pool)
        .await?;

        if let Some(booking) = booking {
            if let Some(deadline) = booking.reschedule_deadline {
                if Utc::now() > deadline {
                    // Обновляем статус
                    sqlx::query(
                        r#"
                        UPDATE bookings
                        SET 
                            status = 'expired',
                            reschedule_proposed_start = NULL,
                            reschedule_proposed_end = NULL,
                            reschedule_deadline = NULL,
                            updated_at = NOW()
                        WHERE id = $1
                        "#
                    )
                    .bind(booking_id)
                    .execute(&self.pool)
                    .await?;

                    // Создаем уведомления
                    self.notification_service
                        .create_notification(
                            booking.student_id,
                            "Время подтверждения истекло".to_string(),
                            "Вы не подтвердили перенос в течение 24 часов. Занятие остается на прежнее время.".to_string(),
                            "reschedule_expired",
                            Some(booking_id),
                        )
                        .await?;

                    self.notification_service
                        .create_notification(
                            booking.instructor_id,
                            "Подтверждение переноса истекло".to_string(),
                            "Студент не подтвердил перенос в течение 24 часов. Занятие остается на прежнее время.".to_string(),
                            "reschedule_expired",
                            Some(booking_id),
                        )
                        .await?;
                }
            }
        }

        Ok(())
    }

    /// Периодическая проверка (вызывается при необходимости, не по расписанию)
    /// Можно вызывать при запросах к API или через lightweight scheduler
    pub async fn check_pending_events(&self) -> Result<usize, Box<dyn std::error::Error + Send + Sync>> {
        debug!("Проверка ожидающих событий");
        let mut processed = 0;

        // Проверяем завершенные занятия, которые не отмечены
        #[derive(sqlx::FromRow)]
        struct UnmarkedBooking {
            id: uuid::Uuid,
            end_time: chrono::DateTime<chrono::Utc>,
        }
        let unmarked = sqlx::query_as::<_, UnmarkedBooking>(
            r#"
            SELECT id, end_time
            FROM bookings
            WHERE end_time < NOW() - INTERVAL '24 hours'
            AND end_time >= NOW() - INTERVAL '25 hours'
            AND status NOT IN ('completed', 'no_show', 'cancelled', 'late_cancel')
            AND status IN ('confirmed', 'pending')
            LIMIT 100
            "#
        )
        .fetch_all(&self.pool)
        .await?;

        for booking in unmarked {
            if let Err(e) = self.on_lesson_ended(booking.id).await {
                warn!("Ошибка обработки события завершения занятия {}: {:?}", booking.id, e);
            } else {
                processed += 1;
            }
        }

        // Проверяем просроченные переносы
        #[derive(sqlx::FromRow)]
        struct ExpiredBooking {
            id: uuid::Uuid,
        }
        let expired = sqlx::query_as::<_, ExpiredBooking>(
            r#"
            SELECT id
            FROM bookings
            WHERE status = 'reschedule_pending'
            AND reschedule_deadline < NOW()
            AND reschedule_deadline IS NOT NULL
            LIMIT 100
            "#
        )
        .fetch_all(&self.pool)
        .await?;

        for booking in expired {
            if let Err(e) = self.on_reschedule_deadline_expired(booking.id).await {
                warn!("Ошибка обработки события истечения дедлайна {}: {:?}", booking.id, e);
            } else {
                processed += 1;
            }
        }

        if processed > 0 {
            info!("✅ Обработано {} ожидающих событий", processed);
        }

        Ok(processed)
    }
}

