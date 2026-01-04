use sqlx::PgPool;
use uuid::Uuid;
use chrono::{DateTime, Utc, NaiveDate, NaiveTime, Datelike};

use crate::models::availability::{AvailabilityRule, AvailabilityException, CreateAvailabilityRuleRequest, CreateAvailabilityExceptionRequest};
use crate::utils::errors::{AppError, ErrorCode};
use crate::utils::date_time::{parse_date, parse_time, combine_date_time};

pub struct AvailabilityService {
    pool: PgPool,
}

impl AvailabilityService {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Проверяет доступность инструктора в указанное время
    pub async fn check_instructor_availability(
        &self,
        instructor_id: Uuid,
        start_time: DateTime<Utc>,
        end_time: DateTime<Utc>,
        school_id: Option<Uuid>,
    ) -> Result<bool, AppError> {
        let date = start_time.date_naive();
        let weekday = date.weekday();

        // Проверяем исключения
        let has_exception: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM availability_exceptions
                WHERE instructor_id = $1
                AND date_from <= $2
                AND date_to >= $2
            )
            "#
        )
        .bind(instructor_id)
        .bind(date)
        .fetch_one(&self.pool)
        .await?;

        if has_exception {
            return Ok(false);
        }

        // Проверяем правила доступности
        let weekday_num = weekday.number_from_monday() as i32; // 1 = Monday, 7 = Sunday
        let time_from = start_time.time();
        let time_to = end_time.time();

        let available: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM availability_rules
                WHERE instructor_id = $1
                AND $2 = ANY(weekdays)
                AND date_from <= $3
                AND (date_to IS NULL OR date_to >= $3)
                AND time_from <= $4
                AND time_to >= $5
                AND ($6 IS NULL OR location_id = $6)
            )
            "#
        )
        .bind(instructor_id)
        .bind(weekday_num)
        .bind(date)
        .bind(time_from)
        .bind(time_to)
        .bind(school_id)
        .fetch_one(&self.pool)
        .await?;

        Ok(available)
    }

    /// Генерирует доступные слоты для инструктора на дату
    pub async fn generate_available_slots(
        &self,
        instructor_id: Uuid,
        date: NaiveDate,
        location_id: Option<Uuid>,
    ) -> Result<Vec<NaiveTime>, AppError> {
        let weekday = date.weekday();
        let weekday_num = weekday.number_from_monday() as i32;

        // Получаем правила доступности
        let rules = sqlx::query_as::<_, AvailabilityRule>(
            r#"
            SELECT 
                id, instructor_id, weekdays, time_from, time_to,
                location_id, date_from, date_to, created_at, updated_at
            FROM availability_rules
            WHERE instructor_id = $1
            AND $2 = ANY(weekdays)
            AND date_from <= $3
            AND (date_to IS NULL OR date_to >= $3)
            AND ($4 IS NULL OR location_id = $4)
            ORDER BY time_from
            "#
        )
        .bind(instructor_id)
        .bind(weekday_num)
        .bind(date)
        .bind(location_id)
        .fetch_all(&self.pool)
        .await?;

        if rules.is_empty() {
            return Ok(vec![]);
        }

        // Проверяем исключения
        let has_exception: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM availability_exceptions
                WHERE instructor_id = $1
                AND date_from <= $2
                AND date_to >= $2
            )
            "#
        )
        .bind(instructor_id)
        .bind(date)
        .fetch_one(&self.pool)
        .await?;

        if has_exception {
            return Ok(vec![]);
        }

        // Получаем настройки инструктора (длительность и перерыв)
        use crate::models::instructor::InstructorSettingsRow;
        let settings_row = sqlx::query_as::<_, InstructorSettingsRow>(
            r#"
            SELECT id, instructor_id, lesson_duration_minutes, break_duration_minutes,
                   base_price_at, base_price_mt, created_at, updated_at
            FROM instructor_settings
            WHERE instructor_id = $1
            "#
        )
        .bind(instructor_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| AppError::not_found(
            "Настройки инструктора не найдены. Пожалуйста, настройте параметры инструктора (длительность урока, перерывы, цены) перед созданием расписания.".to_string(),
            ErrorCode::InstructorSettingsNotFound
        ))?;
        let settings: crate::models::instructor::InstructorSettings = settings_row.into();

        // Получаем занятые слоты
        let start_of_day = combine_date_time(
            date, 
            NaiveTime::from_hms_opt(0, 0, 0)
                .ok_or_else(|| AppError::internal("Внутренняя ошибка при обработке времени. Пожалуйста, обратитесь в поддержку.".to_string(), ErrorCode::InternalTimeInvalidError))?
        );
        let end_of_day = combine_date_time(
            date, 
            NaiveTime::from_hms_opt(23, 59, 59)
                .ok_or_else(|| AppError::internal("Внутренняя ошибка при обработке времени. Пожалуйста, обратитесь в поддержку.".to_string(), ErrorCode::InternalTimeInvalidError))?
        );

        #[derive(sqlx::FromRow)]
        struct BookedSlot {
            start_time: DateTime<Utc>,
            end_time: DateTime<Utc>,
        }
        let booked_slots: Vec<BookedSlot> = sqlx::query_as::<_, BookedSlot>(
            r#"
            SELECT start_time, end_time
            FROM bookings
            WHERE instructor_id = $1
            AND start_time >= $2
            AND start_time <= $3
            AND status NOT IN ('cancelled', 'no_show', 'late_cancel')
            ORDER BY start_time
            "#
        )
        .bind(instructor_id)
        .bind(start_of_day)
        .bind(end_of_day)
        .fetch_all(&self.pool)
        .await?;

        // Генерируем слоты из правил
        let mut available_slots = Vec::new();

        for rule in rules {
            let mut current_time = rule.time_from;

            while current_time + chrono::Duration::minutes(settings.lesson_duration_minutes as i64) <= rule.time_to {
                let slot_start = current_time;
                let slot_end = current_time + chrono::Duration::minutes(settings.lesson_duration_minutes as i64);

                // Проверяем, не пересекается ли слот с занятыми
                let is_available = !booked_slots.iter().any(|booked| {
                    let booked_start = booked.start_time.time();
                    let booked_end = booked.end_time.time();
                    slot_start < booked_end && slot_end > booked_start
                });

                if is_available {
                    available_slots.push(slot_start);
                }

                // Переходим к следующему слоту (длительность + перерыв)
                current_time = slot_end + chrono::Duration::minutes(settings.break_duration_minutes as i64);
            }
        }

        // Сортируем и убираем дубликаты
        available_slots.sort();
        available_slots.dedup();

        Ok(available_slots)
    }

    /// Создает правило доступности
    pub async fn create_rule(
        &self,
        instructor_id: Uuid,
        req: CreateAvailabilityRuleRequest,
    ) -> Result<AvailabilityRule, AppError> {
        let date_from = parse_date(&req.date_from)?;
        let date_to = req.date_to.as_ref().map(|d| parse_date(d)).transpose()?;
        let time_from = parse_time(&req.time_from)?;
        let time_to = parse_time(&req.time_to)?;

        // Валидация
        if time_from >= time_to {
            return Err(AppError::validation("Время начала должно быть меньше времени окончания".to_string(), ErrorCode::AvailabilityTimeFromGreaterThanTo));
        }

        if req.weekdays.is_empty() {
            return Err(AppError::validation("Необходимо выбрать хотя бы один день недели".to_string(), ErrorCode::AvailabilityWeekdaysEmpty));
        }

        let rule = sqlx::query_as::<_, AvailabilityRule>(
            r#"
            INSERT INTO availability_rules (
                instructor_id, weekdays, time_from, time_to,
                location_id, date_from, date_to
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING 
                id, instructor_id, weekdays, time_from, time_to,
                location_id, date_from, date_to, created_at, updated_at
            "#
        )
        .bind(instructor_id)
        .bind(&req.weekdays)
        .bind(time_from)
        .bind(time_to)
        .bind(req.location_id)
        .bind(date_from)
        .bind(date_to)
        .fetch_one(&self.pool)
        .await?;

        Ok(rule)
    }

    /// Получает правила доступности инструктора
    pub async fn get_rules(&self, instructor_id: Uuid) -> Result<Vec<AvailabilityRule>, AppError> {
        let rules = sqlx::query_as::<_, AvailabilityRule>(
            r#"
            SELECT 
                id, instructor_id, weekdays, time_from, time_to,
                location_id, date_from, date_to, created_at, updated_at
            FROM availability_rules
            WHERE instructor_id = $1
            ORDER BY date_from, time_from
            "#
        )
        .bind(instructor_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(rules)
    }

    /// Создает исключение
    pub async fn create_exception(
        &self,
        instructor_id: Uuid,
        req: CreateAvailabilityExceptionRequest,
    ) -> Result<AvailabilityException, AppError> {
        let date_from = parse_date(&req.date_from)?;
        let date_to = parse_date(&req.date_to)?;

        if date_from > date_to {
            return Err(AppError::validation(
                "Дата начала должна быть меньше или равна дате окончания. Проверьте правильность указанных дат.".to_string(),
                ErrorCode::AvailabilityDateFromGreaterThanTo
            ));
        }

        let exception = sqlx::query_as::<_, AvailabilityException>(
            r#"
            INSERT INTO availability_exceptions (
                instructor_id, date_from, date_to, reason
            )
            VALUES ($1, $2, $3, $4)
            RETURNING 
                id, instructor_id, date_from, date_to, reason, created_at, updated_at
            "#
        )
        .bind(instructor_id)
        .bind(date_from)
        .bind(date_to)
        .bind(req.reason)
        .fetch_one(&self.pool)
        .await?;

        Ok(exception)
    }

    /// Получает исключения инструктора
    pub async fn get_exceptions(&self, instructor_id: Uuid) -> Result<Vec<AvailabilityException>, AppError> {
        let exceptions = sqlx::query_as::<_, AvailabilityException>(
            r#"
            SELECT 
                id, instructor_id, date_from, date_to, reason, created_at, updated_at
            FROM availability_exceptions
            WHERE instructor_id = $1
            ORDER BY date_from
            "#
        )
        .bind(instructor_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(exceptions)
    }

    /// Обновляет правило доступности
    pub async fn update_rule(
        &self,
        rule_id: Uuid,
        instructor_id: Uuid,
        req: crate::models::availability::UpdateAvailabilityRuleRequest,
    ) -> Result<AvailabilityRule, AppError> {
        // Проверяем, что правило принадлежит инструктору
        let existing: Option<uuid::Uuid> = sqlx::query_scalar(
            "SELECT instructor_id FROM availability_rules WHERE id = $1"
        )
        .bind(rule_id)
        .fetch_optional(&self.pool)
        .await?;

        if existing.as_ref() != Some(&instructor_id) {
            return Err(AppError::forbidden("Вы можете обновлять только свои правила".to_string(), ErrorCode::InstructorAvailabilityRuleNotFound));
        }

        // Получаем текущее правило
        let current = sqlx::query_as::<_, AvailabilityRule>(
            r#"
            SELECT 
                id, instructor_id, weekdays, time_from, time_to,
                location_id, date_from, date_to, created_at, updated_at
            FROM availability_rules
            WHERE id = $1
            "#
        )
        .bind(rule_id)
        .fetch_one(&self.pool)
        .await?;

        // Парсим данные (используем текущие значения, если не указаны новые)
        let weekdays = req.weekdays.as_ref().unwrap_or(&current.weekdays);
        let time_from = if let Some(ref tf) = req.time_from {
            parse_time(tf)?
        } else {
            current.time_from
        };
        let time_to = if let Some(ref tt) = req.time_to {
            parse_time(tt)?
        } else {
            current.time_to
        };
        let date_from = if let Some(ref df) = req.date_from {
            parse_date(df)?
        } else {
            current.date_from
        };
        let date_to = req.date_to.as_ref()
            .and_then(|d| parse_date(d).ok())
            .or(current.date_to);
        let location_id = req.location_id.or(current.location_id);

        // Валидация
        if time_from >= time_to {
            return Err(AppError::validation("Время начала должно быть меньше времени окончания".to_string(), ErrorCode::AvailabilityTimeFromGreaterThanTo));
        }

        if weekdays.is_empty() {
            return Err(AppError::validation("Необходимо выбрать хотя бы один день недели".to_string(), ErrorCode::AvailabilityWeekdaysEmpty));
        }

        // Обновляем
        sqlx::query!(
            r#"
            UPDATE availability_rules
            SET 
                weekdays = $1,
                time_from = $2,
                time_to = $3,
                location_id = $4,
                date_from = $5,
                date_to = $6,
                updated_at = NOW()
            WHERE id = $7
            "#,
            weekdays as _,
            time_from,
            time_to,
            location_id,
            date_from,
            date_to,
            rule_id
        )
        .execute(&self.pool)
        .await?;

        // Получаем обновленное правило
        let rule = sqlx::query_as::<_, AvailabilityRule>(
            r#"
            SELECT 
                id, instructor_id, weekdays, time_from, time_to,
                location_id, date_from, date_to, created_at, updated_at
            FROM availability_rules
            WHERE id = $1
            "#
        )
        .bind(rule_id)
        .fetch_one(&self.pool)
        .await?;

        Ok(rule)
    }

    /// Удаляет правило доступности
    pub async fn delete_rule(&self, rule_id: Uuid, instructor_id: Uuid) -> Result<(), AppError> {
        // Проверяем, что правило принадлежит инструктору
        let existing: Option<uuid::Uuid> = sqlx::query_scalar(
            "SELECT instructor_id FROM availability_rules WHERE id = $1"
        )
        .bind(rule_id)
        .fetch_optional(&self.pool)
        .await?;

        if existing.as_ref() != Some(&instructor_id) {
            return Err(AppError::forbidden(
                "Вы можете удалять только свои правила доступности. Это правило принадлежит другому инструктору.".to_string(),
                ErrorCode::InstructorAvailabilityRuleNotFound
            ));
        }

        sqlx::query!("DELETE FROM availability_rules WHERE id = $1", rule_id)
            .execute(&self.pool)
            .await?;

        Ok(())
    }

    /// Обновляет исключение
    pub async fn update_exception(
        &self,
        exception_id: Uuid,
        instructor_id: Uuid,
        req: crate::models::availability::UpdateAvailabilityExceptionRequest,
    ) -> Result<AvailabilityException, AppError> {
        // Проверяем, что исключение принадлежит инструктору
        let existing: Option<uuid::Uuid> = sqlx::query_scalar(
            "SELECT instructor_id FROM availability_exceptions WHERE id = $1"
        )
        .bind(exception_id)
        .fetch_optional(&self.pool)
        .await?;

        if existing.as_ref() != Some(&instructor_id) {
            return Err(AppError::forbidden(
                "Вы можете обновлять только свои исключения доступности. Это исключение принадлежит другому инструктору.".to_string(),
                ErrorCode::InstructorAvailabilityExceptionNotFound
            ));
        }

        // Получаем текущее исключение
        let current = sqlx::query_as::<_, AvailabilityException>(
            r#"
            SELECT 
                id, instructor_id, date_from, date_to, reason, created_at, updated_at
            FROM availability_exceptions
            WHERE id = $1
            "#
        )
        .bind(exception_id)
        .fetch_one(&self.pool)
        .await?;

        let date_from = if let Some(ref date_from_str) = req.date_from {
            parse_date(date_from_str)?
        } else {
            current.date_from
        };

        let date_to = if let Some(ref date_to_str) = req.date_to {
            parse_date(date_to_str)?
        } else {
            current.date_to
        };

        if date_from > date_to {
            return Err(AppError::validation(
                "Дата начала должна быть меньше или равна дате окончания. Проверьте правильность указанных дат.".to_string(),
                ErrorCode::AvailabilityDateFromGreaterThanTo
            ));
        }

        sqlx::query!(
            r#"
            UPDATE availability_exceptions
            SET 
                date_from = $1,
                date_to = $2,
                reason = $3,
                updated_at = NOW()
            WHERE id = $4
            "#,
            date_from,
            date_to,
            req.reason,
            exception_id
        )
        .execute(&self.pool)
        .await?;

        // Получаем обновленное исключение
        let exception = sqlx::query_as::<_, AvailabilityException>(
            r#"
            SELECT 
                id, instructor_id, date_from, date_to, reason, created_at, updated_at
            FROM availability_exceptions
            WHERE id = $1
            "#
        )
        .bind(exception_id)
        .fetch_one(&self.pool)
        .await?;

        Ok(exception)
    }

    /// Удаляет исключение
    pub async fn delete_exception(&self, exception_id: Uuid, instructor_id: Uuid) -> Result<(), AppError> {
        // Проверяем, что исключение принадлежит инструктору
        let existing: Option<uuid::Uuid> = sqlx::query_scalar(
            "SELECT instructor_id FROM availability_exceptions WHERE id = $1"
        )
        .bind(exception_id)
        .fetch_optional(&self.pool)
        .await?;

        if existing.as_ref() != Some(&instructor_id) {
            return Err(AppError::forbidden(
                "Вы можете удалять только свои исключения доступности. Это исключение принадлежит другому инструктору.".to_string(),
                ErrorCode::InstructorAvailabilityExceptionNotFound
            ));
        }

        sqlx::query!("DELETE FROM availability_exceptions WHERE id = $1", exception_id)
            .execute(&self.pool)
            .await?;

        Ok(())
    }
}

