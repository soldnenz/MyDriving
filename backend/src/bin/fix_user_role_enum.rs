// Скрипт для добавления недостающих значений в enum user_role
// Использование: cargo run --bin fix_user_role_enum

use sqlx::PgPool;
use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL должен быть установлен в переменных окружения");

    let pool = PgPool::connect(&database_url).await?;

    println!("Добавление недостающих значений в enum user_role...");

    // Добавляем city_manager
    sqlx::query(
        r#"
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_enum 
                WHERE enumlabel = 'city_manager' 
                AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
            ) THEN
                ALTER TYPE user_role ADD VALUE 'city_manager';
            END IF;
        END$$;
        "#
    )
    .execute(&pool)
    .await?;

    // Добавляем school_manager
    sqlx::query(
        r#"
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_enum 
                WHERE enumlabel = 'school_manager' 
                AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
            ) THEN
                ALTER TYPE user_role ADD VALUE 'school_manager';
            END IF;
        END$$;
        "#
    )
    .execute(&pool)
    .await?;

    // Добавляем tech_admin
    sqlx::query(
        r#"
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1 FROM pg_enum 
                WHERE enumlabel = 'tech_admin' 
                AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
            ) THEN
                ALTER TYPE user_role ADD VALUE 'tech_admin';
            END IF;
        END$$;
        "#
    )
    .execute(&pool)
    .await?;

    println!("✅ Значения успешно добавлены в enum user_role!");

    Ok(())
}

