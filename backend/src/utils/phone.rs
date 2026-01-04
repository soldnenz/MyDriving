
/// Стандартизирует номер телефона
/// Убирает +, оставляет только цифры, начинающиеся с 7 или 8
/// Формат: 7XXXXXXXXXX (11 цифр)
pub fn normalize_phone(phone: &str) -> Result<String, String> {
    // Убираем все нецифровые символы
    let digits: String = phone.chars().filter(|c| c.is_ascii_digit()).collect();
    
    if digits.is_empty() {
        return Err("Номер телефона не может быть пустым".to_string());
    }
    
    // Проверяем формат
    let normalized = if digits.starts_with('7') && digits.len() == 11 {
        digits
    } else if digits.starts_with('8') && digits.len() == 11 {
        // Заменяем 8 на 7
        format!("7{}", &digits[1..])
    } else if digits.len() == 10 {
        // Если 10 цифр, добавляем 7
        format!("7{}", digits)
    } else {
        return Err(format!("Неверный формат номера телефона: {}", phone));
    };
    
    // Проверяем валидность казахстанского номера
    let (is_valid, operator_code, valid_codes) = check_kz_phone(&normalized);
    if !is_valid {
        let codes_str = valid_codes.join(", ");
        return Err(format!(
            "Неверный код оператора казахстанского номера телефона. Код оператора '{}' не поддерживается. Поддерживаемые коды операторов: {}. Введите номер в формате +7 (XXX) XXX-XX-XX, где XXX - один из поддерживаемых кодов.",
            operator_code, codes_str
        ));
    }
    
    Ok(normalized)
}

/// Проверяет валидность казахстанского номера
/// Возвращает (валидность, код оператора, список поддерживаемых кодов)
fn check_kz_phone(phone: &str) -> (bool, String, Vec<&str>) {
    if phone.len() != 11 || !phone.starts_with('7') {
        return (false, String::new(), vec![]);
    }
    
    // Казахстанские коды операторов (убраны дубликаты)
    let operator_codes = vec![
        "700", "701", "702", "705", "706", "707", "708", 
        "747", "775", "776", "777", "778"
    ];
    
    let code = &phone[1..4];
    let is_valid = operator_codes.contains(&code);
    
    (is_valid, code.to_string(), operator_codes)
}

/// Проверяет валидность казахстанского номера (старая функция для обратной совместимости)
fn is_valid_kz_phone(phone: &str) -> bool {
    check_kz_phone(phone).0
}

/// Форматирует номер телефона для отображения
/// Формат: +7 (XXX) XXX-XX-XX
pub fn format_phone(phone: &str) -> String {
    if phone.len() == 11 && phone.starts_with('7') {
        format!(
            "+7 ({}) {}-{}-{}",
            &phone[1..4],
            &phone[4..7],
            &phone[7..9],
            &phone[9..11]
        )
    } else {
        phone.to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_normalize_phone() {
        assert_eq!(normalize_phone("+77011234567").unwrap(), "77011234567");
        assert_eq!(normalize_phone("87011234567").unwrap(), "77011234567");
        assert_eq!(normalize_phone("7011234567").unwrap(), "77011234567");
        assert_eq!(normalize_phone("7 701 123 45 67").unwrap(), "77011234567");
    }
}

