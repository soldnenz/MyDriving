use actix_web::middleware::Logger;
use std::fs;
use std::path::Path;
use tracing_subscriber::fmt::time::ChronoUtc;
use tracing_subscriber::{fmt, EnvFilter, Registry};
use tracing_subscriber::layer::SubscriberExt;
use tracing_subscriber::util::SubscriberInitExt;

/// Настраивает логирование с ротацией
pub fn setup_logging(log_dir: &str) -> Result<(), Box<dyn std::error::Error>> {
    // Создаем директорию для логов, если её нет
    if !Path::new(log_dir).exists() {
        fs::create_dir_all(log_dir)?;
    }

    // Настраиваем фильтр из переменных окружения
    let filter = EnvFilter::try_from_default_env()
        .unwrap_or_else(|_| EnvFilter::new("info"));

    // Логирование в консоль
    let console_layer = fmt::layer()
        .with_target(false)
        .with_thread_ids(false)
        .with_file(false)
        .with_line_number(true)
        .with_timer(ChronoUtc::rfc_3339())
        .with_writer(std::io::stdout);

    // Логирование в файл (в будущем можно добавить ротацию через tracing-appender)
    let file = std::fs::OpenOptions::new()
        .create(true)
        .append(true)
        .open(format!("{}/backend.log", log_dir))?;
    
    let file_layer = fmt::layer()
        .with_target(true)
        .with_thread_ids(true)
        .with_file(true)
        .with_line_number(true)
        .with_timer(ChronoUtc::rfc_3339())
        .with_writer(file)
        .with_ansi(false); // Без ANSI кодов для файла

    // Инициализируем подписчика
    Registry::default()
        .with(filter)
        .with(console_layer)
        .with(file_layer)
        .init();

    Ok(())
}

/// Middleware для логирования HTTP запросов
pub fn logger_middleware() -> Logger {
    Logger::new("%a %t \"%r\" %s %b \"%{Referer}i\" \"%{User-Agent}i\" %D")
        .log_target("actix_web::middleware::logger")
}
