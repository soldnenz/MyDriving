use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use sqlx::PgPool;
use uuid::Uuid;
use chrono::{DateTime, Utc};

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::services::booking::BookingService;
use crate::models::booking::{CompleteBookingRequestBody, NoShowBookingRequestBody};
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

fn check_instructor_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = req.extensions()
        .get::<crate::models::user::UserRole>()
        .copied()
        .ok_or_else(|| AppError::unauthorized(
            "Роль пользователя не найдена. Пожалуйста, войдите в систему снова.".to_string(),
            ErrorCode::CommonUnauthorized
        ))?;
    
    if role != crate::models::user::UserRole::Instructor {
        return Err(AppError::forbidden(
            "Только инструкторы могут выполнять это действие. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::RoleInstructorRequired
        ));
    }
    Ok(())
}

pub async fn get_sessions(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    query: web::Query<SessionsQuery>,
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

    let mut bookings = booking_service.get_instructor_bookings(instructor_id, from, to).await?;

    // Фильтруем по статусу
    if let Some(ref status) = query.status {
        bookings = bookings.into_iter()
            .filter(|b| {
                match status.as_str() {
                    "upcoming" => matches!(b.status, crate::models::booking::BookingStatus::Confirmed | crate::models::booking::BookingStatus::Pending),
                    "done" => matches!(b.status, crate::models::booking::BookingStatus::Completed),
                    "no_show" => matches!(b.status, crate::models::booking::BookingStatus::NoShow),
                    "late_cancel" => matches!(b.status, crate::models::booking::BookingStatus::LateCancel),
                    _ => true,
                }
            })
            .collect();
    }

    Ok(responses::success(bookings))
}

pub async fn update_session_status(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    session_id: web::Path<Uuid>,
    body: web::Json<UpdateSessionStatusRequest>,
) -> Result<HttpResponse, AppError> {
    check_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    let booking_service = BookingService::new(pool.get_ref().clone());

    let booking = booking_service.get_booking_by_id(*session_id).await?;

    if booking.instructor_id != instructor_id {
        return Err(AppError::forbidden("Вы можете обновлять только свои занятия".to_string(), ErrorCode::InstructorBookingNotOwned));
    }

    match body.status.as_str() {
        "done" => {
            let complete_req = CompleteBookingRequestBody {
                comment: body.comment.clone(),
            };
            // Используем существующий handler
            crate::handlers::instructor::complete_booking(pool, req, web::Path::from(*session_id), web::Json(complete_req)).await
        }
        "no_show" => {
            let no_show_req = NoShowBookingRequestBody {
                comment: body.comment.clone(),
            };
            crate::handlers::instructor::mark_no_show(pool, req, web::Path::from(*session_id), web::Json(no_show_req)).await
        }
        _ => Err(AppError::validation(
            format!("Неверный статус: '{}'. Используйте 'done' (завершено) или 'no_show' (неявка).", body.status),
            ErrorCode::BookingDateInvalid
        )),
    }
}

#[derive(serde::Deserialize)]
pub struct SessionsQuery {
    pub status: Option<String>,
    pub from: Option<String>,
    pub to: Option<String>,
}

#[derive(serde::Deserialize)]
pub struct UpdateSessionStatusRequest {
    pub status: String,
    pub comment: Option<String>,
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/sessions")
            .route(web::get().to(get_sessions))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/sessions/{id}/status")
            .route(web::post().to(update_session_status))
            .wrap(AuthMiddleware::require_auth())
    );
}

