/// Модуль для логирования событий безопасности и аномалий
use tracing::{warn, error, info, debug};
use uuid::Uuid;
use chrono::Utc;

/// Логирует неудачную попытку входа
pub fn log_failed_login(phone: &str, reason: &str, ip: Option<&str>) {
    warn!(
        event_type = "security",
        event = "failed_login",
        phone = phone,
        reason = reason,
        ip = ip,
        timestamp = %Utc::now(),
        "🔒 АНОМАЛИЯ: Неудачная попытка входа | Телефон: {} | Причина: {} | IP: {:?}",
        phone, reason, ip
    );
}

/// Логирует успешный вход
pub fn log_successful_login(user_id: Uuid, role: &str, ip: Option<&str>) {
    info!(
        event_type = "security",
        event = "successful_login",
        user_id = %user_id,
        role = role,
        ip = ip,
        timestamp = %Utc::now(),
        "✅ Успешный вход | User ID: {} | Роль: {} | IP: {:?}",
        user_id, role, ip
    );
}

/// Логирует попытку доступа к чужим ресурсам
pub fn log_unauthorized_access_attempt(
    user_id: Uuid,
    resource_type: &str,
    resource_id: Uuid,
    owner_id: Uuid,
    action: &str,
) {
    error!(
        event_type = "security",
        event = "unauthorized_access_attempt",
        user_id = %user_id,
        resource_type = resource_type,
        resource_id = %resource_id,
        owner_id = %owner_id,
        action = action,
        timestamp = %Utc::now(),
        "🚨 КРИТИЧЕСКАЯ АНОМАЛИЯ: Попытка доступа к чужим ресурсам | User ID: {} | Ресурс: {} (ID: {}) | Владелец: {} | Действие: {}",
        user_id, resource_type, resource_id, owner_id, action
    );
}

/// Логирует попытку доступа с невалидным токеном
pub fn log_invalid_token_attempt(token_preview: &str, ip: Option<&str>) {
    warn!(
        event_type = "security",
        event = "invalid_token_attempt",
        token_preview = token_preview,
        ip = ip,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Попытка доступа с невалидным токеном | Токен (первые 20 символов): {} | IP: {:?}",
        token_preview, ip
    );
}

/// Логирует попытку доступа неактивным пользователем
pub fn log_inactive_user_access_attempt(user_id: Uuid, ip: Option<&str>) {
    warn!(
        event_type = "security",
        event = "inactive_user_access_attempt",
        user_id = %user_id,
        ip = ip,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Попытка доступа неактивным пользователем | User ID: {} | IP: {:?}",
        user_id, ip
    );
}

/// Логирует race condition или конфликт в бронированиях
pub fn log_booking_race_condition(
    student_id: Uuid,
    instructor_id: Uuid,
    start_time: &str,
    package_id: Option<Uuid>,
) {
    error!(
        event_type = "anomaly",
        event = "booking_race_condition",
        student_id = %student_id,
        instructor_id = %instructor_id,
        start_time = start_time,
        package_id = ?package_id,
        timestamp = %Utc::now(),
        "🚨 КРИТИЧЕСКАЯ АНОМАЛИЯ: Обнаружена race condition в бронировании | Student ID: {} | Instructor ID: {} | Время: {} | Package ID: {:?}",
        student_id, instructor_id, start_time, package_id
    );
}

/// Логирует попытку валидационной ошибки (возможная атака)
pub fn log_validation_anomaly(
    field: &str,
    value: &str,
    error: &str,
    user_id: Option<Uuid>,
    ip: Option<&str>,
) {
    warn!(
        event_type = "anomaly",
        event = "validation_error",
        field = field,
        value = value,
        error = error,
        user_id = ?user_id,
        ip = ip,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Ошибка валидации (возможная атака) | Поле: {} | Значение: {} | Ошибка: {} | User ID: {:?} | IP: {:?}",
        field, value, error, user_id, ip
    );
}

/// Логирует подозрительную активность с ценами
pub fn log_pricing_anomaly(
    instructor_id: Uuid,
    field: &str,
    value: &str,
    reason: &str,
) {
    warn!(
        event_type = "anomaly",
        event = "pricing_anomaly",
        instructor_id = %instructor_id,
        field = field,
        value = value,
        reason = reason,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Подозрительное изменение цены | Instructor ID: {} | Поле: {} | Значение: {} | Причина: {}",
        instructor_id, field, value, reason
    );
}

