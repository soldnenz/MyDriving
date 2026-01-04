use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use sqlx::PgPool;
use uuid::Uuid;

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::models::rating::RatingRequest;
use crate::services::rating::RatingService;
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

fn check_student_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = req.extensions()
        .get::<crate::models::user::UserRole>()
        .copied()
        .ok_or_else(|| AppError::unauthorized(
            "Роль пользователя не найдена. Пожалуйста, войдите в систему снова.".to_string(),
            ErrorCode::CommonUnauthorized
        ))?;
    
    if role != crate::models::user::UserRole::Student {
        return Err(AppError::forbidden(
            "Только курсанты могут оставлять рейтинг. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::RoleStudentRequired
        ));
    }
    Ok(())
}

pub async fn save_rating(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<RatingRequest>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let student_id = get_user_id(&req)?;
    let rating_service = RatingService::new(pool.get_ref().clone());

    rating_service.save_rating(student_id, body.into_inner()).await?;

    Ok(responses::success_message("Рейтинг сохранен"))
}

pub async fn get_instructor_rating(
    pool: web::Data<PgPool>,
    instructor_id: web::Path<Uuid>,
) -> Result<HttpResponse, AppError> {
    let rating_service = RatingService::new(pool.get_ref().clone());

    let rating = rating_service.get_instructor_rating(*instructor_id).await?;

    Ok(responses::success(rating))
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("")
            .route(web::post().to(save_rating))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/instructors/{id}/rating")
            .route(web::get().to(get_instructor_rating))
    );
}

