use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use sqlx::PgPool;
use uuid::Uuid;
use chrono::{DateTime, Utc};
use tracing::{debug, info, warn};

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::models::booking::{InstructorRescheduleRequestBody, CompleteBookingRequestBody, NoShowBookingRequestBody, CancelBookingRequestBody};
use crate::models::availability::{CreateAvailabilityRuleRequest, CreateAvailabilityExceptionRequest};
use crate::services::booking::BookingService;
use crate::services::availability::AvailabilityService;
use crate::middleware::auth::AuthMiddleware;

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

fn check_instructor_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = get_user_role(req)?;
    if role != crate::models::user::UserRole::Instructor {
        return Err(AppError::forbidden(
            "Только инструкторы могут выполнять это действие. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::RoleInstructorRequired
        ));
    }
    Ok(())
}

pub async fn get_overview(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    let today_start = Utc::now().date_naive().and_hms_opt(0, 0, 0).unwrap();
    let today_end = Utc::now().date_naive().and_hms_opt(23, 59, 59).unwrap();

    let bookings = booking_service.get_instructor_bookings(
        instructor_id,
        Some(DateTime::from_naive_utc_and_offset(today_start, Utc)),
        Some(DateTime::from_naive_utc_and_offset(today_end, Utc)),
    ).await?;

    let pending_requests = bookings.iter()
        .filter(|b| matches!(b.status, crate::models::booking::BookingStatus::Pending))
        .count();

    let today_confirmed = bookings.iter()
        .filter(|b| matches!(b.status, crate::models::booking::BookingStatus::Confirmed))
        .count();

    Ok(responses::success(serde_json::json!({
        "kpi": {
            "pending_requests": pending_requests,
            "today_confirmed": today_confirmed,
            "free_windows": 0, // TODO: Вычислить
            "cancelled_today": bookings.iter().filter(|b| matches!(b.status, crate::models::booking::BookingStatus::Cancelled)).count()
        },
        "today": bookings
    })))
}

pub async fn get_schedule(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    query: web::Query<ScheduleQuery>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    let from = query.from.as_ref()
        .and_then(|s| DateTime::parse_from_rfc3339(s).ok())
        .map(|dt| dt.with_timezone(&Utc));
    let to = query.to.as_ref()
        .and_then(|s| DateTime::parse_from_rfc3339(s).ok())
        .map(|dt| dt.with_timezone(&Utc));

    let bookings = booking_service.get_instructor_bookings(instructor_id, from, to).await?;

    Ok(responses::success(serde_json::json!({
        "bookings": bookings,
        "blocks": [] // TODO: Реализовать блоки времени
    })))
}

pub async fn get_requests(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    _query: web::Query<RequestsQuery>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    // Получаем все бронирования со статусом pending
    let all_bookings = booking_service.get_instructor_bookings(instructor_id, None, None).await?;
    let requests = all_bookings.into_iter()
        .filter(|b| matches!(b.status, crate::models::booking::BookingStatus::Pending))
        .collect::<Vec<_>>();

    Ok(responses::success(requests))
}

pub async fn approve_request(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());
    let booking = booking_service.get_booking_by_id(*booking_id).await?;

    if booking.instructor_id != instructor_id {
        warn!("Попытка одобрить чужую заявку: booking_id={}, instructor_id={}, owner_id={}", 
            booking_id, instructor_id, booking.instructor_id);
        return Err(AppError::forbidden(
            "Вы можете одобрять только свои заявки. Это заявка принадлежит другому инструктору.".to_string(),
            ErrorCode::InstructorBookingNotOwned
        ));
    }

    if booking.status != crate::models::booking::BookingStatus::Pending {
        warn!("Попытка одобрить уже обработанную заявку: booking_id={}, status={:?}", 
            booking_id, booking.status);
        return Err(AppError::validation(
            format!("Заявка уже обработана. Текущий статус: {:?}. Вы не можете изменить статус уже обработанной заявки.", booking.status),
            ErrorCode::InstructorBookingNotFound
        ));
    }

    // Обновляем статус
    sqlx::query!(
        "UPDATE bookings SET status = 'confirmed', updated_at = NOW() WHERE id = $1",
        *booking_id
    )
    .execute(pool.get_ref())
    .await?;
    info!("✅ Заявка одобрена: booking_id={}, instructor_id={}", booking_id, instructor_id);

    // Создаем уведомления
    let notification_service = crate::services::notification::in_memory::InMemoryNotificationService::new(pool.get_ref().clone());
    
    // Уведомление для студента
    notification_service.create_notification(
        booking.student_id,
        "Заявка одобрена".to_string(),
        format!("Инструктор одобрил вашу заявку на занятие {}", booking.start_time.format("%d.%m.%Y %H:%M")),
        "booking_approved",
        Some(*booking_id),
    ).await?;

    // Уведомление для инструктора
    notification_service.create_notification(
        instructor_id,
        "Заявка одобрена".to_string(),
        format!("Вы одобрили заявку на занятие {}", booking.start_time.format("%d.%m.%Y %H:%M")),
        "booking_approved",
        Some(*booking_id),
    ).await?;

    Ok(responses::success(serde_json::json!({
        "ok": true,
        "booking_id": booking_id.to_string()
    })))
}

