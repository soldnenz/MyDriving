use sqlx::PgPool;
use uuid::Uuid;
use tracing::debug;

use crate::models::notification::Notification;
use crate::utils::errors::AppError;
use super::traits::NotificationSender;

/// In-memory реализация отправки уведомлений (текущая)
/// В будущем можно заменить на RabbitMQ/Kafka реализацию
pub struct InMemoryNotificationService {
    pool: PgPool,
}

impl InMemoryNotificationService {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Создает уведомление в БД
    pub async fn create_notification(
        &self,
        user_id: Uuid,
        title: String,
        message: String,
        type_: &str,
        related_booking_id: Option<Uuid>,
    ) -> Result<Notification, AppError> {
        debug!("Создание уведомления: user_id={}, type={}, booking_id={:?}", user_id, type_, related_booking_id);
        
        let notification = sqlx::query_as::<_, Notification>(
            r#"
            INSERT INTO notifications (
                user_id, title, message, type, related_booking_id
            )
            VALUES ($1, $2, $3, $4, $5)
            RETURNING 
                id, user_id, title, message, type as type_, is_read,
                related_booking_id, created_at
            "#
        )
        .bind(user_id)
        .bind(title)
        .bind(message)
        .bind(type_)
        .bind(related_booking_id)
        .fetch_one(&self.pool)
        .await?;

        debug!("Уведомление создано: notification_id={}, user_id={}", notification.id, user_id);
        Ok(notification)
    }

    /// Получает уведомления пользователя
    pub async fn get_user_notifications(
        &self,
        user_id: Uuid,
        limit: Option<i64>,
    ) -> Result<Vec<Notification>, AppError> {
        let limit = limit.unwrap_or(50);

        let notifications = sqlx::query_as::<_, Notification>(
            r#"
            SELECT 
                id, user_id, title, message, type as type_, is_read,
                related_booking_id, created_at
            FROM notifications
            WHERE user_id = $1
            ORDER BY created_at DESC
            LIMIT $2
            "#
        )
        .bind(user_id)
        .bind(limit)
        .fetch_all(&self.pool)
        .await?;

        Ok(notifications)
    }

    /// Получает непрочитанные уведомления
    pub async fn get_unread_notifications(
        &self,
        user_id: Uuid,
    ) -> Result<Vec<Notification>, AppError> {
        let notifications = sqlx::query_as::<_, Notification>(
            r#"
            SELECT 
                id, user_id, title, message, type as type_, is_read,
                related_booking_id, created_at
            FROM notifications
            WHERE user_id = $1 AND is_read = false
            ORDER BY created_at DESC
            "#
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(notifications)
    }

    /// Отмечает уведомление как прочитанное
    pub async fn mark_as_read(&self, notification_id: Uuid, user_id: Uuid) -> Result<(), AppError> {
        sqlx::query!(
            r#"
            UPDATE notifications
            SET is_read = true
            WHERE id = $1 AND user_id = $2
            "#,
            notification_id,
            user_id
        )
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Отмечает все уведомления как прочитанные
    pub async fn mark_all_as_read(&self, user_id: Uuid) -> Result<(), AppError> {
        sqlx::query!(
            r#"
            UPDATE notifications
            SET is_read = true
            WHERE user_id = $1 AND is_read = false
            "#,
            user_id
        )
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Получает количество непрочитанных уведомлений
    pub async fn get_unread_count(&self, user_id: Uuid) -> Result<i64, AppError> {
        let count: Option<i64> = sqlx::query_scalar(
            "SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND is_read = false"
        )
        .bind(user_id)
        .fetch_one(&self.pool)
        .await?;

        Ok(count.unwrap_or(0))
    }
}

#[async_trait::async_trait]
impl NotificationSender for InMemoryNotificationService {
    async fn send_notification(
        &self,
        user_id: Uuid,
        title: String,
        message: String,
        type_: &str,
        related_booking_id: Option<Uuid>,
    ) -> Result<(), Box<dyn std::error::Error + Send + Sync>> {
        self.create_notification(user_id, title, message, type_, related_booking_id)
            .await
            .map_err(|e| Box::new(e) as Box<dyn std::error::Error + Send + Sync>)?;
        Ok(())
    }
}

