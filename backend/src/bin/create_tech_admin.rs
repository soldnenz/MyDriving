// Скрипт для создания технического админа
// Использование: cargo run --bin create_tech_admin

use sqlx::PgPool;
use std::env;

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    // Получаем DATABASE_URL из переменных окружения
    let database_url = env::var("DATABASE_URL")
        .expect("DATABASE_URL должен быть установлен в переменных окружения");

    let pool = PgPool::connect(&database_url).await?;

    // SQL запрос для создания технического админа
    sqlx::query(
        r#"
        INSERT INTO users (
            phone,
            email,
            password_hash,
            first_name,
            last_name,
            middle_name,
            iin,
            role,
            is_active,
            created_at,
            updated_at
        ) VALUES (
            '77072242949',
            'amiromar.1337@gmail.com',
            $1,
            'Омар',
            'Амир',
            'Арманулы',
            '050902551425',
            'tech_admin',
            true,
            NOW(),
            NOW()
        )
        ON CONFLICT (phone) DO UPDATE SET
            email = EXCLUDED.email,
            password_hash = EXCLUDED.password_hash,
            first_name = EXCLUDED.first_name,
            last_name = EXCLUDED.last_name,
            middle_name = EXCLUDED.middle_name,
            iin = EXCLUDED.iin,
            role = EXCLUDED.role,
            updated_at = NOW();
        "#
    )
    .bind("$argon2id$v=19$m=19456,t=2,p=1$QCSsolV1prkG7ejifVm+sg$EEs9brO6H/tWFekgGA1Y5LJNwKXczbSOwoOT+p+Dpgw")
    .execute(&pool)
    .await?;

    println!("✅ Технический админ успешно создан!");
    println!("Телефон: 77072242949");
    println!("Email: amiromar.1337@gmail.com");
    println!("Пароль: Soldenz_1");

    Ok(())
}

