use uuid::Uuid;

/// Трейт для отправки уведомлений
/// Позволяет легко переключиться с in-memory на брокер сообщений (RabbitMQ/Kafka)
#[async_trait::async_trait]
pub trait NotificationSender: Send + Sync {
    /// Отправляет уведомление пользователю
    async fn send_notification(
        &self,
        user_id: Uuid,
        title: String,
        message: String,
        type_: &str,
        related_booking_id: Option<Uuid>,
    ) -> Result<(), Box<dyn std::error::Error + Send + Sync>>;
}

