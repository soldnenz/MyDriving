/// Валидирует ИИН (12 цифр)
pub fn validate_iin(iin: &str) -> Result<String, String> {
    // Убираем все нецифровые символы
    let digits: String = iin.chars().filter(|c| c.is_ascii_digit()).collect();
    
    if digits.len() != 12 {
        return Err("ИИН должен содержать 12 цифр".to_string());
    }
    
    // Проверяем, что все символы - цифры
    if !digits.chars().all(|c| c.is_ascii_digit()) {
        return Err("ИИН должен содержать только цифры".to_string());
    }
    
    Ok(digits)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_validate_iin() {
        assert!(validate_iin("123456789012").is_ok());
        assert!(validate_iin("12345678901").is_err()); // 11 цифр
        assert!(validate_iin("1234567890123").is_err()); // 13 цифр
        assert!(validate_iin("12345678901a").is_err()); // содержит букву
    }
}

