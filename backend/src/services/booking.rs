use sqlx::PgPool;
use uuid::Uuid;
use chrono::{DateTime, Utc, Duration};
use tracing::{debug, info, warn};

use crate::models::booking::{Booking, BookingStatus, CreateBookingRequest};
use crate::models::user::GearboxType;
use crate::utils::errors::{AppError, ErrorCode};
use crate::utils::date_time::{parse_date, parse_time, combine_date_time, is_future_datetime, add_minutes, hours_between};
use crate::services::availability::AvailabilityService;
use crate::services::package::PackageService;
use crate::services::notification::in_memory::InMemoryNotificationService;

// Константы для временных ограничений
const MIN_CANCELLATION_HOURS_STUDENT: i64 = 24;
const MIN_CANCELLATION_HOURS_INSTRUCTOR: i64 = 1;
const MAX_NO_SHOW_HOURS: i64 = 3;
const RESCHEDULE_CONFIRMATION_DEADLINE_HOURS: i64 = 24;

pub struct BookingService {
    pool: PgPool,
    availability_service: AvailabilityService,
    package_service: PackageService,
    notification_service: InMemoryNotificationService,
}

impl BookingService {
    pub fn new(pool: PgPool) -> Self {
        Self {
            pool: pool.clone(),
            availability_service: AvailabilityService::new(pool.clone()),
            package_service: PackageService::new(pool.clone()),
            notification_service: InMemoryNotificationService::new(pool.clone()),
        }
    }

