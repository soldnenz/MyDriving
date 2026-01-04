use regex::Regex;
use crate::utils::{phone, iin, errors::{AppError, ErrorCode}};

/// Валидирует имя/фамилию (только казахский, английский, русский алфавиты)
pub fn validate_name(name: &str, field_name: &str) -> Result<(), AppError> {
    if name.is_empty() {
        return Err(AppError::validation(
            format!("{} не может быть пустым. Пожалуйста, введите ваше имя.", field_name),
            ErrorCode::AuthNameEmpty
        ));
    }
    
    if name.len() > 100 {
        return Err(AppError::validation(
            format!("{} слишком длинное (максимум 100 символов). Сократите имя до 100 символов.", field_name),
            ErrorCode::AuthNameTooLong
        ));
    }
    
    // Паттерн: казахский, английский, русский алфавиты, пробелы, дефисы
    let pattern = Regex::new(r"^[А-Яа-яA-Za-zӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]+$")
        .map_err(|_| AppError::internal("Внутренняя ошибка при валидации данных. Пожалуйста, обратитесь в поддержку.".to_string(), ErrorCode::InternalRegexCompilationError))?;
    
    if !pattern.is_match(name) {
        return Err(AppError::validation(
            format!("{} может содержать только буквы казахского, английского и русского алфавитов. Удалите цифры и специальные символы (кроме пробелов и дефисов).", field_name),
            ErrorCode::AuthNameInvalidCharacters
        ));
    }
    
    Ok(())
}

/// Валидирует email
pub fn validate_email(email: &str) -> Result<(), AppError> {
    if email.is_empty() {
        return Err(AppError::validation(
            "Email не может быть пустым. Введите адрес электронной почты.".to_string(),
            ErrorCode::AuthEmailEmpty
        ));
    }
    
    let pattern = Regex::new(r"^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$")
        .map_err(|_| AppError::internal("Внутренняя ошибка при валидации данных. Пожалуйста, обратитесь в поддержку.".to_string(), ErrorCode::InternalRegexCompilationError))?;
    
    if !pattern.is_match(email) {
        return Err(AppError::validation(
            "Неверный формат email. Используйте формат example@domain.com.".to_string(),
            ErrorCode::AuthEmailInvalid
        ));
    }
    
    Ok(())
}

/// Валидирует телефон и возвращает AppError с детальными кодами
pub fn validate_phone(phone: &str) -> Result<String, AppError> {
    if phone.is_empty() {
        return Err(AppError::validation(
            "Номер телефона не может быть пустым. Введите номер телефона в формате +7XXXXXXXXXX или 8XXXXXXXXXX.".to_string(),
            ErrorCode::AuthPhoneEmpty
        ));
    }
    
    if phone.len() > 20 {
        return Err(AppError::validation(
            "Номер телефона слишком длинный (максимум 20 символов). Проверьте правильность введенного номера.".to_string(),
            ErrorCode::AuthPhoneTooLong
        ));
    }
    
    phone::normalize_phone(phone)
        .map_err(|e| {
            // Определяем тип ошибки по сообщению
            if e.contains("пустым") {
                AppError::validation(e, ErrorCode::AuthPhoneEmpty)
            } else if e.contains("код оператора") {
                // Ошибка кода оператора
                AppError::validation(e, ErrorCode::AuthPhoneOperatorInvalid)
            } else if e.contains("формат") {
                // Ошибка формата номера (неправильная длина и т.д.)
                AppError::validation(e, ErrorCode::AuthPhoneFormatInvalid)
            } else {
                // Общая ошибка валидации телефона
                AppError::validation(e, ErrorCode::AuthPhoneInvalid)
            }
        })
}

/// Валидирует ИИН и возвращает AppError с детальными кодами
pub fn validate_iin(iin: &str) -> Result<String, AppError> {
    if iin.is_empty() {
        return Err(AppError::validation("ИИН не может быть пустым".to_string(), ErrorCode::IinEmpty));
    }
    
    iin::validate_iin(iin)
        .map_err(|e| {
            if e.contains("12 цифр") {
                AppError::validation(e, ErrorCode::IinInvalidLength)
            } else if e.contains("только цифры") {
                AppError::validation(e, ErrorCode::IinInvalidFormat)
            } else {
                AppError::validation(e, ErrorCode::IinInvalidFormat)
            }
        })
}

