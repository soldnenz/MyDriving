/// Утилиты для маскировки чувствительных данных в логах

/// Маскирует номер телефона, оставляя только последние 4 цифры
pub fn mask_phone(phone: &str) -> String {
    if phone.len() > 4 {
        format!("***{}", &phone[phone.len().saturating_sub(4)..])
    } else {
        "***".to_string()
    }
}

/// Маскирует email, оставляя только первую букву и домен
pub fn mask_email(email: &str) -> String {
    if let Some(at_pos) = email.find('@') {
        if at_pos > 0 {
            format!("{}***@{}", &email[..1], &email[at_pos + 1..])
        } else {
            format!("***@{}", &email[at_pos + 1..])
        }
    } else {
        "***".to_string()
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_mask_phone() {
        assert_eq!(mask_phone("77011234567"), "***4567");
        assert_eq!(mask_phone("1234"), "***1234");
        assert_eq!(mask_phone("12"), "***");
    }

    #[test]
    fn test_mask_email() {
        assert_eq!(mask_email("user@example.com"), "u***@example.com");
        assert_eq!(mask_email("@example.com"), "***@example.com");
        assert_eq!(mask_email("invalid"), "***");
    }
}



