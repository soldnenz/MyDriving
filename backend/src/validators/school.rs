use crate::utils::phone;
use crate::utils::errors::{AppError, ErrorCode};

/// Валидирует название автошколы
pub fn validate_school_name(name: &str) -> Result<(), AppError> {
    if name.is_empty() {
        return Err(AppError::validation(
            "Название автошколы не может быть пустым. Введите название автошколы.".to_string(),
            ErrorCode::SchoolNameEmpty
        ));
    }
    
    if name.len() > 200 {
        return Err(AppError::validation(
            "Название автошколы слишком длинное (максимум 200 символов). Сократите название до 200 символов.".to_string(),
            ErrorCode::SchoolNameTooLong
        ));
    }
    
    Ok(())
}

/// Валидирует БИН
pub fn validate_bin(bin: &str) -> Result<(), AppError> {
    if bin.is_empty() {
        return Err(AppError::validation(
            "БИН не может быть пустым. Введите БИН (Бизнес-идентификационный номер) автошколы.".to_string(),
            ErrorCode::SchoolBinEmpty
        ));
    }
    
    if bin.len() != 12 {
        return Err(AppError::validation(
            "БИН должен содержать ровно 12 символов. Проверьте правильность введенного БИН.".to_string(),
            ErrorCode::SchoolBinInvalidLength
        ));
    }
    
    if !bin.chars().all(|c| c.is_ascii_alphanumeric()) {
        return Err(AppError::validation(
            "БИН должен содержать только буквы и цифры. Удалите специальные символы и пробелы.".to_string(),
            ErrorCode::SchoolBinInvalidFormat
        ));
    }
    
    Ok(())
}

/// Валидирует телефон автошколы
pub fn validate_school_phone(phone: &str) -> Result<String, AppError> {
    phone::normalize_phone(phone)
        .map_err(|e| {
            if e.contains("пустым") {
                AppError::validation(e, ErrorCode::AuthPhoneEmpty)
            } else if e.contains("формат") {
                AppError::validation(e, ErrorCode::AuthPhoneFormatInvalid)
            } else {
                AppError::validation(e, ErrorCode::SchoolPhoneInvalid)
            }
        })
}

