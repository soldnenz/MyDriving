use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use sqlx::PgPool;
use uuid::Uuid;
use tracing::debug;

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::utils::date_time::combine_date_time;
use crate::models::booking::{CreateBookingRequest, CancelBookingRequestBody};
use crate::services::booking::BookingService;
use crate::services::notification::in_memory::InMemoryNotificationService;
use crate::services::package::PackageService;
use crate::middleware::auth::AuthMiddleware;

/// Получает user_id из расширений запроса
fn get_user_id(req: &HttpRequest) -> Result<Uuid, AppError> {
    req.extensions()
        .get::<Uuid>()
        .copied()
        .ok_or_else(|| AppError::unauthorized(
            "Пользователь не авторизован. Пожалуйста, войдите в систему.".to_string(),
            ErrorCode::CommonUnauthorized
        ))
}

fn get_user_role(req: &HttpRequest) -> Result<crate::models::user::UserRole, AppError> {
    req.extensions()
        .get::<crate::models::user::UserRole>()
        .copied()
        .ok_or_else(|| AppError::unauthorized(
            "Роль пользователя не найдена. Пожалуйста, войдите в систему снова.".to_string(),
            ErrorCode::CommonUnauthorized
        ))
}

fn check_student_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = get_user_role(req)?;
    if role != crate::models::user::UserRole::Student {
        return Err(AppError::forbidden(
            "Только курсанты могут выполнять это действие. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::RoleStudentRequired
        ));
    }
    Ok(())
}

pub async fn get_overview(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let student_id = get_user_id(&req)?;
    debug!("Получение обзора студента: student_id={}", student_id);
    let booking_service = BookingService::new(pool.get_ref().clone());
    let package_service = PackageService::new(pool.get_ref().clone());

    // Получаем активный пакет
    let packages = package_service.get_student_packages(student_id).await?;
    let active_package = packages.iter()
        .find(|p| p.lessons_remaining > 0 && p.valid_until >= chrono::Utc::now().date_naive());

    // Получаем ближайшее бронирование
    let bookings = booking_service.get_student_bookings(student_id).await?;
    let next_booking = bookings.iter()
        .find(|b| matches!(b.status, crate::models::booking::BookingStatus::Confirmed | crate::models::booking::BookingStatus::Pending));

    // Получаем предстоящие бронирования
    let upcoming = bookings.iter()
        .filter(|b| b.start_time > chrono::Utc::now())
        .take(5)
        .cloned()
        .collect::<Vec<_>>();

    Ok(responses::success(serde_json::json!({
        "package": active_package,
        "next_booking": next_booking,
        "upcoming": upcoming
    })))
}

pub async fn create_booking(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<CreateBookingRequest>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let student_id = get_user_id(&req)?;
    debug!("Создание бронирования: student_id={}, instructor_id={}, date={}, time={}", 
        student_id, body.instructor_id, body.date, body.time);
    let booking_service = BookingService::new(pool.get_ref().clone());

    let booking = booking_service.create_booking(student_id, body.into_inner()).await?;

    Ok(responses::success(serde_json::json!({
        "booking_id": booking.id,
        "status": booking.status
    })))
}

pub async fn get_bookings(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    query: web::Query<BookingsQuery>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let student_id = get_user_id(&req)?;
    debug!("Получение бронирований студента: student_id={}, filters={:?}", student_id, query);
    let booking_service = BookingService::new(pool.get_ref().clone());

    let bookings = booking_service.get_student_bookings(student_id).await?;

    // Фильтруем по статусу, если указан
    let mut filtered = bookings;
    if let Some(ref status) = query.status {
        filtered = filtered.into_iter()
            .filter(|b| {
                match status.as_str() {
                    "upcoming" => b.start_time > chrono::Utc::now(),
                    "past" => b.start_time <= chrono::Utc::now(),
                    "confirmed" => matches!(b.status, crate::models::booking::BookingStatus::Confirmed),
                    "pending" => matches!(b.status, crate::models::booking::BookingStatus::Pending),
                    "completed" => matches!(b.status, crate::models::booking::BookingStatus::Completed),
                    "cancelled" => matches!(b.status, crate::models::booking::BookingStatus::Cancelled),
                    _ => true,
                }
            })
            .collect();
    }

    // Фильтруем по датам, если указаны
    if let Some(ref date_from) = query.date_from {
        if let Ok(from) = chrono::DateTime::parse_from_rfc3339(date_from) {
            let from_utc = from.with_timezone(&chrono::Utc);
            filtered = filtered.into_iter()
                .filter(|b| b.start_time >= from_utc)
                .collect();
        }
    }

    if let Some(ref date_to) = query.date_to {
        if let Ok(to) = chrono::DateTime::parse_from_rfc3339(date_to) {
            let to_utc = to.with_timezone(&chrono::Utc);
            filtered = filtered.into_iter()
                .filter(|b| b.start_time <= to_utc)
                .collect();
        }
    }

    Ok(responses::success(filtered))
}