pub async fn reject_request(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<RejectRequestBody>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    debug!("Отклонение заявки: booking_id={}, instructor_id={}", booking_id, instructor_id);
    let booking_service = BookingService::new(pool.get_ref().clone());

    let booking = booking_service.get_booking_by_id(*booking_id).await?;

    if booking.instructor_id != instructor_id {
        return Err(AppError::forbidden(
            "Вы можете отклонять только свои заявки. Это заявка принадлежит другому инструктору.".to_string(),
            ErrorCode::InstructorBookingNotOwned
        ));
    }

    if booking.status != crate::models::booking::BookingStatus::Pending {
        return Err(AppError::validation(
            format!("Заявка уже обработана. Текущий статус: {:?}. Вы не можете изменить статус уже обработанной заявки.", booking.status),
            ErrorCode::InstructorBookingNotFound
        ));
    }

    // Отклоняем атомарно (в транзакции)
    let mut tx = pool.begin().await?;
    debug!("Начата транзакция для отклонения заявки");

    // Обновляем статус
    sqlx::query!(
        "UPDATE bookings SET status = 'cancelled', cancellation_reason = $1, updated_at = NOW() WHERE id = $2",
        body.reason,
        *booking_id
    )
    .execute(&mut *tx)
    .await?;

    // Возвращаем урок, если был из пакета (в транзакции)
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
    info!("✅ Заявка отклонена: booking_id={}, instructor_id={}, lesson_returned={}", 
        booking_id, instructor_id, booking.student_package_id.is_some());

    // Создаем уведомления
    let notification_service = crate::services::notification::in_memory::InMemoryNotificationService::new(pool.get_ref().clone());
    
    // Уведомление для студента
    let student_message = if booking.student_package_id.is_some() {
        format!("Инструктор отклонил вашу заявку. Урок возвращен в пакет. Причина: {}", 
            body.reason.as_deref().unwrap_or("не указана"))
    } else {
        format!("Инструктор отклонил вашу заявку. Причина: {}", 
            body.reason.as_deref().unwrap_or("не указана"))
    };
    
    notification_service.create_notification(
        booking.student_id,
        "Заявка отклонена".to_string(),
        student_message,
        "booking_rejected",
        Some(*booking_id),
    ).await?;

    // Уведомление для инструктора
    notification_service.create_notification(
        instructor_id,
        "Заявка отклонена".to_string(),
        format!("Вы отклонили заявку на занятие {}", booking.start_time.format("%d.%m.%Y %H:%M")),
        "booking_rejected",
        Some(*booking_id),
    ).await?;

    Ok(responses::success_message("Заявка отклонена"))
}

pub async fn propose_alternatives(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<ProposeAlternativesBody>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    let booking = booking_service.get_booking_by_id(*booking_id).await?;

    if booking.instructor_id != instructor_id {
        return Err(AppError::forbidden(
            "Вы можете предлагать альтернативы только для своих заявок. Это заявка принадлежит другому инструктору.".to_string(),
            ErrorCode::InstructorBookingNotOwned
        ));
    }

    // Предлагаем перенос на первое альтернативное время
    if let Some(first_alt) = body.alternatives.first() {
        booking_service.instructor_reschedule(
            *booking_id,
            instructor_id,
            first_alt.date.clone(),
            first_alt.time.clone(),
        ).await?;
    }

    Ok(responses::success_message("Альтернативное время предложено"))
}

pub async fn reschedule_booking(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<InstructorRescheduleRequestBody>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    booking_service.instructor_reschedule(
        *booking_id,
        instructor_id,
        body.date.clone(),
        body.time.clone(),
    ).await?;

    Ok(responses::success_message("Перенос предложен курсанту"))
}

