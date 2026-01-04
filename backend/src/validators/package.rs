use crate::utils::errors::{AppError, ErrorCode};

/// Валидирует название пакета
pub fn validate_package_name(name: &str) -> Result<(), AppError> {
    if name.is_empty() {
        return Err(AppError::validation(
            "Название пакета не может быть пустым. Введите название пакета уроков.".to_string(),
            ErrorCode::PackageNameEmpty
        ));
    }
    
    if name.len() > 200 {
        return Err(AppError::validation(
            "Название пакета слишком длинное (максимум 200 символов). Сократите название до 200 символов.".to_string(),
            ErrorCode::PackageNameTooLong
        ));
    }
    
    Ok(())
}

/// Валидирует количество уроков в пакете
pub fn validate_lessons_count(count: i32) -> Result<(), AppError> {
    if count <= 0 {
        return Err(AppError::validation(
            "Количество уроков должно быть больше 0. Введите положительное число уроков в пакете.".to_string(),
            ErrorCode::PackageLessonsCountInvalid
        ));
    }
    
    Ok(())
}

/// Валидирует срок действия пакета (в днях)
pub fn validate_valid_days(days: i32) -> Result<(), AppError> {
    if days <= 0 {
        return Err(AppError::validation(
            "Срок действия должен быть больше 0 дней. Введите количество дней действия пакета (от 1 до 365).".to_string(),
            ErrorCode::PackageValidDaysInvalid
        ));
    }
    
    if days > 365 {
        return Err(AppError::validation(
            "Срок действия не может превышать 365 дней. Введите срок действия от 1 до 365 дней.".to_string(),
            ErrorCode::PackageValidDaysTooLong
        ));
    }
    
    Ok(())
}

/// Валидирует цену пакета
pub fn validate_price(price: &rust_decimal::Decimal) -> Result<(), AppError> {
    if price.is_sign_negative() {
        return Err(AppError::validation(
            "Цена не может быть отрицательной. Введите положительное значение цены пакета.".to_string(),
            ErrorCode::PackagePriceNegative
        ));
    }
    
    Ok(())
}

