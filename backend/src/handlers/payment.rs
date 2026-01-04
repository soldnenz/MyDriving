use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use serde::{Deserialize, Serialize};
use uuid::Uuid;
use sqlx::PgPool;

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::middleware::auth::AuthMiddleware;

#[derive(Debug, Serialize, Deserialize)]
pub struct PaymentRequest {
    pub booking_id: Option<uuid::Uuid>,
    pub package_id: Option<uuid::Uuid>,
    pub amount: rust_decimal::Decimal,
    pub payment_method: String,
}

#[derive(Debug, Serialize, Deserialize)]
pub struct PaymentResponse {
    pub payment_id: uuid::Uuid,
    pub status: String,
    pub message: String,
}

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
            "Только курсанты могут выполнять платежи. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::RoleStudentRequired
        ));
    }
    Ok(())
}

/// Заглушка для обработки платежей
pub async fn process_payment(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<PaymentRequest>,
) -> Result<HttpResponse, AppError> {
    check_student_role(&req)?;
    let user_id = get_user_id(&req)?;
    
    // Проверяем права доступа к ресурсам
    if let Some(booking_id) = body.booking_id {
        // Проверяем, что бронирование принадлежит студенту
        let booking: Option<(uuid::Uuid,)> = sqlx::query_as(
            "SELECT student_id FROM bookings WHERE id = $1"
        )
        .bind(booking_id)
        .fetch_optional(pool.get_ref())
        .await?;
        
        if let Some((booking_student_id,)) = booking {
            if booking_student_id != user_id {
                return Err(AppError::forbidden(
                    "Бронирование не принадлежит вам. Вы можете оплачивать только свои бронирования.".to_string(),
                    ErrorCode::PaymentBookingNotOwned
                ));
            }
        } else {
            return Err(AppError::not_found(
                "Бронирование не найдено. Проверьте правильность идентификатора бронирования.".to_string(),
                ErrorCode::PaymentBookingNotFound
            ));
        }
    }
    
    if let Some(package_id) = body.package_id {
        // Проверяем, что пакет существует и активен
        let package_exists: bool = sqlx::query_scalar(
            "SELECT EXISTS(SELECT 1 FROM packages WHERE id = $1 AND is_active = true)"
        )
        .bind(package_id)
        .fetch_one(pool.get_ref())
        .await?;
        
        if !package_exists {
            return Err(AppError::not_found(
                "Пакет не найден или неактивен. Выберите другой пакет или обратитесь в поддержку.".to_string(),
                ErrorCode::PaymentPackageInactive
            ));
        }
    }
    
    // TODO: В будущем здесь будет интеграция с платежной системой
    // Сейчас просто эмулируем успешную оплату
    
    let payment_id = uuid::Uuid::new_v4();
    
    // Симулируем задержку обработки платежа
    tokio::time::sleep(tokio::time::Duration::from_millis(500)).await;
    
    Ok(responses::success(PaymentResponse {
        payment_id,
        status: "success".to_string(),
        message: "Платеж успешно обработан".to_string(),
    }))
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/process")
            .route(web::post().to(process_payment))
            .wrap(AuthMiddleware::require_auth())
    );
}

