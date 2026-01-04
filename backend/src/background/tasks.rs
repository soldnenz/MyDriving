use sqlx::PgPool;
use tracing::{info, debug};

use crate::services::events::EventService;

/// Инициализирует event-driven систему
/// Вместо планировщика с фиксированным временем, проверки выполняются при необходимости
/// (например, при запросах к API или через lightweight проверки)
pub async fn start_background_tasks(pool: PgPool) {
    info!("🚀 Инициализация event-driven системы");
    
    // Создаем EventService для обработки событий
    let _event_service = EventService::new(pool.clone());
    
    // В будущем здесь можно добавить:
    // - WebSocket для real-time уведомлений
    // - Подписку на события БД (PostgreSQL LISTEN/NOTIFY)
    // - Интеграцию с брокером сообщений (RabbitMQ/Kafka)
    
    info!("✅ Event-driven система инициализирована");
    debug!("Проверки будут выполняться при необходимости, а не по расписанию");
}