/// Валидирует данные пользователя при регистрации студента
pub fn validate_user_data(req: &crate::models::user::RegisterStudentRequest) -> Result<(), crate::utils::errors::AppError> {
    // Валидация имени
    validate_name(&req.first_name, "Имя")?;
    validate_name(&req.last_name, "Фамилия")?;
    if let Some(ref middle) = req.middle_name {
        validate_name(middle, "Отчество")?;
    }
    
    // Валидация телефона
    validate_phone(&req.phone)?;
    
    // Валидация email (если указан)
    if let Some(ref email) = req.email {
        validate_email(email)?;
    }
    
    // Валидация пароля (если указан)
    if let Some(ref password) = req.password {
        validate_password(password)?;
    }
    
    Ok(())
}

/// Валидирует пароль и возвращает AppError с детальными кодами
/// Правила: минимум 6 символов, максимум 64 символа, только латинские буквы, цифры и символы _ !
pub fn validate_password(password: &str) -> Result<(), AppError> {
    if password.is_empty() {
        return Err(AppError::validation(
            "Пароль обязателен. Введите пароль длиной от 6 до 64 символов.".to_string(),
            ErrorCode::AuthPasswordRequired
        ));
    }
    
    if password.len() < 6 {
        return Err(AppError::validation(
            "Пароль должен содержать минимум 6 символов. Введите более длинный пароль.".to_string(),
            ErrorCode::AuthPasswordTooShort
        ));
    }
    
    if password.len() > 64 {
        return Err(AppError::validation(
            "Пароль слишком длинный (максимум 64 символа). Сократите пароль до 64 символов.".to_string(),
            ErrorCode::AuthPasswordTooLong
        ));
    }
    
    // Проверка паттерна: только латинские буквы, цифры и символы _ !
    let pattern = Regex::new(r"^[a-zA-Z0-9_!]+$")
        .map_err(|_| AppError::internal("Внутренняя ошибка при валидации данных. Пожалуйста, обратитесь в поддержку.".to_string(), ErrorCode::InternalRegexCompilationError))?;
    
    if !pattern.is_match(password) {
        return Err(AppError::validation(
            "Пароль может содержать только латинские буквы, цифры и символы _ !. Удалите недопустимые символы.".to_string(),
            ErrorCode::AuthPasswordWeak
        ));
    }
    
    Ok(())
}

/// Валидирует марку автомобиля
pub fn validate_vehicle_make(make: &str) -> Result<(), AppError> {
    if make.is_empty() {
        return Err(AppError::validation("Марка автомобиля не может быть пустой".to_string(), ErrorCode::VehicleMakeEmpty));
    }
    
    if make.len() > 100 {
        return Err(AppError::validation("Марка автомобиля слишком длинная (максимум 100 символов)".to_string(), ErrorCode::VehicleMakeTooLong));
    }
    
    Ok(())
}

/// Валидирует модель автомобиля
pub fn validate_vehicle_model(model: &str) -> Result<(), AppError> {
    if model.is_empty() {
        return Err(AppError::validation("Модель автомобиля не может быть пустой".to_string(), ErrorCode::VehicleModelEmpty));
    }
    
    if model.len() > 100 {
        return Err(AppError::validation("Модель автомобиля слишком длинная (максимум 100 символов)".to_string(), ErrorCode::VehicleModelTooLong));
    }
    
    Ok(())
}

/// Валидирует номер автомобиля
pub fn validate_vehicle_plate(plate: &str) -> Result<(), AppError> {
    if plate.is_empty() {
        return Err(AppError::validation("Номер автомобиля не может быть пустым".to_string(), ErrorCode::VehiclePlateEmpty));
    }
    
    if plate.len() > 20 {
        return Err(AppError::validation("Номер автомобиля слишком длинный (максимум 20 символов)".to_string(), ErrorCode::VehiclePlateTooLong));
    }
    
    Ok(())
}