pub async fn cancel_booking(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<CancelBookingRequestBody>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let student_id = get_user_id(&req)?;
    debug!("Отмена бронирования студентом: booking_id={}, student_id={}", booking_id, student_id);
    let booking_service = BookingService::new(pool.get_ref().clone());

    booking_service.cancel_booking(*booking_id, student_id, body.reason.clone()).await?;

    Ok(responses::success_message("Бронирование отменено"))
}

pub async fn reschedule_booking(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<RescheduleBookingRequest>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let student_id = get_user_id(&req)?;
    debug!("Перенос бронирования студентом: booking_id={}, student_id={}, new_date={}, new_time={}", 
        booking_id, student_id, body.date, body.time);
    let booking_service = BookingService::new(pool.get_ref().clone());

    // Парсим дату и время
    let date = chrono::NaiveDate::parse_from_str(&body.date, "%Y-%m-%d")
        .map_err(|_| AppError::validation(
            "Неверный формат даты. Используйте формат YYYY-MM-DD (например, 2024-12-25).".to_string(),
            ErrorCode::BookingDateInvalid
        ))?;
    let time = chrono::NaiveTime::parse_from_str(&body.time, "%H:%M")
        .map_err(|_| AppError::validation(
            "Неверный формат времени. Используйте формат HH:MM (например, 14:30).".to_string(),
            ErrorCode::BookingTimeInvalid
        ))?;

    // Проверяем, что бронирование принадлежит студенту
    let booking = booking_service.get_booking_by_id(*booking_id).await?;
    if booking.student_id != student_id {
        use crate::utils::security_logging::log_unauthorized_access_attempt;
        log_unauthorized_access_attempt(
            student_id,
            "booking",
            *booking_id,
            booking.student_id,
            "reschedule_booking"
        );
        return Err(AppError::forbidden(
            "Вы можете переносить только свои бронирования. Это бронирование принадлежит другому пользователю.".to_string(),
            ErrorCode::StudentBookingNotOwned
        ));
    }

    // Проверяем, что можно переносить (≥24 часа до начала)
    let now = chrono::Utc::now();
    let hours_until_start = (booking.start_time - now).num_hours();
    if hours_until_start < 24 {
        return Err(AppError::validation(
            format!("Перенос возможен только за 24 часа до начала занятия. До начала занятия осталось менее 24 часов. Вы можете отменить бронирование, если это необходимо."),
            ErrorCode::StudentRescheduleTooLate
        ));
    }

    // Валидация даты - проверяем разумные пределы (не в далеком прошлом/будущем)
    let today = chrono::Utc::now().date_naive();
    let min_date = today;
    let max_date = today + chrono::Duration::days(365 * 2); // Максимум 2 года вперед
    
    if date < min_date {
        return Err(AppError::validation(
            "Дата не может быть в прошлом. Выберите дату сегодня или в будущем.".to_string(),
            ErrorCode::StudentRescheduleInvalidDate
        ));
    }
    if date > max_date {
        return Err(AppError::validation(
            "Дата не может быть более чем на 2 года вперед. Выберите дату в пределах ближайших 2 лет.".to_string(),
            ErrorCode::StudentRescheduleInvalidDate
        ));
    }

    // Создаем новое бронирование на новое время
    let new_start_time = combine_date_time(date, time);
    let new_end_time = new_start_time + chrono::Duration::minutes(
        (booking.end_time - booking.start_time).num_minutes()
    );

    // Проверяем доступность инструктора
    let availability_service = crate::services::availability::AvailabilityService::new(pool.get_ref().clone());
    let is_available = availability_service.check_instructor_availability(
        booking.instructor_id,
        new_start_time,
        new_end_time,
        Some(booking.school_id),
    ).await?;

    if !is_available {
        return Err(AppError::conflict(
            "Инструктор недоступен в это время. Выберите другое время или дату.".to_string(),
            ErrorCode::StudentInstructorUnavailable
        ));
    }

    // Проверяем конфликты
    let has_conflict = booking_service.check_booking_conflict(
        booking.instructor_id,
        new_start_time,
        new_end_time,
        Some(*booking_id),
    ).await?;

    if has_conflict {
        return Err(AppError::conflict(
            "Конфликт с существующим бронированием. Инструктор уже занят в это время. Выберите другое время.".to_string(),
            ErrorCode::StudentBookingConflict
        ));
    }

    // Переносим бронирование с повторной валидацией пакета и атомарным переносом
    let new_booking = booking_service
        .reschedule_booking(
            booking,
            student_id,
            new_start_time,
            new_end_time,
        )
        .await?;

    Ok(responses::success(serde_json::json!({
        "booking_id": new_booking.id,
        "status": new_booking.status
    })))
}

