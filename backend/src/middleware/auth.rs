use actix_web::{dev::ServiceRequest, Error, HttpMessage};
use actix_web_httpauth::extractors::bearer::BearerAuth;
use actix_web_httpauth::middleware::HttpAuthentication;

use crate::services::auth::AuthService;
use crate::config::Config;
use sqlx::PgPool;

pub struct AuthMiddleware;

impl AuthMiddleware {
    pub async fn validator(
        req: ServiceRequest,
        credentials: BearerAuth,
    ) -> Result<ServiceRequest, (Error, ServiceRequest)> {
        let pool = match req.app_data::<actix_web::web::Data<PgPool>>() {
            Some(pool) => pool,
            None => {
                let err = actix_web::error::ErrorInternalServerError("Database pool not configured");
                return Err((err, req));
            }
        };
        
        let config = match req.app_data::<actix_web::web::Data<Config>>() {
            Some(config) => config,
            None => {
                let err = actix_web::error::ErrorInternalServerError("Config not configured");
                return Err((err, req));
            }
        };

        let auth_service = AuthService::new(pool.get_ref().clone(), config.get_ref().clone());
        let token = credentials.token();
        
        match auth_service.validate_token(token).await {
            Ok(claims) => {
                // Проверяем, что пользователь активен
                let is_active: Option<bool> = sqlx::query_scalar(
                    "SELECT is_active FROM users WHERE id = $1"
                )
                .bind(claims.user_id)
                .fetch_optional(pool.get_ref())
                .await
                .ok()
                .flatten();

                if is_active != Some(true) {
                    use crate::utils::security_logging::log_inactive_user_access_attempt;
                    log_inactive_user_access_attempt(claims.user_id, None);
                    let err = actix_web::error::ErrorUnauthorized("Пользователь неактивен");
                    return Err((err, req));
                }

                // Проверяем сессию устройства, если device_id предоставлен в заголовке
                if let Some(device_id_header) = req.headers().get("X-Device-ID") {
                    if let Ok(device_id) = device_id_header.to_str() {
                        if !device_id.is_empty() {
                            match auth_service.validate_device_session(claims.user_id, device_id).await {
                                Ok(true) => {
                                    // Обновляем активность устройства
                                    if let Err(e) = auth_service.update_device_activity(claims.user_id, device_id).await {
                                        tracing::warn!("Ошибка обновления активности устройства: user_id={}, device_id={}, error={:?}", claims.user_id, device_id, e);
                                    }
                                }
                                Ok(false) => {
                                    use crate::utils::security_logging::log_inactive_device_attempt;
                                    log_inactive_device_attempt(claims.user_id, device_id, None);
                                    // Не блокируем доступ, но логируем аномалию
                                }
                                Err(e) => {
                                    tracing::warn!("Ошибка проверки сессии устройства: user_id={}, device_id={}, error={:?}", claims.user_id, device_id, e);
                                    // Не блокируем доступ при ошибке проверки
                                }
                            }
                        }
                    }
                }

                req.extensions_mut().insert(claims.user_id);
                req.extensions_mut().insert(claims.role);
                Ok(req)
            }
            Err(_) => {
                use crate::utils::security_logging::log_invalid_token_attempt;
                let token_preview = if token.len() > 20 {
                    &token[..20]
                } else {
                    token
                };
                log_invalid_token_attempt(token_preview, None);
                let err = actix_web::error::ErrorUnauthorized("Неверный токен");
                Err((err, req))
            },
        }
    }

    pub fn require_auth() -> HttpAuthentication<BearerAuth, impl Fn(ServiceRequest, BearerAuth) -> std::pin::Pin<Box<dyn std::future::Future<Output = Result<ServiceRequest, (Error, ServiceRequest)>>>> + Clone> {
        HttpAuthentication::bearer(move |req, credentials| {
            let fut = Self::validator(req, credentials);
            Box::pin(fut) as std::pin::Pin<Box<dyn std::future::Future<Output = Result<ServiceRequest, (Error, ServiceRequest)>>>>
        })
    }
}