pub async fn complete_booking(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<CompleteBookingRequestBody>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    let booking = booking_service.get_booking_by_id(*booking_id).await?;

    if booking.instructor_id != instructor_id {
        use crate::utils::security_logging::log_unauthorized_access_attempt;
        log_unauthorized_access_attempt(
            instructor_id,
            "booking",
            *booking_id,
            booking.instructor_id,
            "complete_booking"
        );
        warn!("Попытка завершить чужое занятие: booking_id={}, instructor_id={}, owner_id={}", 
            booking_id, instructor_id, booking.instructor_id);
        return Err(AppError::forbidden(
            "Вы можете завершать только свои занятия. Это занятие принадлежит другому инструктору.".to_string(),
            ErrorCode::InstructorBookingNotOwned
        ));
    }

    // Валидация длины комментария
    if let Some(ref comment) = body.comment {
        if comment.len() > 1000 {
            use crate::utils::security_logging::log_validation_anomaly;
            log_validation_anomaly("comment", &format!("{} символов", comment.len()), "Превышена максимальная длина", Some(instructor_id), None);
            return Err(AppError::validation(
                "Комментарий слишком длинный (максимум 1000 символов). Сократите комментарий до 1000 символов.".to_string(),
                ErrorCode::InstructorCommentTooLong
            ));
        }
    }

    let updated_booking = booking_service
        .complete_booking_by_instructor(*booking_id, instructor_id, body.comment.clone())
        .await?;
    info!("✅ Занятие завершено: booking_id={}, instructor_id={}", booking_id, instructor_id);

    // Создаем уведомление для студента
    let notification_service = crate::services::notification::in_memory::InMemoryNotificationService::new(pool.get_ref().clone());
    notification_service.create_notification(
        updated_booking.student_id,
        "Занятие завершено".to_string(),
        "Инструктор отметил занятие как проведенное".to_string(),
        "booking_completed",
        Some(*booking_id),
    ).await?;

    Ok(responses::success_message("Занятие отмечено как проведенное"))
}

pub async fn mark_no_show(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<NoShowBookingRequestBody>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    debug!("Отметка неявки: booking_id={}, instructor_id={}", booking_id, instructor_id);
    
    let booking_service = BookingService::new(pool.get_ref().clone());
    let booking = booking_service.get_booking_by_id(*booking_id).await?;

    if booking.instructor_id != instructor_id {
        use crate::utils::security_logging::log_unauthorized_access_attempt;
        log_unauthorized_access_attempt(
            instructor_id,
            "booking",
            *booking_id,
            booking.instructor_id,
            "mark_no_show"
        );
        return Err(AppError::forbidden(
            "Вы можете отмечать только свои занятия. Это занятие принадлежит другому инструктору.".to_string(),
            ErrorCode::InstructorBookingNotOwned
        ));
    }

    // Валидация длины комментария
    if let Some(ref comment) = body.comment {
        if comment.len() > 1000 {
            use crate::utils::security_logging::log_validation_anomaly;
            log_validation_anomaly("comment", &format!("{} символов", comment.len()), "Превышена максимальная длина", Some(instructor_id), None);
            return Err(AppError::validation(
                "Комментарий слишком длинный (максимум 1000 символов). Сократите комментарий до 1000 символов.".to_string(),
                ErrorCode::InstructorCommentTooLong
            ));
        }
    }

    let (updated_booking, lesson_returned) = booking_service
        .mark_no_show_by_instructor(*booking_id, instructor_id, body.comment.clone())
        .await?;
    info!("✅ Неявка отмечена: booking_id={}, instructor_id={}, lesson_returned={}", 
        booking_id, instructor_id, lesson_returned);

    // Создаем уведомления
    let notification_service = crate::services::notification::in_memory::InMemoryNotificationService::new(pool.get_ref().clone());
    
    // Уведомление для студента
    notification_service.create_notification(
        updated_booking.student_id,
        "Неявка отмечена".to_string(),
        format!("Инструктор отметил вашу неявку на занятие {}. Урок возвращен вам. {}", 
            updated_booking.start_time.format("%d.%m.%Y %H:%M"),
            body.comment.as_deref().unwrap_or("")),
        "no_show",
        Some(*booking_id),
    ).await?;

    // Уведомление для инструктора
    notification_service.create_notification(
        instructor_id,
        "Неявка отмечена".to_string(),
        format!("Вы отметили неявку студента на занятие {}", updated_booking.start_time.format("%d.%m.%Y %H:%M")),
        "no_show_marked",
        Some(*booking_id),
    ).await?;

    Ok(responses::success_message("Неявка отмечена"))
}

