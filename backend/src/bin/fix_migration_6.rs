// Скрипт для удаления записи о миграции 6
// Использование: cargo run --bin fix_migration_6

use sqlx::PgPool;
use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL должен быть установлен в переменных окружения");

    let pool = PgPool::connect(&database_url).await?;

    println!("Удаление записи о миграции 6...");

    // Удаляем запись о миграции 6
    sqlx::query(
        "DELETE FROM _sqlx_migrations WHERE version = 6"
    )
    .execute(&pool)
    .await?;

    println!("✅ Запись о миграции 6 удалена.");

    Ok(())
}

