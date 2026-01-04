// Скрипт для исправления checksum миграции 7
// Использование: cargo run --bin fix_migration_checksum

use sqlx::PgPool;
use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL должен быть установлен в переменных окружения");

    let pool = PgPool::connect(&database_url).await?;

    println!("Исправление checksum миграции 7...");

    // Удаляем запись о миграции 7
    sqlx::query(
        "DELETE FROM _sqlx_migrations WHERE version = 7"
    )
    .execute(&pool)
    .await?;

    println!("✅ Запись о миграции 7 удалена. Теперь можно применить миграцию заново.");

    Ok(())
}

