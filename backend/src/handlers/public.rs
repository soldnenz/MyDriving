use actix_web::{web, HttpResponse};
use sqlx::PgPool;
use uuid::Uuid;

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::services::availability::AvailabilityService;
use crate::models::user::GearboxType;
use crate::utils::date_time::parse_date;

pub async fn get_gearbox_options() -> HttpResponse {
    responses::success(vec!["AT", "MT"])
}

pub async fn get_schools(pool: web::Data<PgPool>) -> Result<HttpResponse, AppError> {
    use crate::models::school::School;
    let schools = sqlx::query_as::<_, School>(
        r#"
        SELECT 
            id, name, bin, phone, logo_url, is_active, created_at, updated_at
        FROM schools
        WHERE is_active = true
        ORDER BY name
        "#
    )
    .fetch_all(pool.get_ref())
    .await?;

    Ok(responses::success(schools))
}

pub async fn get_pricing_range(
    pool: web::Data<PgPool>,
    query: web::Query<PricingRangeQuery>,
) -> Result<HttpResponse, AppError> {
    let mut min_price: Option<rust_decimal::Decimal> = None;
    let mut max_price: Option<rust_decimal::Decimal> = None;

    if let Some(school_id) = query.school_id {
        // Получаем диапазон цен для школы
        let prices = sqlx::query!(
            r#"
            SELECT 
                COALESCE(ilp.price_at, ins.base_price_at) as price_at,
                COALESCE(ilp.price_mt, ins.base_price_mt) as price_mt
            FROM instructor_settings ins
            INNER JOIN user_schools us ON ins.instructor_id = us.user_id
            LEFT JOIN instructor_location_prices ilp ON ins.instructor_id = ilp.instructor_id
            WHERE us.school_id = $1
            AND ($2::text IS NULL OR 
                (CASE WHEN $2 = 'AT' THEN COALESCE(ilp.price_at, ins.base_price_at)
                      ELSE COALESCE(ilp.price_mt, ins.base_price_mt) END) IS NOT NULL)
            "#,
            school_id,
            query.gearbox.as_deref()
        )
        .fetch_all(pool.get_ref())
        .await?;

        use crate::utils::decimal::bigdecimal_to_decimal;
        for price_row in prices {
            let price_bd_opt = if query.gearbox.as_deref() == Some("AT") {
                price_row.price_at
            } else if query.gearbox.as_deref() == Some("MT") {
                price_row.price_mt
            } else {
                price_row.price_at.max(price_row.price_mt)
            };

            if let Some(price_bd_sqlx) = price_bd_opt {
                // Конвертируем sqlx::types::BigDecimal в bigdecimal::BigDecimal, затем в rust_decimal::Decimal
                use bigdecimal::BigDecimal as BigDec;
                use std::str::FromStr;
                let bd: BigDec = BigDec::from_str(&price_bd_sqlx.to_string())
                    .map_err(|e| AppError::internal(format!("Внутренняя ошибка при конвертации числовых данных: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalDataConversionError))?;
                let price = bigdecimal_to_decimal(bd)
                    .map_err(|e| AppError::internal(format!("Внутренняя ошибка при конвертации цены: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalDataConversionError))?;
                
                if min_price.is_none() || price < min_price.unwrap() {
                    min_price = Some(price);
                }
                if max_price.is_none() || price > max_price.unwrap() {
                    max_price = Some(price);
                }
            }
        }
    }

    Ok(responses::success(serde_json::json!({
        "min": min_price.unwrap_or(rust_decimal::Decimal::ZERO),
        "max": max_price.unwrap_or(rust_decimal::Decimal::ZERO)
    })))
}

pub async fn get_packages(
    pool: web::Data<PgPool>,
    query: web::Query<PackagesQuery>,
) -> Result<HttpResponse, AppError> {
    let packages = if let Some(school_id) = query.school_id {
        if let Some(ref gearbox_str) = query.gearbox {
            let gearbox: GearboxType = match gearbox_str.as_str() {
                "AT" => GearboxType::AT,
                "MT" => GearboxType::MT,
                _ => return Err(AppError::validation(
                    "Неверный тип коробки передач. Используйте 'AT' (автоматическая) или 'MT' (механическая).".to_string(),
                    ErrorCode::PublicInvalidGearbox
                )),
            };

            use crate::models::package::{Package, PackageRow};
            let rows: Vec<PackageRow> = sqlx::query_as::<_, PackageRow>(
                r#"
                SELECT 
                    id, school_id, name, lessons_count, valid_days,
                    price, gearbox, max_booking_days, is_active, created_at, updated_at
                FROM packages
                WHERE school_id = $1 AND gearbox = $2 AND is_active = true
                ORDER BY price
                "#
            )
            .bind(school_id)
            .bind(gearbox)
            .fetch_all(pool.get_ref())
            .await?;
            
            rows.into_iter().map(|r| r.into()).collect::<Vec<Package>>()
        } else {
            use crate::models::package::{Package, PackageRow};
            let rows: Vec<PackageRow> = sqlx::query_as::<_, PackageRow>(
                r#"
                SELECT 
                    id, school_id, name, lessons_count, valid_days,
                    price, gearbox, max_booking_days, is_active, created_at, updated_at
                FROM packages
                WHERE school_id = $1 AND is_active = true
                ORDER BY price
                "#
            )
            .bind(school_id)
            .fetch_all(pool.get_ref())
            .await?;
            
            rows.into_iter().map(|r| r.into()).collect::<Vec<Package>>()
        }
    } else {
        use crate::models::package::{Package, PackageRow};
        let rows: Vec<PackageRow> = sqlx::query_as::<_, PackageRow>(
            r#"
            SELECT 
                id, school_id, name, lessons_count, valid_days,
                price, gearbox, max_booking_days, is_active, created_at, updated_at
            FROM packages
            WHERE is_active = true
            ORDER BY price
            "#
        )
        .fetch_all(pool.get_ref())
        .await?;
        
        rows.into_iter().map(|r| r.into()).collect::<Vec<Package>>()
    };

    Ok(responses::success(packages))
}

pub async fn get_availability(
    pool: web::Data<PgPool>,
    query: web::Query<AvailabilityQuery>,
) -> Result<HttpResponse, AppError> {
    let date = parse_date(&query.date)
        .map_err(|e| AppError::validation(e, ErrorCode::PublicInvalidDate))?;
    let gearbox: GearboxType = match query.gearbox.as_str() {
        "AT" => GearboxType::AT,
        "MT" => GearboxType::MT,
        _ => return Err(AppError::validation("Неверный тип коробки передач".to_string(), ErrorCode::PublicInvalidGearbox)),
    };

    let availability_service = AvailabilityService::new(pool.get_ref().clone());

    // Получаем инструкторов школы
    let instructors = if let Some(school_id) = query.school_id {
        sqlx::query_as!(
            InstructorRow,
            r#"
            SELECT DISTINCT
                u.id, u.first_name, u.last_name, u.middle_name, u.avatar_url
            FROM users u
            INNER JOIN user_schools us ON u.id = us.user_id
            INNER JOIN vehicles v ON u.id = v.instructor_id
            INNER JOIN instructor_settings ins ON u.id = ins.instructor_id
            WHERE us.school_id = $1
            AND u.role = 'instructor'
            AND u.is_active = true
            AND v.gearbox = $2
            AND v.is_default = true
            "#,
            school_id,
            gearbox as GearboxType
        )
        .fetch_all(pool.get_ref())
        .await?
    } else {
        sqlx::query_as!(
            InstructorRow,
            r#"
            SELECT DISTINCT
                u.id, u.first_name, u.last_name, u.middle_name, u.avatar_url
            FROM users u
            INNER JOIN vehicles v ON u.id = v.instructor_id
            INNER JOIN instructor_settings ins ON u.id = ins.instructor_id
            WHERE u.role = 'instructor'
            AND u.is_active = true
            AND v.gearbox = $1
            AND v.is_default = true
            "#,
            gearbox as GearboxType
        )
        .fetch_all(pool.get_ref())
        .await?
    };

    let mut result = Vec::new();

    for instructor in instructors {
        // Получаем доступные слоты
        let slots = availability_service.generate_available_slots(
            instructor.id,
            date,
            None, // Можно добавить фильтр по локации
        ).await?;

        // Получаем цену
        let price = sqlx::query!(
            r#"
            SELECT 
                COALESCE(ilp.price_at, ins.base_price_at) as price_at,
                COALESCE(ilp.price_mt, ins.base_price_mt) as price_mt
            FROM instructor_settings ins
            LEFT JOIN instructor_location_prices ilp ON ins.instructor_id = ilp.instructor_id
            WHERE ins.instructor_id = $1
            LIMIT 1
            "#,
            instructor.id
        )
        .fetch_optional(pool.get_ref())
        .await?;

        use crate::utils::decimal::bigdecimal_to_decimal;
        use bigdecimal::BigDecimal as BigDec;
        use std::str::FromStr;
        let price_single = if let Some(price_row) = price {
            let price_bd_opt = match gearbox {
                GearboxType::AT => price_row.price_at,
                GearboxType::MT => price_row.price_mt,
            };
            if let Some(price_bd_sqlx) = price_bd_opt {
                // Конвертируем sqlx::types::BigDecimal в rust_decimal::Decimal
                let bd: BigDec = BigDec::from_str(&price_bd_sqlx.to_string())
                    .map_err(|e| AppError::internal(format!("Внутренняя ошибка при конвертации числовых данных: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalDataConversionError))?;
                bigdecimal_to_decimal(bd)
                    .map_err(|e| AppError::internal(format!("Внутренняя ошибка при конвертации цены: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalDataConversionError))?
            } else {
                rust_decimal::Decimal::ZERO
            }
        } else {
            rust_decimal::Decimal::ZERO
        };

        // Получаем рейтинг
        let rating: Option<f64> = sqlx::query_scalar::<_, Option<rust_decimal::Decimal>>(
            r#"
            SELECT AVG(rating)::numeric
            FROM bookings
            WHERE instructor_id = $1 AND rating IS NOT NULL
            "#
        )
        .bind(instructor.id)
        .fetch_optional(pool.get_ref())
        .await?
        .flatten()
        .map(|d| {
            use rust_decimal::prelude::*;
            d.to_f64().unwrap_or(0.0)
        });

        // Получаем первую локацию
        let location = sqlx::query_scalar!(
            r#"
            SELECT location_id
            FROM instructor_locations
            WHERE instructor_id = $1
            LIMIT 1
            "#,
            instructor.id
        )
        .fetch_optional(pool.get_ref())
        .await?;

        result.push(serde_json::json!({
            "instructor": {
                "id": instructor.id,
                "first_name": instructor.first_name,
                "last_name": instructor.last_name,
                "middle_name": instructor.middle_name,
                "avatar_url": instructor.avatar_url,
                "rating": rating,
                "gearbox": gearbox,
                "location_id": location
            },
            "price_single": price_single,
            "slots": slots.into_iter().map(|t| t.format("%H:%M").to_string()).collect::<Vec<_>>()
        }));
    }

    Ok(responses::success(result))
}

pub async fn get_cities(pool: web::Data<PgPool>) -> Result<HttpResponse, AppError> {
    use crate::models::city::City;
    let cities = sqlx::query_as::<_, City>(
        r#"
        SELECT id, name_ru, name_en, name_kz, timezone, created_at, updated_at
        FROM cities
        ORDER BY name_ru
        "#
    )
    .fetch_all(pool.get_ref())
    .await?;

    Ok(responses::success(cities))
}

pub async fn get_locations(
    pool: web::Data<PgPool>,
    query: web::Query<LocationsQuery>,
) -> Result<HttpResponse, AppError> {
    use crate::models::location::Location;
    let locations = if let Some(city_id) = query.city_id {
        sqlx::query_as::<_, Location>(
            r#"
            SELECT id, name, address, city_id, created_at, updated_at
            FROM locations
            WHERE city_id = $1
            ORDER BY name
            "#
        )
        .bind(city_id)
        .fetch_all(pool.get_ref())
        .await?
    } else {
        sqlx::query_as::<_, Location>(
            r#"
            SELECT id, name, address, city_id, created_at, updated_at
            FROM locations
            ORDER BY name
            "#
        )
        .fetch_all(pool.get_ref())
        .await?
    };

    Ok(responses::success(locations))
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::resource("/gearbox-options")
            .route(web::get().to(get_gearbox_options))
    )
    .service(
        web::resource("/schools")
            .route(web::get().to(get_schools))
    )
    .service(
        web::resource("/pricing-range")
            .route(web::get().to(get_pricing_range))
    )
    .service(
        web::resource("/packages")
            .route(web::get().to(get_packages))
    )
    .service(
        web::resource("/availability")
            .route(web::get().to(get_availability))
    )
    .service(
        web::resource("/cities")
            .route(web::get().to(get_cities))
    )
    .service(
        web::resource("/locations")
            .route(web::get().to(get_locations))
    );
}

#[derive(serde::Deserialize)]
pub struct PricingRangeQuery {
    pub school_id: Option<uuid::Uuid>,
    pub gearbox: Option<String>,
}

#[derive(serde::Deserialize)]
pub struct PackagesQuery {
    pub school_id: Option<uuid::Uuid>,
    pub gearbox: Option<String>,
}

#[derive(serde::Deserialize)]
pub struct AvailabilityQuery {
    pub school_id: Option<uuid::Uuid>,
    pub gearbox: String,
    pub date: String,
}

#[derive(serde::Deserialize)]
pub struct LocationsQuery {
    pub city_id: Option<uuid::Uuid>,
}

struct InstructorRow {
    id: Uuid,
    first_name: String,
    last_name: String,
    middle_name: Option<String>,
    avatar_url: Option<String>,
}