/// Логирует попытку повторной оценки
pub fn log_duplicate_rating_attempt(booking_id: Uuid, student_id: Uuid) {
    warn!(
        event_type = "anomaly",
        event = "duplicate_rating_attempt",
        booking_id = %booking_id,
        student_id = %student_id,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Попытка повторной оценки | Booking ID: {} | Student ID: {}",
        booking_id, student_id
    );
}

/// Логирует попытку отмены бронирования с нарушением правил
pub fn log_cancellation_rule_violation(
    booking_id: Uuid,
    user_id: Uuid,
    user_type: &str,
    hours_before: i64,
    required_hours: i64,
) {
    warn!(
        event_type = "anomaly",
        event = "cancellation_rule_violation",
        booking_id = %booking_id,
        user_id = %user_id,
        user_type = user_type,
        hours_before = hours_before,
        required_hours = required_hours,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Попытка отмены с нарушением правил | Booking ID: {} | User ID: {} | Тип: {} | Часов до начала: {} | Требуется: {}",
        booking_id, user_id, user_type, hours_before, required_hours
    );
}

/// Логирует ошибку базы данных (возможная атака)
pub fn log_database_error_anomaly(
    error: &str,
    query_type: &str,
    user_id: Option<Uuid>,
    ip: Option<&str>,
) {
    error!(
        event_type = "security",
        event = "database_error_anomaly",
        error = error,
        query_type = query_type,
        user_id = ?user_id,
        ip = ip,
        timestamp = %Utc::now(),
        "🚨 КРИТИЧЕСКАЯ АНОМАЛИЯ: Ошибка БД (возможная атака) | Ошибка: {} | Тип запроса: {} | User ID: {:?} | IP: {:?}",
        error, query_type, user_id, ip
    );
}

/// Логирует попытку доступа с истекшим токеном
pub fn log_expired_token_attempt(user_id: Option<Uuid>, ip: Option<&str>) {
    warn!(
        event_type = "security",
        event = "expired_token_attempt",
        user_id = ?user_id,
        ip = ip,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Попытка доступа с истекшим токеном | User ID: {:?} | IP: {:?}",
        user_id, ip
    );
}

/// Логирует конфликт в транзакции
pub fn log_transaction_conflict(
    operation: &str,
    resource_id: Uuid,
    conflict_type: &str,
) {
    error!(
        event_type = "anomaly",
        event = "transaction_conflict",
        operation = operation,
        resource_id = %resource_id,
        conflict_type = conflict_type,
        timestamp = %Utc::now(),
        "🚨 КРИТИЧЕСКАЯ АНОМАЛИЯ: Конфликт в транзакции | Операция: {} | Resource ID: {} | Тип конфликта: {}",
        operation, resource_id, conflict_type
    );
}

/// Логирует превышение лимита размера запроса
pub fn log_request_size_limit_exceeded(
    size: usize,
    limit: usize,
    endpoint: &str,
    ip: Option<&str>,
) {
    warn!(
        event_type = "security",
        event = "request_size_limit_exceeded",
        size = size,
        limit = limit,
        endpoint = endpoint,
        ip = ip,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Превышен лимит размера запроса | Размер: {} байт | Лимит: {} байт | Endpoint: {} | IP: {:?}",
        size, limit, endpoint, ip
    );
}

/// Логирует выход пользователя из системы
pub fn log_user_logout(user_id: Uuid, ip: Option<&str>) {
    info!(
        event_type = "security",
        event = "user_logout",
        user_id = %user_id,
        ip = ip,
        timestamp = %Utc::now(),
        "✅ Выход пользователя | User ID: {} | IP: {:?}",
        user_id, ip
    );
}

/// Логирует удаление сессий устройств
pub fn log_device_session_removed(user_id: Uuid, count: i32, reason: Option<&str>) {
    warn!(
        event_type = "security",
        event = "device_sessions_removed",
        user_id = %user_id,
        count = count,
        reason = reason,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Удалены сессии устройств | User ID: {} | Количество: {} | Причина: {:?}",
        user_id, count, reason
    );
}

/// Логирует попытку доступа с неактивным устройством
pub fn log_inactive_device_attempt(user_id: Uuid, device_id: &str, ip: Option<&str>) {
    warn!(
        event_type = "security",
        event = "inactive_device_attempt",
        user_id = %user_id,
        device_id = device_id,
        ip = ip,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Попытка доступа с неактивным устройством | User ID: {} | Device ID: {} | IP: {:?}",
        user_id, device_id, ip
    );
}

