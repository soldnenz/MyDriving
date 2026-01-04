/// Утилиты для валидации UUID
use uuid::Uuid;
use crate::utils::errors::{AppError, ErrorCode};

/// Валидирует UUID из строки
/// Actix-web автоматически валидирует UUID в path параметрах,
/// но эта функция может быть полезна для явной валидации
pub fn validate_uuid(uuid_str: &str) -> Result<Uuid, AppError> {
    Uuid::parse_str(uuid_str)
        .map_err(|e| AppError::validation(format!("Неверный формат UUID: {}. Ожидается корректный UUID в формате xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx.", e), ErrorCode::UuidInvalidFormat))
}

/// Валидирует UUID из Option
pub fn validate_uuid_option(uuid_str: Option<&str>) -> Result<Option<Uuid>, AppError> {
    match uuid_str {
        Some(s) => Ok(Some(validate_uuid(s)?)),
        None => Ok(None),
    }
}

