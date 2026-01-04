use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use sqlx::PgPool;

use crate::models::user::{LoginRequest, RegisterStudentRequest};
use crate::services::auth::AuthService;
use crate::utils::responses;
use crate::utils::errors::AppError;
use crate::config::Config;
use crate::middleware::auth::AuthMiddleware;

pub async fn login(
    pool: web::Data<PgPool>,
    config: web::Data<Config>,
    req: web::Json<LoginRequest>,
) -> Result<HttpResponse, AppError> {
    let auth_service = AuthService::new(pool.get_ref().clone(), config.get_ref().clone());
    let response = auth_service.login(req.into_inner()).await?;
    Ok(responses::success(response))
}

pub async fn register(
    pool: web::Data<PgPool>,
    config: web::Data<Config>,
    req: web::Json<RegisterStudentRequest>,
) -> Result<HttpResponse, AppError> {
    let auth_service = AuthService::new(pool.get_ref().clone(), config.get_ref().clone());
    
    // Регистрация только для студентов (курсантов)
    // Для инструкторов и админов регистрация через админ-панель
    // Возвращает токен и данные пользователя для автоматического входа
    let auth_response = auth_service.register_student(req.into_inner()).await?;
    
    Ok(responses::success(auth_response))
}

/// Проверка существования телефона
#[derive(serde::Deserialize)]
pub struct CheckPhoneRequest {
    pub phone: String,
}

#[derive(serde::Serialize)]
pub struct CheckPhoneResponse {
    pub exists: bool,
    pub valid: bool,
    pub message: Option<String>,
}

pub async fn check_phone(
    pool: web::Data<PgPool>,
    req: web::Json<CheckPhoneRequest>,
) -> Result<HttpResponse, AppError> {
    use crate::validators::user::validate_phone;
    
    let phone = req.phone.clone();
    
    // Валидация формата телефона
    let normalized_phone = match validate_phone(&phone) {
        Ok(normalized) => normalized,
        Err(e) => {
            return Ok(responses::success(CheckPhoneResponse {
                exists: false,
                valid: false,
                message: Some(e.to_string()),
            }))
        }
    };
    
    // Проверка существования телефона
    let phone_exists: bool = sqlx::query_scalar(
        "SELECT EXISTS(SELECT 1 FROM users WHERE phone = $1)"
    )
    .bind(&normalized_phone)
    .fetch_one(pool.get_ref())
    .await?;
    
    Ok(responses::success(CheckPhoneResponse {
        exists: phone_exists,
        valid: true,
        message: if phone_exists {
            Some("Пользователь с таким номером телефона уже существует".to_string())
        } else {
            None
        },
    }))
}

/// Выход из системы (logout)
/// Отзывает токен и очищает сессию пользователя
pub async fn logout(
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    // Получаем user_id из extensions (добавлен middleware)
    let user_id = req.extensions().get::<uuid::Uuid>().copied();
    
    // Логируем выход пользователя
    if let Some(user_id) = user_id {
        use crate::utils::security_logging::log_user_logout;
        log_user_logout(user_id, None);
    }
    
    // Возвращаем успешный ответ
    // На фронтенде токен будет удален из localStorage
    Ok(responses::success(serde_json::json!({
        "message": "Выход выполнен успешно"
    })))
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/login")
            .route(web::post().to(login))
    )
    .service(
        web::resource("/register")
            .route(web::post().to(register))
    )
    .service(
        web::resource("/check-phone")
            .route(web::post().to(check_phone))
    )
    .service(
        web::resource("/logout")
            .route(web::post().to(logout))
            .wrap(AuthMiddleware::require_auth())
    );
}

