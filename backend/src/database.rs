use sqlx::{Pool, Postgres};
use std::time::Duration;

pub struct Database {
    pub pool: Pool<Postgres>,
}

impl Database {
    pub async fn new(database_url: &str) -> Result<Self, sqlx::Error> {
        let pool_options = sqlx::pool::PoolOptions::new()
            .max_connections(20) // Увеличить для продакшена
            .acquire_timeout(Duration::from_secs(30))
            .idle_timeout(Duration::from_secs(600))
            .max_lifetime(Duration::from_secs(1800))
            .test_before_acquire(true); // Проверять соединения перед использованием

        let pool = pool_options.connect_with(
            database_url
                .parse()
                .map_err(|e| sqlx::Error::Configuration(format!("Invalid database URL: {}", e).into()))?,
        )
        .await?;

        Ok(Database { pool })
    }
}