/// Логирует создание новой сессии устройства
pub fn log_device_session_created(user_id: Uuid, device_id: &str, role: &str, ip: Option<&str>) {
    info!(
        event_type = "security",
        event = "device_session_created",
        user_id = %user_id,
        device_id = device_id,
        role = role,
        ip = ip,
        timestamp = %Utc::now(),
        "✅ Создана сессия устройства | User ID: {} | Device ID: {} | Роль: {} | IP: {:?}",
        user_id, device_id, role, ip
    );
}

/// Логирует обновление активности устройства
pub fn log_device_activity_updated(user_id: Uuid, device_id: &str) {
    debug!(
        event_type = "security",
        event = "device_activity_updated",
        user_id = %user_id,
        device_id = device_id,
        timestamp = %Utc::now(),
        "Обновлена активность устройства | User ID: {} | Device ID: {}",
        user_id, device_id
    );
}

/// Логирует аномалию превышения лимита устройств
pub fn log_device_limit_exceeded(user_id: Uuid, role: &str, current_count: i32, limit: i32) {
    warn!(
        event_type = "anomaly",
        event = "device_limit_exceeded",
        user_id = %user_id,
        role = role,
        current_count = current_count,
        limit = limit,
        timestamp = %Utc::now(),
        "⚠️ АНОМАЛИЯ: Превышен лимит устройств | User ID: {} | Роль: {} | Текущее количество: {} | Лимит: {}",
        user_id, role, current_count, limit
    );
}

/// Логирует важные операции пользователя
pub fn log_user_operation(user_id: Uuid, operation: &str, resource_type: Option<&str>, resource_id: Option<Uuid>, details: Option<&str>) {
    info!(
        event_type = "operation",
        event = "user_operation",
        user_id = %user_id,
        operation = operation,
        resource_type = resource_type,
        resource_id = ?resource_id,
        details = details,
        timestamp = %Utc::now(),
        "📝 Операция пользователя | User ID: {} | Операция: {} | Ресурс: {:?} (ID: {:?}) | Детали: {:?}",
        user_id, operation, resource_type, resource_id, details
    );
}

/// Логирует подозрительную активность пользователя
pub fn log_suspicious_activity(user_id: Option<Uuid>, activity_type: &str, description: &str, ip: Option<&str>) {
    warn!(
        event_type = "security",
        event = "suspicious_activity",
        user_id = ?user_id,
        activity_type = activity_type,
        description = description,
        ip = ip,
        timestamp = %Utc::now(),
        "🚨 ПОДОЗРИТЕЛЬНАЯ АКТИВНОСТЬ | User ID: {:?} | Тип: {} | Описание: {} | IP: {:?}",
        user_id, activity_type, description, ip
    );
}

/// Логирует изменения данных пользователя
pub fn log_user_data_change(user_id: Uuid, field: &str, old_value: Option<&str>, new_value: Option<&str>, changed_by: Option<Uuid>) {
    info!(
        event_type = "audit",
        event = "user_data_change",
        user_id = %user_id,
        field = field,
        old_value = old_value,
        new_value = new_value,
        changed_by = ?changed_by,
        timestamp = %Utc::now(),
        "📋 Изменение данных пользователя | User ID: {} | Поле: {} | Старое значение: {:?} | Новое значение: {:?} | Изменено пользователем: {:?}",
        user_id, field, old_value, new_value, changed_by
    );
}

/// Логирует частые неудачные попытки входа (возможная атака)
pub fn log_repeated_failed_logins(phone: &str, attempt_count: i32, time_window_minutes: i32, ip: Option<&str>) {
    error!(
        event_type = "security",
        event = "repeated_failed_logins",
        phone = phone,
        attempt_count = attempt_count,
        time_window_minutes = time_window_minutes,
        ip = ip,
        timestamp = %Utc::now(),
        "🚨 КРИТИЧЕСКАЯ АНОМАЛИЯ: Множественные неудачные попытки входа | Телефон: {} | Количество попыток: {} | Окно времени: {} мин | IP: {:?}",
        phone, attempt_count, time_window_minutes, ip
    );
}

/// Логирует успешные критические операции
pub fn log_critical_operation(operation: &str, user_id: Option<Uuid>, resource_type: &str, resource_id: Option<Uuid>, result: &str) {
    info!(
        event_type = "audit",
        event = "critical_operation",
        operation = operation,
        user_id = ?user_id,
        resource_type = resource_type,
        resource_id = ?resource_id,
        result = result,
        timestamp = %Utc::now(),
        "🔐 Критическая операция | Операция: {} | User ID: {:?} | Ресурс: {} (ID: {:?}) | Результат: {}",
        operation, user_id, resource_type, resource_id, result
    );
}


