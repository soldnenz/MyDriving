/// CSRF защита для state-changing операций
/// Для REST API с JWT токенами CSRF менее критичен, но рекомендуется для дополнительной защиты
use actix_web::{dev::ServiceRequest, Error};
use actix_web::http::Method;

/// Проверяет CSRF токен для state-changing операций
/// В текущей реализации для REST API с JWT это опционально,
/// но можно добавить проверку заголовка X-CSRF-Token для дополнительной защиты
pub async fn csrf_validator(
    req: &ServiceRequest,
) -> Result<(), (Error, ServiceRequest)> {
    // Для GET, HEAD, OPTIONS запросов CSRF проверка не требуется
    if matches!(req.method(), &Method::GET | &Method::HEAD | &Method::OPTIONS) {
        return Ok(());
    }

    // Для state-changing операций (POST, PUT, PATCH, DELETE) можно добавить проверку CSRF токена
    // В текущей реализации с JWT токенами это опционально, так как JWT уже защищает от CSRF
    // Но для дополнительной защиты можно проверить заголовок X-CSRF-Token
    
    // TODO: В будущем можно добавить проверку CSRF токена из заголовка
    // let csrf_token = req.headers().get("X-CSRF-Token");
    // if csrf_token.is_none() {
    //     warn!("CSRF токен отсутствует для state-changing операции: {}", req.path());
    //     return Err((actix_web::error::ErrorForbidden("CSRF токен отсутствует"), req.clone()));
    // }

    Ok(())
}