pub async fn confirm_reschedule(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<ConfirmRescheduleRequest>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let student_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    booking_service.confirm_reschedule(*booking_id, student_id, body.confirm).await?;

    Ok(responses::success_message(if body.confirm { "Перенос подтвержден" } else { "Перенос отклонен" }))
}

pub async fn get_profile(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let user_id = get_user_id(&req)?;
    let auth_service = crate::services::auth::AuthService::new(
        pool.get_ref().clone(),
        req.app_data::<web::Data<crate::config::Config>>()
            .ok_or_else(|| AppError::internal("Конфигурация приложения не найдена. Пожалуйста, обратитесь в поддержку.".to_string(), ErrorCode::InternalConfigNotFound))?
            .get_ref()
            .clone()
    );

    let user = auth_service.get_user_by_id(user_id).await?;

    Ok(responses::success(crate::models::user::UserResponse::from(user)))
}

pub async fn update_profile(
    _pool: web::Data<PgPool>,
    req: HttpRequest,
    _body: web::Json<crate::models::user::UpdateUserRequest>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    // Профиль нельзя менять (по требованию)
    Err(AppError::forbidden(
        "Изменение профиля запрещено. По политике безопасности профиль нельзя изменять после регистрации. Обратитесь в поддержку, если необходимо изменить данные.".to_string(),
        ErrorCode::StudentProfileUpdateForbidden
    ))
}

pub async fn get_notifications(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let user_id = get_user_id(&req)?;
    let notification_service = InMemoryNotificationService::new(pool.get_ref().clone());

    let notifications = notification_service.get_user_notifications(user_id, Some(50)).await?;

    Ok(responses::success(notifications))
}

pub async fn mark_all_notifications_read(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let user_id = get_user_id(&req)?;
    let notification_service = InMemoryNotificationService::new(pool.get_ref().clone());

    notification_service.mark_all_as_read(user_id).await?;

    Ok(responses::success_message("Все уведомления отмечены как прочитанные"))
}

pub async fn get_unread_count(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let user_id = get_user_id(&req)?;
    let notification_service = InMemoryNotificationService::new(pool.get_ref().clone());

    let count = notification_service.get_unread_count(user_id).await?;

    Ok(responses::success(serde_json::json!({
        "count": count
    })))
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/overview")
            .route(web::get().to(get_overview))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings")
            .route(web::get().to(get_bookings))
            .route(web::post().to(create_booking))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings/{id}/cancel")
            .route(web::post().to(cancel_booking))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings/{id}/reschedule")
            .route(web::post().to(reschedule_booking))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings/{id}/confirm-reschedule")
            .route(web::post().to(confirm_reschedule))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/profile")
            .route(web::get().to(get_profile))
            .route(web::patch().to(update_profile))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/notifications")
            .route(web::get().to(get_notifications))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/notifications/mark-all-read")
            .route(web::post().to(mark_all_notifications_read))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/notifications/unread-count")
            .route(web::get().to(get_unread_count))
            .wrap(AuthMiddleware::require_auth())
    );
}

#[derive(serde::Deserialize)]
pub struct ConfirmRescheduleRequest {
    pub confirm: bool,
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct BookingsQuery {
    pub status: Option<String>,
    pub date_from: Option<String>,
    pub date_to: Option<String>,
}

#[derive(serde::Deserialize)]
pub struct RescheduleBookingRequest {
    pub date: String,
    pub time: String,
}
