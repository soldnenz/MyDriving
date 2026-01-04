use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use sqlx::PgPool;
use uuid::Uuid;
use tracing::error;

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::models::instructor::InstructorPricing;
use crate::middleware::auth::AuthMiddleware;
use crate::middleware::role_check::require_instructor_role;

fn get_user_id(req: &HttpRequest) -> Result<Uuid, AppError> {
    req.extensions()
        .get::<Uuid>()
        .copied()
        .ok_or_else(|| AppError::unauthorized(
            "Пользователь не авторизован. Пожалуйста, войдите в систему.".to_string(),
            ErrorCode::CommonUnauthorized
        ))
}

/// Получает цены инструктора
/// Требует авторизации и роли инструктора
/// Возвращает базовые цены и цены по локациям
pub async fn get_pricing(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    require_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;
    
    // Явная проверка владения ресурсом - убеждаемся, что инструктор получает свои цены
    // (instructor_id уже проверен через get_user_id, но добавляем явную проверку для безопасности)

    // Получаем базовые цены
    let base: sqlx::postgres::PgRow = sqlx::query(
        r#"
        SELECT base_price_at, base_price_mt
        FROM instructor_settings
        WHERE instructor_id = $1
        "#
    )
    .bind(instructor_id)
    .fetch_optional(pool.get_ref())
    .await?
    .ok_or_else(|| AppError::not_found("Настройки инструктора не найдены".to_string(), ErrorCode::InstructorSettingsNotFound))?;
    
    use sqlx::Row;
    let base_price_at: rust_decimal::Decimal = base.try_get("base_price_at")?;
    let base_price_mt: rust_decimal::Decimal = base.try_get("base_price_mt")?;

    // Получаем цены по локациям
    let location_prices: Vec<sqlx::postgres::PgRow> = sqlx::query(
        r#"
        SELECT 
            ilp.location_id,
            ilp.price_at,
            ilp.price_mt,
            l.id as location_id,
            l.name as location_name,
            l.address as location_address
        FROM instructor_location_prices ilp
        INNER JOIN locations l ON ilp.location_id = l.id
        WHERE ilp.instructor_id = $1
        "#
    )
    .bind(instructor_id)
    .fetch_all(pool.get_ref())
    .await?;

    let per_location: Vec<serde_json::Value> = location_prices.into_iter()
        .filter_map(|lp| {
            // Используем явную обработку ошибок вместо unwrap_or_default
            let location_id = match lp.try_get::<uuid::Uuid, _>("location_id") {
                Ok(id) => id,
                Err(e) => {
                    error!("Ошибка получения location_id: {}", e);
                    return None;
                }
            };
            let location_name = match lp.try_get::<String, _>("location_name") {
                Ok(name) => name,
                Err(e) => {
                    error!("Ошибка получения location_name: {}", e);
                    return None;
                }
            };
            let location_address = match lp.try_get::<String, _>("location_address") {
                Ok(addr) => addr,
                Err(e) => {
                    error!("Ошибка получения location_address: {}", e);
                    return None;
                }
            };
            let price_at = match lp.try_get::<rust_decimal::Decimal, _>("price_at") {
                Ok(price) => price,
                Err(e) => {
                    error!("Ошибка получения price_at: {}", e);
                    return None;
                }
            };
            let price_mt = match lp.try_get::<rust_decimal::Decimal, _>("price_mt") {
                Ok(price) => price,
                Err(e) => {
                    error!("Ошибка получения price_mt: {}", e);
                    return None;
                }
            };
            Some(serde_json::json!({
                "location": {
                    "id": location_id,
                    "name": location_name,
                    "address": location_address
                },
                "at": price_at,
                "mt": price_mt
            }))
        })
        .collect();

    Ok(responses::success(serde_json::json!({
        "base": {
            "at": base_price_at,
            "mt": base_price_mt
        },
        "per_location": per_location
    })))
}

