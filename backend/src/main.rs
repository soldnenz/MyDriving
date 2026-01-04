use actix_web::{web, App, HttpServer};
use tracing::info;

mod config;
mod database;
mod handlers;
mod middleware;
mod models;
mod routes;
mod services;
mod utils;
mod validators;
mod background;

use config::Config;
use database::Database;

#[actix_web::main]
async fn main() -> std::io::Result<()> {
    // Load environment variables
    dotenv::dotenv().ok();

    // Load configuration first (needed for logging setup)
    let config = Config::from_env()
        .map_err(|e| {
            eprintln!("Ошибка конфигурации: {}", e);
            std::io::Error::new(std::io::ErrorKind::InvalidInput, e)
        })?;

    // Initialize logging
    middleware::logger::setup_logging(&config.log_dir)
        .map_err(|e| {
            eprintln!("Ошибка настройки логирования: {}", e);
            std::io::Error::new(std::io::ErrorKind::Other, format!("Failed to setup logging: {}", e))
        })?;

    info!("🚀 Запуск MyDriving Backend");
    info!("📋 Конфигурация загружена");

    // Initialize database
    let db = Database::new(&config.database_url)
        .await
        .map_err(|e| {
            eprintln!("Ошибка подключения к базе данных: {}", e);
            std::io::Error::new(std::io::ErrorKind::ConnectionRefused, format!("Failed to connect to database: {}", e))
        })?;
    info!("✅ Подключение к базе данных установлено");

    // Run migrations
    sqlx::migrate!("./migrations")
        .run(&db.pool)
        .await
        .map_err(|e| {
            eprintln!("Ошибка выполнения миграций: {}", e);
            std::io::Error::new(std::io::ErrorKind::Other, format!("Failed to run migrations: {}", e))
        })?;
    info!("📦 Миграции выполнены");

    let server_host = config.server_host.clone();
    let server_port = config.server_port;

    info!("🌐 Сервер запускается на {}:{}", server_host, server_port);

    // Запускаем фоновые задачи
    background::tasks::start_background_tasks(db.pool.clone()).await;

    HttpServer::new(move || {
        App::new()
            .app_data(web::JsonConfig::default().limit(1024 * 1024)) // 1MB лимит
            .app_data(web::Data::new(db.pool.clone()))
            .app_data(web::Data::new(config.clone()))
            .wrap(middleware::cors::cors_middleware())
            .wrap(actix_web::middleware::DefaultHeaders::new().add(("X-Content-Type-Options", "nosniff")))
            .wrap(tracing_actix_web::TracingLogger::default())
            .configure(routes::configure)
    })
    .bind(format!("{}:{}", server_host, server_port))?
    .run()
    .await
}

