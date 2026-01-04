use sqlx::PgPool;
use uuid::Uuid;
use tracing::{debug, info, warn, error};

use crate::models::rating::{RatingRequest, InstructorRating};
use crate::utils::errors::{AppError, ErrorCode};

pub struct RatingService {
    pool: PgPool,
}

impl RatingService {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Сохраняет рейтинг после занятия
    pub async fn save_rating(
        &self,
        student_id: Uuid,
        req: RatingRequest,
    ) -> Result<(), AppError> {
        debug!("Сохранение рейтинга: booking_id={}, student_id={}, rating={}", 
            req.booking_id, student_id, req.rating);
        
        // Валидация рейтинга
        if req.rating < 1 || req.rating > 5 {
            warn!("Некорректный рейтинг: rating={}", req.rating);
            return Err(AppError::validation(
                "Рейтинг должен быть от 1 до 5. Выберите значение от 1 (очень плохо) до 5 (отлично).".to_string(),
                ErrorCode::RatingInvalidValue
            ));
        }

        // Получаем бронирование
        #[derive(sqlx::FromRow)]
        struct BookingCheckRow {
            _id: Uuid,
            student_id: Uuid,
            instructor_id: Uuid,
            status: String,
        }
        let booking_row: Option<BookingCheckRow> = sqlx::query_as::<_, BookingCheckRow>(
            r#"
            SELECT 
                id, student_id, instructor_id, status::text as status
            FROM bookings
            WHERE id = $1
            "#
        )
        .bind(req.booking_id)
        .fetch_optional(&self.pool)
        .await?;
        
        let booking = booking_row.ok_or_else(|| AppError::not_found(
            "Бронирование не найдено. Проверьте правильность идентификатора бронирования.".to_string(),
            ErrorCode::RatingBookingNotFound
        ))?;
        
        // Преобразуем строку статуса в enum
        use crate::models::booking::BookingStatus;
        let status = match booking.status.as_str() {
            "pending" => BookingStatus::Pending,
            "confirmed" => BookingStatus::Confirmed,
            "reschedule_requested" => BookingStatus::RescheduleRequested,
            "reschedule_pending" => BookingStatus::ReschedulePending,
            "completed" => BookingStatus::Completed,
            "cancelled" => BookingStatus::Cancelled,
            "no_show" => BookingStatus::NoShow,
            "late_cancel" => BookingStatus::LateCancel,
            "expired" => BookingStatus::Expired,
            _ => return Err(AppError::validation(
                "Неверный статус бронирования. Невозможно определить статус занятия.".to_string(),
                ErrorCode::RatingBookingNotCompleted
            )),
        };

        // Проверяем права
        if booking.student_id != student_id {
            return Err(AppError::forbidden(
                "Вы можете оценивать только свои занятия. Это занятие принадлежит другому студенту.".to_string(),
                ErrorCode::RatingBookingNotOwned
            ));
        }

        // Проверяем, что занятие завершено
        if status != BookingStatus::Completed {
            return Err(AppError::validation(
                format!("Можно оценить только завершенное занятие. Текущий статус: {}. Дождитесь завершения занятия инструктором.", booking.status),
                ErrorCode::RatingBookingNotCompleted
            ));
        }

        // Проверяем, не оценено ли уже
        let existing_rating: Option<Option<i32>> = sqlx::query_scalar(
            "SELECT rating FROM bookings WHERE id = $1"
        )
        .bind(req.booking_id)
        .fetch_optional(&self.pool)
        .await?;

        if let Some(Some(_rating)) = existing_rating {
            use crate::utils::security_logging::log_duplicate_rating_attempt;
            log_duplicate_rating_attempt(req.booking_id, student_id);
            warn!("Попытка повторной оценки: booking_id={}", req.booking_id);
            return Err(AppError::validation(
                "Занятие уже оценено. Вы не можете изменить оценку после того, как она была поставлена.".to_string(),
                ErrorCode::RatingAlreadyExists
            ));
        }

        // Сохраняем рейтинг атомарно (в транзакции)
        let mut tx = self.pool.begin().await?;
        debug!("Начата транзакция для сохранения рейтинга");

        // Сохраняем рейтинг
        sqlx::query!(
            r#"
            UPDATE bookings
            SET rating = $1, updated_at = NOW()
            WHERE id = $2
            "#,
            req.rating,
            req.booking_id
        )
        .execute(&mut *tx)
        .await?;

        // Коммитим транзакцию
        tx.commit().await?;
        info!("✅ Рейтинг сохранен: booking_id={}, instructor_id={}, rating={}", 
            req.booking_id, booking.instructor_id, req.rating);

        // Пересчитываем средний рейтинг инструктора (вне транзакции, не критично)
        if let Err(e) = self.recalculate_instructor_rating(booking.instructor_id).await {
            error!("Ошибка пересчета рейтинга инструктора {}: {:?}", booking.instructor_id, e);
        }

        Ok(())
    }

    /// Пересчитывает средний рейтинг инструктора
    pub async fn recalculate_instructor_rating(&self, _instructor_id: Uuid) -> Result<(), AppError> {
        // Рейтинг хранится в таблице bookings, средний рассчитывается динамически
        // Можно добавить кеширование в отдельную таблицу, но пока оставляем динамический расчет
        Ok(())
    }

    /// Получает рейтинг инструктора
    pub async fn get_instructor_rating(&self, instructor_id: Uuid) -> Result<InstructorRating, AppError> {
        debug!("Получение рейтинга инструктора: instructor_id={}", instructor_id);
        
        use sqlx::Row;
        let row = sqlx::query(
            r#"
            SELECT 
                $1::uuid as instructor_id,
                AVG(rating)::numeric as average_rating,
                COUNT(*)::bigint as total_ratings
            FROM bookings
            WHERE instructor_id = $1
            AND rating IS NOT NULL
            "#
        )
        .bind(instructor_id)
        .fetch_one(&self.pool)
        .await?;

        let result_instructor_id: Uuid = row.try_get("instructor_id")?;
        let average_rating_str: Option<String> = row.try_get("average_rating")?;
        let total_ratings: Option<i64> = row.try_get("total_ratings")?;

        use rust_decimal::prelude::*;
        let average_rating: Option<f64> = average_rating_str
            .and_then(|s| rust_decimal::Decimal::from_str(&s).ok())
            .map(|d: rust_decimal::Decimal| d.to_f64().unwrap_or(0.0));

        Ok(InstructorRating {
            instructor_id: result_instructor_id,
            average_rating,
            total_ratings: total_ratings.unwrap_or(0),
        })
    }
}