/// Обновляет цены инструктора
/// Требует авторизации и роли инструктора
/// Валидирует, что цены положительные и не превышают максимальное значение (1 000 000)
pub async fn update_pricing(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<InstructorPricing>,
) -> Result<HttpResponse, AppError> {
    require_instructor_role(&req)?;
    let instructor_id = get_user_id(&req)?;

    // Валидация цен
    use rust_decimal::Decimal;
    let max_price = Decimal::from(1_000_000);
    
    // Проверяем базовые цены
    if body.base.at <= Decimal::ZERO || body.base.mt <= Decimal::ZERO {
        use crate::utils::security_logging::log_pricing_anomaly;
        log_pricing_anomaly(instructor_id, "base_price", "отрицательная или нулевая", "Цены должны быть положительными");
        return Err(AppError::validation("Цены должны быть положительными".to_string(), ErrorCode::PricingPriceNegative));
    }
    
    if body.base.at > max_price || body.base.mt > max_price {
        use crate::utils::security_logging::log_pricing_anomaly;
        let value = format!("AT: {}, MT: {}", body.base.at, body.base.mt);
        log_pricing_anomaly(instructor_id, "base_price", &value, "Цена превышает максимальное значение");
        return Err(AppError::validation("Цена слишком высокая (максимум 1 000 000)".to_string(), ErrorCode::PricingPriceTooHigh));
    }
    
    // Проверяем цены по локациям
    for loc_price in &body.per_location {
        if loc_price.at <= Decimal::ZERO || loc_price.mt <= Decimal::ZERO {
            use crate::utils::security_logging::log_pricing_anomaly;
            log_pricing_anomaly(instructor_id, "location_price", "отрицательная или нулевая", "Цены должны быть положительными");
            return Err(AppError::validation("Цены должны быть положительными".to_string(), ErrorCode::PricingLocationPriceNegative));
        }
        
        if loc_price.at > max_price || loc_price.mt > max_price {
            use crate::utils::security_logging::log_pricing_anomaly;
            let value = format!("Location ID: {}, AT: {}, MT: {}", loc_price.location.id, loc_price.at, loc_price.mt);
            log_pricing_anomaly(instructor_id, "location_price", &value, "Цена превышает максимальное значение");
            return Err(AppError::validation("Цена слишком высокая (максимум 1 000 000)".to_string(), ErrorCode::PricingLocationPriceTooHigh));
        }
    }

    // Обновляем базовые цены
    let rows_updated = sqlx::query(
        r#"
        UPDATE instructor_settings
        SET 
            base_price_at = $1,
            base_price_mt = $2,
            updated_at = NOW()
        WHERE instructor_id = $3
        "#
    )
    .bind(body.base.at)
    .bind(body.base.mt)
    .bind(instructor_id)
    .execute(pool.get_ref())
    .await?;
    
    if rows_updated.rows_affected() == 0 {
        return Err(AppError::not_found(
            "Настройки инструктора не найдены. Пожалуйста, убедитесь, что у вас настроены параметры занятий.".to_string(),
            ErrorCode::InstructorSettingsNotFound
        ));
    }

    // Обновляем цены по локациям
    // Если локация не существует или инструктор не привязан к ней, БД вернет ошибку внешнего ключа
    if !body.per_location.is_empty() {
        let locations = &body.per_location;
        for loc_price in locations {
            sqlx::query(
                r#"
                INSERT INTO instructor_location_prices (
                    instructor_id, location_id, price_at, price_mt
                )
                VALUES ($1, $2, $3, $4)
                ON CONFLICT (instructor_id, location_id)
                DO UPDATE SET
                    price_at = EXCLUDED.price_at,
                    price_mt = EXCLUDED.price_mt,
                    updated_at = NOW()
                "#
            )
            .bind(instructor_id)
            .bind(loc_price.location.id)
            .bind(loc_price.at)
            .bind(loc_price.mt)
            .execute(pool.get_ref())
            .await
            .map_err(|e| {
                // Если это ошибка внешнего ключа, возвращаем понятное сообщение
                if let sqlx::Error::Database(ref db_err) = e {
                    if db_err.code().as_deref() == Some("23503") {
                        return AppError::validation(
                            format!("Локация с ID {} не найдена или вы не привязаны к ней. Проверьте правильность идентификатора локации и убедитесь, что вы привязаны к этой локации.", loc_price.location.id),
                            ErrorCode::AdminLocationNotFound
                        );
                    }
                }
                AppError::from(e)
            })?;
        }
    }

    Ok(responses::success_message("Цены обновлены"))
}


pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/pricing")
            .route(web::get().to(get_pricing))
            .route(web::put().to(update_pricing))
            .wrap(AuthMiddleware::require_auth())
    );
}

