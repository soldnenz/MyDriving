use chrono::{DateTime, Local, NaiveDate, NaiveDateTime, NaiveTime, TimeZone, Utc};

/// Парсит дату в формате "YYYY-MM-DD"
/// Также проверяет, что дата находится в разумных пределах (не в далеком прошлом/будущем)
pub fn parse_date(date_str: &str) -> Result<NaiveDate, String> {
    let date = NaiveDate::parse_from_str(date_str, "%Y-%m-%d")
        .map_err(|e| format!("Неверный формат даты: {}", e))?;
    
    // Проверяем разумные пределы: не раньше 1900 года и не позже 2100 года
    let min_date = NaiveDate::from_ymd_opt(1900, 1, 1)
        .ok_or_else(|| "Неверная минимальная дата".to_string())?;
    let max_date = NaiveDate::from_ymd_opt(2100, 12, 31)
        .ok_or_else(|| "Неверная максимальная дата".to_string())?;
    
    if date < min_date || date > max_date {
        return Err(format!("Дата должна быть между {} и {}", min_date, max_date));
    }
    
    Ok(date)
}

/// Парсит время в формате "HH:MM"
pub fn parse_time(time_str: &str) -> Result<NaiveTime, String> {
    NaiveTime::parse_from_str(time_str, "%H:%M")
        .map_err(|e| format!("Неверный формат времени: {}", e))
}

/// Объединяет дату и время в DateTime<Utc>
pub fn combine_date_time(date: NaiveDate, time: NaiveTime) -> DateTime<Utc> {
    let naive_dt = NaiveDateTime::new(date, time);
    // Предполагаем, что время указано в часовом поясе Алматы/Астаны (UTC+6)
    // В будущем можно сделать настраиваемым
    Local.from_local_datetime(&naive_dt)
        .single()
        .unwrap_or_else(|| Local.from_utc_datetime(&naive_dt))
        .with_timezone(&Utc)
}

/// Форматирует DateTime в ISO строку
pub fn format_datetime(dt: DateTime<Utc>) -> String {
    dt.to_rfc3339()
}

/// Форматирует дату в строку "YYYY-MM-DD"
pub fn format_date(date: NaiveDate) -> String {
    date.format("%Y-%m-%d").to_string()
}

/// Форматирует время в строку "HH:MM"
pub fn format_time(time: NaiveTime) -> String {
    time.format("%H:%M").to_string()
}

/// Проверяет, что дата не в прошлом
pub fn is_future_date(date: NaiveDate) -> bool {
    date >= chrono::Utc::now().date_naive()
}

/// Проверяет, что время не в прошлом (для конкретной даты)
pub fn is_future_datetime(dt: DateTime<Utc>) -> bool {
    dt > chrono::Utc::now()
}

/// Добавляет минуты к DateTime
pub fn add_minutes(dt: DateTime<Utc>, minutes: i64) -> DateTime<Utc> {
    dt + chrono::Duration::minutes(minutes)
}

/// Вычисляет разницу в часах между двумя DateTime
pub fn hours_between(start: DateTime<Utc>, end: DateTime<Utc>) -> i64 {
    (end - start).num_hours()
}