pub async fn cancel_booking(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    booking_id: web::Path<Uuid>,
    body: web::Json<CancelBookingRequestBody>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    booking_service.instructor_cancel_booking(*booking_id, instructor_id, body.reason.clone()).await?;

    Ok(responses::success_message("Занятие отменено"))
}

pub async fn get_availability(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    let rules = availability_service.get_rules(instructor_id).await?;
    let exceptions = availability_service.get_exceptions(instructor_id).await?;

    Ok(responses::success(serde_json::json!({
        "rules": rules,
        "exceptions": exceptions
    })))
}

pub async fn create_availability_rule(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<CreateAvailabilityRuleRequest>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    let rule = availability_service.create_rule(instructor_id, body.into_inner()).await?;

    Ok(responses::success(rule))
}

pub async fn create_availability_exception(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<CreateAvailabilityExceptionRequest>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    let exception = availability_service.create_exception(instructor_id, body.into_inner()).await?;

    Ok(responses::success(exception))
}

pub async fn update_availability_rule(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    rule_id: web::Path<Uuid>,
    body: web::Json<crate::models::availability::UpdateAvailabilityRuleRequest>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    availability_service.update_rule(*rule_id, instructor_id, body.into_inner()).await?;

    Ok(responses::success_message("Правило обновлено"))
}

pub async fn delete_availability_rule(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    rule_id: web::Path<Uuid>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    availability_service.delete_rule(*rule_id, instructor_id).await?;

    Ok(responses::success_message("Правило удалено"))
}

pub async fn update_availability_exception(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    exception_id: web::Path<Uuid>,
    body: web::Json<crate::models::availability::UpdateAvailabilityExceptionRequest>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    availability_service.update_exception(*exception_id, instructor_id, body.into_inner()).await?;

    Ok(responses::success_message("Исключение обновлено"))
}

pub async fn delete_availability_exception(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    exception_id: web::Path<Uuid>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    availability_service.delete_exception(*exception_id, instructor_id).await?;

    Ok(responses::success_message("Исключение удалено"))
}

pub async fn block_time(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<crate::models::availability::CreateAvailabilityExceptionRequest>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    let exception = availability_service.create_exception(instructor_id, body.into_inner()).await?;

    Ok(responses::success(exception))
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/overview")
            .route(web::get().to(get_overview))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schedule")
            .route(web::get().to(get_schedule))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/requests")
            .route(web::get().to(get_requests))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/requests/{id}/approve")
            .route(web::post().to(approve_request))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/requests/{id}/reject")
            .route(web::post().to(reject_request))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/requests/{id}/propose-alternatives")
            .route(web::post().to(propose_alternatives))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings/{id}/move")
            .route(web::post().to(reschedule_booking))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings/{id}/complete")
            .route(web::post().to(complete_booking))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings/{id}/no-show")
            .route(web::post().to(mark_no_show))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/bookings/{id}/cancel")
            .route(web::post().to(cancel_booking))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/availability")
            .route(web::get().to(get_availability))
            .route(web::post().to(create_availability_rule))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/availability/exceptions")
            .route(web::post().to(create_availability_exception))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/availability/rules/{id}")
            .route(web::put().to(update_availability_rule))
            .route(web::delete().to(delete_availability_rule))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/availability/exceptions/{id}")
            .route(web::put().to(update_availability_exception))
            .route(web::delete().to(delete_availability_exception))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/availability/block")
            .route(web::post().to(block_time))
            .wrap(AuthMiddleware::require_auth())
    );
}

#[derive(serde::Deserialize)]
pub struct BlockTimeRequest {
    pub date_from: String,
    pub date_to: String,
    pub reason: Option<String>,
}

#[derive(serde::Deserialize)]
pub struct ScheduleQuery {
    pub view: Option<String>,
    pub from: Option<String>,
    pub to: Option<String>,
    pub location_id: Option<uuid::Uuid>,
    pub gearbox: Option<String>,
    pub status: Option<String>,
}

#[derive(serde::Deserialize)]
pub struct RequestsQuery {
    pub status: Option<String>,
    pub date_from: Option<String>,
    pub date_to: Option<String>,
    pub type_: Option<String>,
    pub location_id: Option<uuid::Uuid>,
}

#[derive(serde::Deserialize)]
pub struct RejectRequestBody {
    pub reason: Option<String>,
    pub comment: Option<String>,
}

#[derive(serde::Deserialize)]
pub struct ProposeAlternativesBody {
    pub alternatives: Vec<AlternativeTime>,
}

#[derive(serde::Deserialize)]
pub struct AlternativeTime {
    pub date: String,
    pub time: String,
}