    /// Создает бронирование с проверкой конфликтов
    /// Выполняет проверку доступности инструктора, конфликтов времени и использует транзакции
    /// для предотвращения race conditions при использовании пакетов уроков
    pub async fn create_booking(
        &self,
        student_id: Uuid,
        req: CreateBookingRequest,
    ) -> Result<Booking, AppError> {
        debug!("Создание бронирования: student_id={}, instructor_id={}, date={}, time={}", 
            student_id, req.instructor_id, req.date, req.time);

        // Парсим дату и время
        let date = parse_date(&req.date)?;
        let time = parse_time(&req.time)?;
        let start_time = combine_date_time(date, time);
        debug!("Парсинг времени: start_time={:?}", start_time);

        // Получаем настройки инструктора
        use crate::models::instructor::InstructorSettingsRow;
        let instructor_settings_row = sqlx::query_as::<_, InstructorSettingsRow>(
            r#"
            SELECT 
                id, instructor_id, lesson_duration_minutes, break_duration_minutes,
                base_price_at, base_price_mt, created_at, updated_at
            FROM instructor_settings
            WHERE instructor_id = $1
            "#
        )
        .bind(req.instructor_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| AppError::not_found(
            "Инструктор не найден или не настроен. Пожалуйста, выберите другого инструктора или обратитесь в поддержку.".to_string(),
            ErrorCode::BookingInstructorNotConfigured
        ))?;
        let instructor_settings: crate::models::instructor::InstructorSettings = instructor_settings_row.into();

        // Проверяем, что время в будущем
        if !is_future_datetime(start_time) {
            warn!("Попытка создать бронирование в прошлом: student_id={}, start_time={:?}", student_id, start_time);
            return Err(AppError::validation(
                "Нельзя бронировать занятие в прошлом. Выберите дату и время в будущем.".to_string(),
                ErrorCode::BookingDatePast
            ));
        }

        // Вычисляем время окончания
        let lesson_duration = instructor_settings.lesson_duration_minutes;
        let end_time = add_minutes(start_time, lesson_duration as i64);

        // Проверяем доступность инструктора (предварительная проверка вне транзакции для раннего отказа)
        let is_available = self.availability_service
            .check_instructor_availability(
                req.instructor_id,
                start_time,
                end_time,
                req.school_id,
            )
            .await?;

        if !is_available {
            warn!("Инструктор недоступен: instructor_id={}, start_time={:?}", req.instructor_id, start_time);
            return Err(AppError::conflict(
                "Инструктор недоступен в это время. Выберите другое время или дату.".to_string(),
                ErrorCode::StudentInstructorUnavailable
            ));
        }

        debug!("Проверки пройдены, создаем бронирование");

        // Получаем школу инструктора
        use crate::models::school::School;
        let school = if let Some(school_id) = req.school_id {
            sqlx::query_as::<_, School>(
                "SELECT id, name, bin, phone, logo_url, is_active, created_at, updated_at FROM schools WHERE id = $1"
            )
            .bind(school_id)
            .fetch_optional(&self.pool)
            .await?
            .ok_or_else(|| AppError::not_found(
                "Автошкола не найдена. Пожалуйста, выберите другую автошколу.".to_string(),
                ErrorCode::BookingSchoolNotFound
            ))?
        } else {
            // Получаем школу инструктора
            sqlx::query_as::<_, School>(
                r#"
                SELECT s.id, s.name, s.bin, s.phone, s.logo_url, s.is_active, s.created_at, s.updated_at
                FROM schools s
                INNER JOIN user_schools us ON s.id = us.school_id
                WHERE us.user_id = $1 AND us.is_primary = true
                LIMIT 1
                "#
            )
            .bind(req.instructor_id)
            .fetch_one(&self.pool)
            .await?
        };

        // Получаем локацию инструктора (первую доступную)
        use crate::models::location::Location;
        let location = sqlx::query_as::<_, Location>(
            r#"
            SELECT l.id, l.name, l.address, l.city_id, l.created_at, l.updated_at
            FROM locations l
            INNER JOIN instructor_locations il ON l.id = il.location_id
            WHERE il.instructor_id = $1
            LIMIT 1
            "#
        )
        .bind(req.instructor_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| AppError::not_found(
            "Локация инструктора не найдена. Инструктор не привязан ни к одной локации. Обратитесь в поддержку.".to_string(),
            ErrorCode::BookingLocationNotFound
        ))?;

        // Определяем тип бронирования и получаем package_id если нужно
        let package_id = if req.type_ == "package" {
            Some(req.package_id.ok_or_else(|| {
                AppError::validation(
                    "package_id обязателен для типа 'package'. Укажите идентификатор пакета при бронировании урока из пакета.".to_string(),
                    ErrorCode::BookingPackageIdRequired
                )
            })?)
        } else {
            None
        };

        // Получаем цену для одноразового занятия (если не пакет)
        let price = if req.type_ != "package" {
            debug!("Одно занятие, получаем цену");
            Some(self.get_lesson_price(
                req.instructor_id,
                location.id,
                req.gearbox,
            )
            .await?
            .ok_or_else(|| AppError::not_found(
                "Цена урока не найдена. Инструктор не установил цены для этого типа коробки передач. Обратитесь в поддержку.".to_string(),
                ErrorCode::BookingPriceNotFound
            ))?)
        } else {
            None
        };
        if let Some(ref p) = price {
            debug!("Цена урока: {}", p);
        }

        // Создаем бронирование атомарно (в транзакции)
        // ВСЕ проверки и обновления должны быть в одной транзакции
        let mut tx = self.pool.begin().await?;
        debug!("Начата транзакция для создания бронирования");

        // Если это пакет, проверяем и блокируем пакет в транзакции с SELECT FOR UPDATE
        let student_package_id = if let Some(pkg_id) = package_id {
            debug!("Использование пакета для бронирования: student_id={}, package_id={}", student_id, pkg_id);
            
            // Проверяем и блокируем пакет в транзакции с SELECT FOR UPDATE SKIP LOCKED
            #[derive(sqlx::FromRow)]
            struct StudentPackageRow {
                id: uuid::Uuid,
                lessons_remaining: i32,
            }
            
            let student_package: Option<StudentPackageRow> = sqlx::query_as::<_, StudentPackageRow>(
                r#"
                SELECT id, lessons_remaining
                FROM student_packages
                WHERE student_id = $1 AND package_id = $2 
                AND valid_until >= CURRENT_DATE
                AND lessons_remaining > 0
                FOR UPDATE SKIP LOCKED
                ORDER BY purchased_at DESC
                LIMIT 1
                "#
            )
            .bind(student_id)
            .bind(pkg_id)
            .fetch_optional(&mut *tx)
            .await?;

            let student_package = student_package
                .ok_or_else(|| AppError::not_found(
                    "Активный пакет не найден или нет доступных уроков. Убедитесь, что у вас есть активный пакет с доступными уроками и срок его действия не истек.".to_string(),
                    ErrorCode::StudentPackageNotFound
                ))?;
            
            debug!("Найден активный пакет: student_package_id={}, lessons_remaining={}", 
                student_package.id, student_package.lessons_remaining);

            // Используем урок из пакета в той же транзакции
            let result: Option<uuid::Uuid> = sqlx::query_scalar(
                r#"
                UPDATE student_packages
                SET 
                    lessons_used = lessons_used + 1,
                    lessons_remaining = lessons_remaining - 1,
                    updated_at = NOW()
                WHERE id = $1 AND lessons_remaining > 0
                RETURNING id
                "#
            )
            .bind(student_package.id)
            .fetch_optional(&mut *tx)
            .await?;
            
            result.ok_or_else(|| AppError::validation(
                "Нет доступных уроков в пакете. Все уроки из пакета уже использованы. Приобретите новый пакет.".to_string(),
                ErrorCode::StudentPackageNotFound
            ))?;
            debug!("Урок использован из пакета: student_package_id={}", student_package.id);
            
            Some(student_package.id)
        } else {
            None
        };

        // Проверяем конфликты с существующими бронированиями в транзакции с SELECT FOR UPDATE
        let has_conflict: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM bookings
                WHERE instructor_id = $1
                AND status NOT IN ('cancelled', 'no_show', 'late_cancel')
                AND (
                    (start_time < $2 AND end_time > $2) OR
                    (start_time < $3 AND end_time > $3) OR
                    (start_time >= $2 AND end_time <= $3)
                )
                FOR UPDATE
            )
            "#
        )
        .bind(req.instructor_id)
        .bind(start_time)
        .bind(end_time)
        .fetch_one(&mut *tx)
        .await?;

        if has_conflict {
            use crate::utils::security_logging::log_transaction_conflict;
            log_transaction_conflict(
                "create_booking",
                req.instructor_id,
                "booking_time_conflict"
            );
            warn!("Конфликт бронирования в транзакции: instructor_id={}, start_time={:?}", req.instructor_id, start_time);
            return Err(AppError::conflict("Конфликт с существующим бронированием".to_string(), ErrorCode::StudentBookingConflict));
        }

        // Создаем бронирование
        use crate::models::booking::BookingRow;
        let booking_row = sqlx::query_as::<_, BookingRow>(
            r#"
            INSERT INTO bookings (
                student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
            RETURNING 
                id, student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price, rating, comment, cancellation_reason,
                reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                reschedule_deadline, created_at, updated_at
            "#
        )
        .bind(student_id)
        .bind(req.instructor_id)
        .bind(school.id)
        .bind(location.id)
        .bind(package_id)
        .bind(student_package_id)
        .bind(BookingStatus::Pending)
        .bind(req.gearbox)
        .bind(start_time)
        .bind(end_time)
        .bind(price)
        .fetch_one(&mut *tx)
        .await?;
        let booking: Booking = booking_row.into();
        debug!("Бронирование создано: booking_id={}", booking.id);

        // Коммитим транзакцию
        tx.commit().await?;
        info!("✅ Бронирование создано: booking_id={}, student_id={}, instructor_id={}, start_time={:?}", 
            booking.id, student_id, req.instructor_id, start_time);

        // Создаем уведомление для инструктора
        self.notification_service
            .create_notification(
                req.instructor_id,
                "Новое бронирование".to_string(),
                format!("Курсант запросил занятие на {}", start_time.format("%d.%m.%Y %H:%M")),
                "booking_request",
                Some(booking.id),
            )
            .await?;

        // Создаем уведомление для студента
        self.notification_service
            .create_notification(
                student_id,
                "Бронирование создано".to_string(),
                "Ваш запрос на занятие отправлен инструктору".to_string(),
                "booking_created",
                Some(booking.id),
            )
            .await?;

        Ok(booking)
    }

    /// Проверяет конфликт бронирований
    pub async fn check_booking_conflict(
        &self,
        instructor_id: Uuid,
        start_time: DateTime<Utc>,
        end_time: DateTime<Utc>,
        exclude_booking_id: Option<Uuid>,
    ) -> Result<bool, AppError> {
        let conflict: bool = if let Some(exclude_id) = exclude_booking_id {
            sqlx::query_scalar(
                r#"
                SELECT EXISTS(
                    SELECT 1 FROM bookings
                    WHERE instructor_id = $1
                    AND id != $4
                    AND status NOT IN ('cancelled', 'no_show', 'late_cancel')
                    AND (
                        (start_time < $2 AND end_time > $2) OR
                        (start_time < $3 AND end_time > $3) OR
                        (start_time >= $2 AND end_time <= $3)
                    )
                )
                "#
            )
            .bind(instructor_id)
            .bind(start_time)
            .bind(end_time)
            .bind(exclude_id)
            .fetch_one(&self.pool)
            .await?
        } else {
            sqlx::query_scalar::<_, bool>(
                r#"
                SELECT EXISTS(
                    SELECT 1 FROM bookings
                    WHERE instructor_id = $1
                    AND status NOT IN ('cancelled', 'no_show', 'late_cancel')
                    AND (
                        (start_time < $2 AND end_time > $2) OR
                        (start_time < $3 AND end_time > $3) OR
                        (start_time >= $2 AND end_time <= $3)
                    )
                )
                "#
            )
            .bind(instructor_id)
            .bind(start_time)
            .bind(end_time)
            .fetch_one(&self.pool)
            .await?
        };

        Ok(conflict)
    }

    /// Получает цену урока
    async fn get_lesson_price(
        &self,
        instructor_id: Uuid,
        location_id: Uuid,
        gearbox: GearboxType,
    ) -> Result<Option<rust_decimal::Decimal>, AppError> {
        // Сначала проверяем цену по локации
        let location_price = sqlx::query!(
            r#"
            SELECT price_at, price_mt
            FROM instructor_location_prices
            WHERE instructor_id = $1 AND location_id = $2
            "#,
            instructor_id,
            location_id
        )
        .fetch_optional(&self.pool)
        .await?;

        if let Some(price) = location_price {
            use crate::utils::decimal::bigdecimal_to_decimal;
            use bigdecimal::BigDecimal as BigDec;
            use std::str::FromStr;
            let price_bd = match gearbox {
                GearboxType::AT => price.price_at,
                GearboxType::MT => price.price_mt,
            };
            let bd: BigDec = BigDec::from_str(&price_bd.to_string())
                .map_err(|e| AppError::internal(format!("Внутренняя ошибка при конвертации числовых данных: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalDataConversionError))?;
            let price_decimal = bigdecimal_to_decimal(bd)
                .map_err(|e| AppError::internal(format!("Внутренняя ошибка при конвертации цены: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalDataConversionError))?;
            return Ok(Some(price_decimal));
        }

        // Если нет цены по локации, используем базовую цену
        use crate::models::instructor::InstructorSettingsRow;
        let base_price_row = sqlx::query_as::<_, InstructorSettingsRow>(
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
            "Настройки инструктора не найдены. Пожалуйста, настройте параметры инструктора (длительность урока, перерывы, цены) перед использованием этой функции.".to_string(),
            ErrorCode::InstructorSettingsNotFound
        ))?;
        let base_price: crate::models::instructor::InstructorSettings = base_price_row.into();

        Ok(Some(match gearbox {
            GearboxType::AT => base_price.base_price_at,
            GearboxType::MT => base_price.base_price_mt,
        }))
    }

    /// Отменяет бронирование
    pub async fn cancel_booking(
        &self,
        booking_id: Uuid,
        student_id: Uuid,
        reason: Option<String>,
    ) -> Result<(), AppError> {
        debug!("Отмена бронирования: booking_id={}, student_id={}", booking_id, student_id);
        
        // Получаем бронирование
        let booking = self.get_booking_by_id(booking_id).await?;

        // Проверяем, что это бронирование студента
        if booking.student_id != student_id {
            return Err(AppError::forbidden("Вы можете отменять только свои бронирования".to_string(), ErrorCode::StudentBookingNotOwned));
        }

        // Проверяем статус с детальными сообщениями
        match booking.status {
            BookingStatus::Cancelled => {
                return Err(AppError::validation(
                    "Бронирование уже отменено. Нельзя отменить уже отмененное бронирование.".to_string(),
                    ErrorCode::BookingAlreadyCancelled
                ));
            }
            BookingStatus::Completed => {
                return Err(AppError::validation(
                    "Бронирование уже завершено. Нельзя отменить завершенное занятие.".to_string(),
                    ErrorCode::BookingAlreadyCompleted
                ));
            }
            BookingStatus::NoShow => {
                return Err(AppError::validation(
                    "Бронирование уже отмечено как неявка. Нельзя отменить занятие, которое уже отмечено как неявка.".to_string(),
                    ErrorCode::BookingAlreadyNoShow
                ));
            }
            _ => {} // Можно отменять
        }

        // Проверяем время до начала урока
        let hours_before = hours_between(Utc::now(), booking.start_time);
        if hours_before < MIN_CANCELLATION_HOURS_STUDENT {
            use crate::utils::security_logging::log_cancellation_rule_violation;
            log_cancellation_rule_violation(
                booking_id,
                student_id,
                "student",
                hours_before,
                MIN_CANCELLATION_HOURS_STUDENT
            );
            warn!("Попытка отменить бронирование менее чем за {} часов: booking_id={}, hours_before={}", 
                MIN_CANCELLATION_HOURS_STUDENT, booking_id, hours_before);
            return Err(AppError::validation(
                format!("Отмена возможна не менее чем за {} часов до начала занятия", MIN_CANCELLATION_HOURS_STUDENT),
                ErrorCode::StudentRescheduleTooLate
            ));
        }
        debug!("Время до начала урока: {} часов", hours_before);

        // Отменяем атомарно (в транзакции)
        let mut tx = self.pool.begin().await?;
        debug!("Начата транзакция для отмены бронирования");

        // Обновляем статус
        sqlx::query!(
            r#"
            UPDATE bookings
            SET status = 'cancelled', cancellation_reason = $1, updated_at = NOW()
            WHERE id = $2
            "#,
            reason,
            booking_id
        )
        .execute(&mut *tx)
        .await?;

        // Если это было из пакета, возвращаем урок (в транзакции)
        if let Some(student_package_id) = booking.student_package_id {
            debug!("Возвращаем урок в пакет: student_package_id={}", student_package_id);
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
        }

        // Записываем в историю отмен (в транзакции)
        sqlx::query(
            r#"
            INSERT INTO cancellation_history (
                booking_id, student_id, cancelled_at, reason, hours_before_lesson, lesson_returned
            )
            VALUES ($1, $2, NOW(), $3, $4, $5)
            "#
        )
        .bind(booking_id)
        .bind(student_id)
        .bind(reason)
        .bind(hours_before as i32)
        .bind(booking.student_package_id.is_some())
        .execute(&mut *tx)
        .await?;

        // Коммитим транзакцию
        tx.commit().await?;
        info!("✅ Бронирование отменено: booking_id={}, student_id={}, lesson_returned={}", 
            booking_id, student_id, booking.student_package_id.is_some());

        // Создаем уведомления
        self.notification_service
            .create_notification(
                booking.instructor_id,
                "Бронирование отменено".to_string(),
                format!("Курсант отменил занятие на {}", booking.start_time.format("%d.%m.%Y %H:%M")),
                "booking_cancelled",
                Some(booking_id),
            )
            .await?;

        // Формируем сообщение для студента
        let student_message = if booking.student_package_id.is_some() {
            format!("Ваше бронирование на {} успешно отменено. Урок возвращен в пакет.", 
                booking.start_time.format("%d.%m.%Y %H:%M"))
        } else {
            format!("Ваше бронирование на {} успешно отменено.", 
                booking.start_time.format("%d.%m.%Y %H:%M"))
        };

        self.notification_service
            .create_notification(
                student_id,
                "Бронирование отменено".to_string(),
                student_message,
                "booking_cancelled",
                Some(booking_id),
            )
            .await?;

        Ok(())
    }

    /// Отменяет бронирование (инициатива инструктора)
    pub async fn instructor_cancel_booking(
        &self,
        booking_id: Uuid,
        instructor_id: Uuid,
        reason: Option<String>,
    ) -> Result<(), AppError> {
        debug!("Отмена бронирования инструктором: booking_id={}, instructor_id={}", booking_id, instructor_id);
        
        // Получаем бронирование
        let booking = self.get_booking_by_id(booking_id).await?;

        // Проверяем, что это бронирование инструктора
        if booking.instructor_id != instructor_id {
            return Err(AppError::forbidden("Вы можете отменять только свои занятия".to_string(), ErrorCode::InstructorBookingNotOwned));
        }

        // Проверяем статус с детальными сообщениями
        match booking.status {
            BookingStatus::Cancelled => {
                return Err(AppError::validation(
                    "Бронирование уже отменено. Нельзя отменить уже отмененное бронирование.".to_string(),
                    ErrorCode::BookingAlreadyCancelled
                ));
            }
            BookingStatus::Completed => {
                return Err(AppError::validation(
                    "Бронирование уже завершено. Нельзя отменить завершенное занятие.".to_string(),
                    ErrorCode::BookingAlreadyCompleted
                ));
            }
            BookingStatus::NoShow => {
                return Err(AppError::validation(
                    "Бронирование уже отмечено как неявка. Нельзя отменить занятие, которое уже отмечено как неявка.".to_string(),
                    ErrorCode::BookingAlreadyNoShow
                ));
            }
            _ => {} // Можно отменять
        }

        // Проверяем время до начала урока
        let hours_before = hours_between(Utc::now(), booking.start_time);
        if hours_before < MIN_CANCELLATION_HOURS_INSTRUCTOR {
            use crate::utils::security_logging::log_cancellation_rule_violation;
            log_cancellation_rule_violation(
                booking_id,
                instructor_id,
                "instructor",
                hours_before,
                MIN_CANCELLATION_HOURS_INSTRUCTOR
            );
            warn!("Попытка отменить бронирование инструктором менее чем за {} часов: booking_id={}, hours_before={}", 
                MIN_CANCELLATION_HOURS_INSTRUCTOR, booking_id, hours_before);
            return Err(AppError::validation(
                format!("Отмена возможна не менее чем за {} час до начала занятия", MIN_CANCELLATION_HOURS_INSTRUCTOR),
                ErrorCode::StudentRescheduleTooLate
            ));
        }
        debug!("Время до начала урока: {} часов", hours_before);

        // Отменяем атомарно (в транзакции)
        let mut tx = self.pool.begin().await?;
        debug!("Начата транзакция для отмены бронирования инструктором");

        // Обновляем статус
        sqlx::query!(
            r#"
            UPDATE bookings
            SET status = 'late_cancel', cancellation_reason = $1, updated_at = NOW()
            WHERE id = $2
            "#,
            reason,
            booking_id
        )
        .execute(&mut *tx)
        .await?;

        // Если это было из пакета, возвращаем урок (в транзакции)
        if let Some(student_package_id) = booking.student_package_id {
            debug!("Возвращаем урок в пакет: student_package_id={}", student_package_id);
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
        }

        // Коммитим транзакцию
        tx.commit().await?;
        info!("✅ Бронирование отменено инструктором: booking_id={}, instructor_id={}, lesson_returned={}", 
            booking_id, instructor_id, booking.student_package_id.is_some());

        // Создаем уведомления
        // Формируем сообщение для студента
        let student_message = if booking.student_package_id.is_some() {
            format!("Инструктор отменил занятие на {}. Урок возвращен в пакет. Причина: {}", 
                booking.start_time.format("%d.%m.%Y %H:%M"),
                reason.as_deref().unwrap_or("не указана"))
        } else {
            format!("Инструктор отменил занятие на {}. Причина: {}", 
                booking.start_time.format("%d.%m.%Y %H:%M"),
                reason.as_deref().unwrap_or("не указана"))
        };

        self.notification_service
            .create_notification(
                booking.student_id,
                "Занятие отменено инструктором".to_string(),
                student_message,
                "booking_cancelled_by_instructor",
                Some(booking_id),
            )
            .await?;

        self.notification_service
            .create_notification(
                instructor_id,
                "Занятие отменено".to_string(),
                format!("Вы отменили занятие на {}", booking.start_time.format("%d.%m.%Y %H:%M")),
                "booking_cancelled",
                Some(booking_id),
            )
            .await?;

        Ok(())
    }

    /// Переносит бронирование (инициатива инструктора)
    pub async fn instructor_reschedule(
        &self,
        booking_id: Uuid,
        instructor_id: Uuid,
        new_date: String,
        new_time: String,
    ) -> Result<(), AppError> {
        debug!("Перенос бронирования инструктором: booking_id={}, instructor_id={}, new_date={}, new_time={}", 
            booking_id, instructor_id, new_date, new_time);
        
        let booking = self.get_booking_by_id(booking_id).await?;

        // Проверяем права
        if booking.instructor_id != instructor_id {
            return Err(AppError::forbidden("Вы можете переносить только свои занятия".to_string(), ErrorCode::InstructorBookingNotOwned));
        }

        // Проверяем статус с детальными сообщениями
        match booking.status {
            BookingStatus::Cancelled => {
                return Err(AppError::validation(
                    "Нельзя перенести отмененное бронирование. Бронирование уже отменено.".to_string(),
                    ErrorCode::BookingCannotReschedule
                ));
            }
            BookingStatus::Completed => {
                return Err(AppError::validation(
                    "Нельзя перенести завершенное бронирование. Занятие уже проведено.".to_string(),
                    ErrorCode::BookingCannotReschedule
                ));
            }
            BookingStatus::NoShow => {
                return Err(AppError::validation(
                    "Нельзя перенести бронирование, отмеченное как неявка. Занятие уже отмечено как неявка.".to_string(),
                    ErrorCode::BookingCannotReschedule
                ));
            }
            BookingStatus::ReschedulePending => {
                return Err(AppError::validation(
                    "Нельзя перенести бронирование, для которого уже предложен перенос. Дождитесь подтверждения или отклоните текущее предложение.".to_string(),
                    ErrorCode::BookingCannotReschedule
                ));
            }
            BookingStatus::Expired => {
                return Err(AppError::validation(
                    "Нельзя перенести истекшее бронирование. Время подтверждения переноса истекло.".to_string(),
                    ErrorCode::BookingCannotReschedule
                ));
            }
            BookingStatus::LateCancel => {
                return Err(AppError::validation(
                    "Нельзя перенести отмененное бронирование. Бронирование было отменено инструктором.".to_string(),
                    ErrorCode::BookingCannotReschedule
                ));
            }
            BookingStatus::Confirmed | BookingStatus::Pending => {} // Можно переносить
            BookingStatus::RescheduleRequested => {
                return Err(AppError::validation(
                    "Нельзя перенести бронирование, для которого уже запрошен перенос. Дождитесь ответа на запрос.".to_string(),
                    ErrorCode::BookingCannotReschedule
                ));
            }
        }

        // Парсим новую дату и время
        let date = parse_date(&new_date)?;
        let time = parse_time(&new_time)?;
        let new_start = combine_date_time(date, time);

        // Проверяем, что новое время в будущем
        if !is_future_datetime(new_start) {
            return Err(AppError::validation("Новое время должно быть в будущем".to_string(), ErrorCode::BookingDatePast));
        }

        // Получаем длительность занятия
        let lesson_duration: Option<i32> = sqlx::query_scalar(
            "SELECT lesson_duration_minutes FROM instructor_settings WHERE instructor_id = $1"
        )
        .bind(instructor_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| AppError::not_found(
            "Настройки инструктора не найдены. Пожалуйста, настройте параметры инструктора (длительность урока, перерывы, цены) перед использованием этой функции.".to_string(),
            ErrorCode::InstructorSettingsNotFound
        ))?;

        let new_end = add_minutes(new_start, lesson_duration.unwrap_or(60) as i64);

        // Проверяем доступность
        let is_available = self.availability_service
            .check_instructor_availability(instructor_id, new_start, new_end, Some(booking.school_id))
            .await?;

        if !is_available {
            return Err(AppError::conflict("Инструктор недоступен в новое время".to_string(), ErrorCode::StudentInstructorUnavailable));
        }

        // Проверяем конфликты
        let has_conflict = self.check_booking_conflict(instructor_id, new_start, new_end, Some(booking_id))
            .await?;

        if has_conflict {
            return Err(AppError::conflict("Конфликт с существующим бронированием".to_string(), ErrorCode::StudentBookingConflict));
        }

        // Устанавливаем дедлайн подтверждения
        let deadline = Utc::now() + Duration::hours(RESCHEDULE_CONFIRMATION_DEADLINE_HOURS);
        debug!("Предложено новое время: new_start={:?}, deadline={:?}", new_start, deadline);

        // Обновляем бронирование
        sqlx::query!(
            r#"
            UPDATE bookings
            SET 
                status = 'reschedule_pending',
                reschedule_proposed_start = $1,
                reschedule_proposed_end = $2,
                reschedule_deadline = $3,
                updated_at = NOW()
            WHERE id = $4
            "#,
            new_start,
            new_end,
            deadline,
            booking_id
        )
        .execute(&self.pool)
        .await?;
        info!("✅ Перенос предложен инструктором: booking_id={}, new_start={:?}", booking_id, new_start);

        // Создаем уведомление для студента
        self.notification_service
            .create_notification(
                booking.student_id,
                "Предложение переноса".to_string(),
                format!("Инструктор предложил перенести занятие на {}", new_start.format("%d.%m.%Y %H:%M")),
                "reschedule_proposed",
                Some(booking_id),
            )
            .await?;

        Ok(())
    }

    /// Подтверждает перенос (инициатива студента)
    pub async fn confirm_reschedule(
        &self,
        booking_id: Uuid,
        student_id: Uuid,
        confirm: bool,
    ) -> Result<(), AppError> {
        debug!("Подтверждение переноса: booking_id={}, student_id={}, confirm={}", booking_id, student_id, confirm);
        
        let booking = self.get_booking_by_id(booking_id).await?;

        // Проверяем права
        if booking.student_id != student_id {
            return Err(AppError::forbidden("Вы можете подтверждать только свои бронирования".to_string(), ErrorCode::StudentBookingNotOwned));
        }

        // Проверяем статус
        if booking.status != BookingStatus::ReschedulePending {
            return Err(AppError::validation("Нет ожидающего подтверждения переноса".to_string(), ErrorCode::BookingCannotReschedule));
        }

        if confirm {
            // Проверяем дедлайн
            if let Some(deadline) = booking.reschedule_deadline {
                if Utc::now() > deadline {
                    warn!("Время подтверждения переноса истекло: booking_id={}, deadline={:?}", booking_id, deadline);
                    // Просрочено
                    sqlx::query!(
                        "UPDATE bookings SET status = 'expired', updated_at = NOW() WHERE id = $1",
                        booking_id
                    )
                    .execute(&self.pool)
                    .await?;

                    return Err(AppError::validation("Время подтверждения истекло".to_string(), ErrorCode::BookingRescheduleDeadlineExpired));
                }
            }

            // Обновляем время атомарно
            let new_start = booking.reschedule_proposed_start
                .ok_or_else(|| AppError::internal(
                    "Предложенное время переноса не найдено. Инструктор не предложил новое время для переноса.".to_string(),
                    ErrorCode::BookingRescheduleProposedTimeNotFound
                ))?;
            let new_end = booking.reschedule_proposed_end
                .ok_or_else(|| AppError::internal(
                    "Предложенное время окончания переноса не найдено. Инструктор не предложил новое время окончания для переноса.".to_string(),
                    ErrorCode::BookingRescheduleProposedEndTimeNotFound
                ))?;

            debug!("Подтвержден перенос на новое время: new_start={:?}, new_end={:?}", new_start, new_end);

            sqlx::query!(
                r#"
                UPDATE bookings
                SET 
                    status = 'confirmed',
                    start_time = $1,
                    end_time = $2,
                    reschedule_proposed_start = NULL,
                    reschedule_proposed_end = NULL,
                    reschedule_deadline = NULL,
                    updated_at = NOW()
                WHERE id = $3
                "#,
                new_start,
                new_end,
                booking_id
            )
            .execute(&self.pool)
            .await?;
            info!("✅ Перенос подтвержден: booking_id={}, new_start={:?}", booking_id, new_start);

            // Уведомление
            self.notification_service
                .create_notification(
                    booking.instructor_id,
                    "Перенос подтвержден".to_string(),
                    "Курсант подтвердил перенос занятия".to_string(),
                    "reschedule_confirmed",
                    Some(booking_id),
                )
                .await?;
        } else {
            // Отклоняем перенос
            debug!("Перенос отклонен студентом: booking_id={}", booking_id);
            sqlx::query!(
                r#"
                UPDATE bookings
                SET 
                    status = 'confirmed',
                    reschedule_proposed_start = NULL,
                    reschedule_proposed_end = NULL,
                    reschedule_deadline = NULL,
                    updated_at = NOW()
                WHERE id = $1
                "#,
                booking_id
            )
            .execute(&self.pool)
            .await?;
            info!("✅ Перенос отклонен: booking_id={}, занятие остается на прежнее время", booking_id);

            // Уведомление
            self.notification_service
                .create_notification(
                    booking.instructor_id,
                    "Перенос отклонен".to_string(),
                    "Курсант отклонил перенос, занятие остается на прежнее время".to_string(),
                    "reschedule_rejected",
                    Some(booking_id),
                )
                .await?;
        }

        Ok(())
    }

    /// Отмечает бронирование как завершенное (инициатива инструктора)
    pub async fn complete_booking_by_instructor(
        &self,
        booking_id: Uuid,
        instructor_id: Uuid,
        comment: Option<String>,
    ) -> Result<Booking, AppError> {
        use crate::models::booking::BookingRow;

        let mut tx = self.pool.begin().await?;

        let booking_row = sqlx::query_as::<_, BookingRow>(
            r#"
            SELECT 
                id, student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price, rating, comment, cancellation_reason,
                reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                reschedule_deadline, created_at, updated_at
            FROM bookings
            WHERE id = $1
            FOR UPDATE
            "#
        )
        .bind(booking_id)
        .fetch_optional(&mut *tx)
        .await?
        .ok_or_else(|| {
            AppError::not_found(
                "Бронирование не найдено. Проверьте идентификатор бронирования.".to_string(),
                ErrorCode::InstructorBookingNotFound,
            )
        })?;

        let mut booking: Booking = booking_row.into();

        if booking.instructor_id != instructor_id {
            return Err(AppError::forbidden(
                "Вы можете завершать только свои занятия. Это занятие принадлежит другому инструктору."
                    .to_string(),
                ErrorCode::InstructorBookingNotOwned,
            ));
        }

        match booking.status {
            BookingStatus::Confirmed | BookingStatus::ReschedulePending => {}
            BookingStatus::Completed => {
                return Err(AppError::validation(
                    "Занятие уже завершено. Повторная отметка недоступна.".to_string(),
                    ErrorCode::BookingAlreadyCompleted,
                ));
            }
            BookingStatus::Cancelled | BookingStatus::LateCancel => {
                return Err(AppError::validation(
                    "Нельзя завершить отмененное занятие.".to_string(),
                    ErrorCode::BookingAlreadyCancelled,
                ));
            }
            BookingStatus::NoShow => {
                return Err(AppError::validation(
                    "Занятие уже отмечено как неявка. Завершить его нельзя.".to_string(),
                    ErrorCode::BookingAlreadyNoShow,
                ));
            }
            _ => {
                return Err(AppError::validation(
                    "Завершать можно только подтвержденные занятия.".to_string(),
                    ErrorCode::CommonValidationError,
                ));
            }
        }

        if booking.start_time > Utc::now() {
            warn!(
                "Попытка завершить будущее занятие: booking_id={}, start_time={:?}",
                booking_id, booking.start_time
            );
            return Err(AppError::validation(
                "Занятие еще не началось. Завершить можно только прошедшие занятия.".to_string(),
                ErrorCode::CommonValidationError,
            ));
        }

        let comment_clone = comment.clone();

        sqlx::query!(
            "UPDATE bookings SET status = 'completed', comment = $1, updated_at = NOW() WHERE id = $2",
            comment,
            booking_id
        )
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;

        booking.status = BookingStatus::Completed;
        booking.comment = comment_clone;

        Ok(booking)
    }

    /// Отмечает неявку (инициатива инструктора)
    pub async fn mark_no_show_by_instructor(
        &self,
        booking_id: Uuid,
        instructor_id: Uuid,
        comment: Option<String>,
    ) -> Result<(Booking, bool), AppError> {
        use crate::models::booking::BookingRow;

        let mut tx = self.pool.begin().await?;

        let booking_row = sqlx::query_as::<_, BookingRow>(
            r#"
            SELECT 
                id, student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price, rating, comment, cancellation_reason,
                reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                reschedule_deadline, created_at, updated_at
            FROM bookings
            WHERE id = $1
            FOR UPDATE
            "#
        )
        .bind(booking_id)
        .fetch_optional(&mut *tx)
        .await?
        .ok_or_else(|| {
            AppError::not_found(
                "Бронирование не найдено. Проверьте идентификатор бронирования.".to_string(),
                ErrorCode::InstructorBookingNotFound,
            )
        })?;

        let mut booking: Booking = booking_row.into();

        if booking.instructor_id != instructor_id {
            return Err(AppError::forbidden(
                "Вы можете отмечать неявку только для своих занятий. Это занятие принадлежит другому инструктору."
                    .to_string(),
                ErrorCode::InstructorBookingNotOwned,
            ));
        }

        match booking.status {
            BookingStatus::Confirmed | BookingStatus::Pending => {}
            BookingStatus::Cancelled | BookingStatus::LateCancel => {
                return Err(AppError::validation(
                    "Нельзя отметить неявку для отмененного занятия.".to_string(),
                    ErrorCode::BookingAlreadyCancelled,
                ));
            }
            BookingStatus::Completed => {
                return Err(AppError::validation(
                    "Занятие уже завершено. Нельзя отметить неявку.".to_string(),
                    ErrorCode::BookingAlreadyCompleted,
                ));
            }
            BookingStatus::NoShow => {
                return Err(AppError::validation(
                    "Неявка уже отмечена для этого занятия.".to_string(),
                    ErrorCode::BookingAlreadyNoShow,
                ));
            }
            _ => {
                return Err(AppError::validation(
                    "Неявку можно отметить только для подтвержденных или ожидающих занятий."
                        .to_string(),
                    ErrorCode::BookingCannotReschedule,
                ));
            }
        }

        let now = Utc::now();
        if booking.start_time > now {
            return Err(AppError::validation(
                "Урок еще не начался. Неявку можно отметить только после начала урока.".to_string(),
                ErrorCode::InstructorNoShowTooEarly,
            ));
        }

        let hours_passed = (now - booking.start_time).num_hours();
        if hours_passed > MAX_NO_SHOW_HOURS {
            warn!(
                "Попытка отметить неявку более чем через {} часов: booking_id={}, hours_passed={}",
                MAX_NO_SHOW_HOURS, booking_id, hours_passed
            );
            return Err(AppError::validation(
                format!(
                    "Неявку можно отметить только в течение {} часов после начала урока.",
                    MAX_NO_SHOW_HOURS
                ),
                ErrorCode::InstructorNoShowTooLate,
            ));
        }

        let comment_clone = comment.clone();
        let mut lesson_returned = false;

        sqlx::query!(
            "UPDATE bookings SET status = 'no_show', comment = $1, updated_at = NOW() WHERE id = $2",
            comment,
            booking_id
        )
        .execute(&mut *tx)
        .await?;

        if let Some(student_package_id) = booking.student_package_id {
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
            lesson_returned = true;
        }

        tx.commit().await?;

        booking.status = BookingStatus::NoShow;
        booking.comment = comment_clone;

        Ok((booking, lesson_returned))
    }

    /// Получает бронирование по ID
    pub async fn get_booking_by_id(&self, booking_id: Uuid) -> Result<Booking, AppError> {
        use crate::models::booking::BookingRow;
        let booking_row = sqlx::query_as::<_, BookingRow>(
            r#"
            SELECT 
                id, student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price, rating, comment, cancellation_reason,
                reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                reschedule_deadline, created_at, updated_at
            FROM bookings
            WHERE id = $1
            "#
        )
        .bind(booking_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| AppError::not_found(
            "Бронирование не найдено. Проверьте правильность идентификатора бронирования.".to_string(),
            ErrorCode::StudentBookingNotFound
        ))?;

        Ok(booking_row.into())
    }

    /// Получает бронирования студента
    pub async fn get_student_bookings(&self, student_id: Uuid) -> Result<Vec<Booking>, AppError> {
        use crate::models::booking::BookingRow;
        let booking_rows: Vec<BookingRow> = sqlx::query_as::<_, BookingRow>(
            r#"
            SELECT 
                id, student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price, rating, comment, cancellation_reason,
                reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                reschedule_deadline, created_at, updated_at
            FROM bookings
            WHERE student_id = $1
            ORDER BY start_time DESC
            "#
        )
        .bind(student_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(booking_rows.into_iter().map(|r| r.into()).collect())
    }

    /// Получает бронирования инструктора
    pub async fn get_instructor_bookings(
        &self,
        instructor_id: Uuid,
        from: Option<DateTime<Utc>>,
        to: Option<DateTime<Utc>>,
    ) -> Result<Vec<Booking>, AppError> {
        use crate::models::booking::BookingRow;
        let booking_rows: Vec<BookingRow> = if let (Some(from_date), Some(to_date)) = (from, to) {
            sqlx::query_as::<_, BookingRow>(
                r#"
                SELECT 
                    id, student_id, instructor_id, school_id, location_id,
                    package_id, student_package_id, status, gearbox,
                    start_time, end_time, price, rating, comment, cancellation_reason,
                    reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                    reschedule_deadline, created_at, updated_at
                FROM bookings
                WHERE instructor_id = $1 AND start_time >= $2 AND start_time <= $3
                ORDER BY start_time ASC
                "#
            )
            .bind(instructor_id)
            .bind(from_date)
            .bind(to_date)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query_as::<_, BookingRow>(
                r#"
                SELECT 
                    id, student_id, instructor_id, school_id, location_id,
                    package_id, student_package_id, status, gearbox,
                    start_time, end_time, price, rating, comment, cancellation_reason,
                    reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                    reschedule_deadline, created_at, updated_at
                FROM bookings
                WHERE instructor_id = $1
                ORDER BY start_time ASC
                "#
            )
            .bind(instructor_id)
            .fetch_all(&self.pool)
            .await?
        };

        Ok(booking_rows.into_iter().map(|r| r.into()).collect())
    }

    /// Атомарно переносит бронирование (отмена старого + создание нового в транзакции)
    pub async fn reschedule_booking(
        &self,
        booking: Booking,
        student_id: Uuid,
        new_start_time: DateTime<Utc>,
        new_end_time: DateTime<Utc>,
    ) -> Result<Booking, AppError> {
        // Проверяем принадлежность
        if booking.student_id != student_id {
            return Err(AppError::forbidden(
                "Вы можете переносить только свои бронирования".to_string(),
                ErrorCode::StudentBookingNotOwned,
            ));
        }

        // Проверяем допустимые статусы
        match booking.status {
            BookingStatus::Confirmed | BookingStatus::Pending => {}
            BookingStatus::Cancelled => {
                return Err(AppError::validation(
                    "Нельзя перенести отмененное бронирование. Бронирование уже отменено.".to_string(),
                    ErrorCode::BookingAlreadyCancelled,
                ));
            }
            BookingStatus::Completed => {
                return Err(AppError::validation(
                    "Нельзя перенести завершенное бронирование. Занятие уже проведено.".to_string(),
                    ErrorCode::BookingAlreadyCompleted,
                ));
            }
            BookingStatus::NoShow => {
                return Err(AppError::validation(
                    "Нельзя перенести бронирование, отмеченное как неявка. Занятие уже отмечено как неявка."
                        .to_string(),
                    ErrorCode::BookingAlreadyNoShow,
                ));
            }
            _ => {
                return Err(AppError::validation(
                    "Перенос возможен только для активных подтвержденных или ожидающих бронирований."
                        .to_string(),
                    ErrorCode::BookingCannotReschedule,
                ));
            }
        }

        // Повторная валидация пакета перед переносом
        if let (Some(package_id), Some(student_package_id)) = (booking.package_id, booking.student_package_id) {
            self.validate_package_for_reschedule(student_package_id, package_id, new_start_time)
                .await?;
        }

        self.reschedule_booking_atomic(
            booking.id,
            student_id,
            new_start_time,
            new_end_time,
            booking.instructor_id,
            booking.school_id,
            booking.location_id,
            booking.package_id,
            booking.student_package_id,
            booking.gearbox,
        )
        .await
    }

    /// Проверяет пакет перед переносом (без блокировки)
    async fn validate_package_for_reschedule(
        &self,
        student_package_id: Uuid,
        package_id: Uuid,
        new_start_time: DateTime<Utc>,
    ) -> Result<(), AppError> {
        #[derive(sqlx::FromRow)]
        struct PackageInfo {
            max_booking_days: i32,
            is_active: bool,
        }

        #[derive(sqlx::FromRow)]
        struct StudentPackageInfo {
            lessons_remaining: i32,
            valid_until: chrono::NaiveDate,
            purchased_at: DateTime<Utc>,
        }

        let package = sqlx::query_as::<_, PackageInfo>(
            r#"
            SELECT max_booking_days, is_active
            FROM packages
            WHERE id = $1
            "#
        )
        .bind(package_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| {
            AppError::not_found(
                "Пакет не найден. Обратитесь в поддержку или выберите другой пакет.".to_string(),
                ErrorCode::BookingPackageNotFound,
            )
        })?;

        if !package.is_active {
            return Err(AppError::validation(
                "Пакет неактивен. Нельзя перенести бронирование с использованием неактивного пакета."
                    .to_string(),
                ErrorCode::BookingPackageInactive,
            ));
        }

        let student_package = sqlx::query_as::<_, StudentPackageInfo>(
            r#"
            SELECT lessons_remaining, valid_until, purchased_at
            FROM student_packages
            WHERE id = $1
            "#
        )
        .bind(student_package_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| {
            AppError::not_found(
                "Активный пакет студента не найден. Убедитесь, что пакет существует и активен."
                    .to_string(),
                ErrorCode::StudentPackageNotFound,
            )
        })?;

        if student_package.lessons_remaining <= 0 {
            return Err(AppError::validation(
                "Нет доступных уроков в пакете. Приобретите новый пакет или выберите оплату без пакета."
                    .to_string(),
                ErrorCode::StudentPackageExpired,
            ));
        }

        let new_date = new_start_time.date_naive();

        if student_package.valid_until < new_date {
            return Err(AppError::validation(
                "Срок действия пакета истек к выбранной дате переноса. Выберите более раннюю дату или приобретите новый пакет."
                    .to_string(),
                ErrorCode::StudentPackageExpired,
            ));
        }

        let max_booking_date =
            student_package.purchased_at.date_naive() + chrono::Duration::days(package.max_booking_days as i64);
        if new_date > max_booking_date {
            return Err(AppError::validation(
                "Перенос выходит за пределы максимального срока использования пакета. Выберите более раннюю дату."
                    .to_string(),
                ErrorCode::BookingDateTooFar,
            ));
        }

        Ok(())
    }

    /// Атомарно переносит бронирование (отмена старого + создание нового в транзакции)
    pub async fn reschedule_booking_atomic(
        &self,
        old_booking_id: Uuid,
        student_id: Uuid,
        new_start_time: DateTime<Utc>,
        new_end_time: DateTime<Utc>,
        instructor_id: Uuid,
        school_id: Uuid,
        location_id: Uuid,
        package_id: Option<Uuid>,
        student_package_id: Option<Uuid>,
        gearbox: GearboxType,
    ) -> Result<Booking, AppError> {
        // Начинаем транзакцию
        let mut tx = self.pool.begin().await?;

        // Валидируем пакет и блокируем записи, если используется пакет
        if let (Some(sp_id), Some(pkg_id)) = (student_package_id, package_id) {
            #[derive(sqlx::FromRow)]
            struct LockedStudentPackage {
                lessons_remaining: i32,
                valid_until: chrono::NaiveDate,
                purchased_at: DateTime<Utc>,
            }

            #[derive(sqlx::FromRow)]
            struct LockedPackage {
                max_booking_days: i32,
                is_active: bool,
            }

            let student_package = sqlx::query_as::<_, LockedStudentPackage>(
                r#"
                SELECT lessons_remaining, valid_until, purchased_at
                FROM student_packages
                WHERE id = $1
                FOR UPDATE
                "#
            )
            .bind(sp_id)
            .fetch_optional(&mut *tx)
            .await?
            .ok_or_else(|| {
                AppError::not_found(
                    "Пакет студента не найден или недоступен. Убедитесь, что пакет существует и активен."
                        .to_string(),
                    ErrorCode::StudentPackageNotFound,
                )
            })?;

            if student_package.lessons_remaining <= 0 {
                return Err(AppError::validation(
                    "Нет доступных уроков в пакете. Все уроки использованы или пакет недоступен."
                        .to_string(),
                    ErrorCode::StudentPackageExpired,
                ));
            }

            let package = sqlx::query_as::<_, LockedPackage>(
                r#"
                SELECT max_booking_days, is_active
                FROM packages
                WHERE id = $1
                FOR UPDATE
                "#
            )
            .bind(pkg_id)
            .fetch_optional(&mut *tx)
            .await?
            .ok_or_else(|| {
                AppError::not_found(
                    "Пакет не найден. Обратитесь в поддержку или выберите другой пакет.".to_string(),
                    ErrorCode::BookingPackageNotFound,
                )
            })?;

            if !package.is_active {
                return Err(AppError::validation(
                    "Пакет неактивен. Нельзя перенести бронирование с использованием неактивного пакета."
                        .to_string(),
                    ErrorCode::BookingPackageInactive,
                ));
            }

            let new_date = new_start_time.date_naive();

            if student_package.valid_until < new_date {
                return Err(AppError::validation(
                    "Срок действия пакета истек к новой дате урока. Выберите другую дату или приобретите новый пакет."
                        .to_string(),
                    ErrorCode::StudentPackageExpired,
                ));
            }

            let max_booking_date =
                student_package.purchased_at.date_naive() + chrono::Duration::days(package.max_booking_days as i64);
            if new_date > max_booking_date {
                return Err(AppError::validation(
                    "Перенос выходит за пределы максимального срока использования пакета. Выберите более раннюю дату."
                        .to_string(),
                    ErrorCode::BookingDateTooFar,
                ));
            }
        }

        // Отменяем старое бронирование
        sqlx::query!(
            r#"
            UPDATE bookings
            SET status = 'cancelled', cancellation_reason = $1, updated_at = NOW()
            WHERE id = $2 AND student_id = $3
            "#,
            Some("Перенос на другое время".to_string()),
            old_booking_id,
            student_id
        )
        .execute(&mut *tx)
        .await?;

        // Возвращаем урок в пакет, если был из пакета
        if let Some(sp_id) = student_package_id {
            sqlx::query!(
                r#"
                UPDATE student_packages
                SET 
                    lessons_used = GREATEST(0, lessons_used - 1),
                    lessons_remaining = lessons_remaining + 1,
                    updated_at = NOW()
                WHERE id = $1
                "#,
                sp_id
            )
            .execute(&mut *tx)
            .await?;
        }

        // Получаем цену
        let price = self.get_lesson_price(instructor_id, location_id, gearbox).await?
            .ok_or_else(|| AppError::not_found(
                "Цена урока не найдена. Инструктор не установил цены для этого типа коробки передач. Обратитесь в поддержку.".to_string(),
                ErrorCode::BookingPriceNotFound
            ))?;

        // Создаем новое бронирование
        use crate::models::booking::BookingRow;
        let new_booking_row = sqlx::query_as::<_, BookingRow>(
            r#"
            INSERT INTO bookings (
                student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price, reschedule_from_booking_id
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12)
            RETURNING 
                id, student_id, instructor_id, school_id, location_id,
                package_id, student_package_id, status, gearbox,
                start_time, end_time, price, rating, comment, cancellation_reason,
                reschedule_from_booking_id, reschedule_proposed_start, reschedule_proposed_end,
                reschedule_deadline, created_at, updated_at
            "#
        )
        .bind(student_id)
        .bind(instructor_id)
        .bind(school_id)
        .bind(location_id)
        .bind(package_id)
        .bind(student_package_id)
        .bind(BookingStatus::Pending)
        .bind(gearbox)
        .bind(new_start_time)
        .bind(new_end_time)
        .bind(price)
        .bind(Some(old_booking_id))
        .fetch_one(&mut *tx)
        .await?;
        let new_booking: Booking = new_booking_row.into();

        // Используем урок из пакета, если был из пакета
        if let Some(sp_id) = student_package_id {
            sqlx::query!(
                r#"
                UPDATE student_packages
                SET 
                    lessons_used = lessons_used + 1,
                    lessons_remaining = lessons_remaining - 1,
                    updated_at = NOW()
                WHERE id = $1 AND lessons_remaining > 0
                "#,
                sp_id
            )
            .execute(&mut *tx)
            .await?;
        }

        // Коммитим транзакцию
        tx.commit().await?;

        // Создаем уведомления (вне транзакции)
        self.notification_service
            .create_notification(
                instructor_id,
                "Бронирование перенесено".to_string(),
                format!("Курсант перенес занятие на {}", new_start_time.format("%d.%m.%Y %H:%M")),
                "booking_rescheduled",
                Some(new_booking.id),
            )
            .await?;

        self.notification_service
            .create_notification(
                student_id,
                "Бронирование перенесено".to_string(),
                format!("Ваше занятие перенесено на {}", new_start_time.format("%d.%m.%Y %H:%M")),
                "booking_rescheduled",
                Some(new_booking.id),
            )
            .await?;

        Ok(new_booking)
    }
}

