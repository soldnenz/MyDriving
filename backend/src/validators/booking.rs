use crate::utils::date_time;
use crate::utils::errors::{AppError, ErrorCode};
use chrono::{NaiveDate, NaiveTime};

/// Валидирует дату бронирования
pub fn validate_booking_date(date_str: &str) -> Result<NaiveDate, AppError> {
    let date = date_time::parse_date(date_str)
        .map_err(|_| AppError::validation(
            "Неверный формат даты. Используйте формат YYYY-MM-DD (например, 2024-12-25).".to_string(),
            ErrorCode::BookingDateInvalid
        ))?;
    
    if !date_time::is_future_date(date) {
        return Err(AppError::validation(
            "Дата бронирования не может быть в прошлом. Выберите дату сегодня или в будущем.".to_string(),
            ErrorCode::BookingDatePast
        ));
    }
    
    Ok(date)
}

/// Валидирует время бронирования
pub fn validate_booking_time(time_str: &str) -> Result<NaiveTime, AppError> {
    date_time::parse_time(time_str)
        .map_err(|_| AppError::validation(
            "Неверный формат времени. Используйте формат HH:MM (например, 14:30).".to_string(),
            ErrorCode::BookingTimeInvalid
        ))
}

