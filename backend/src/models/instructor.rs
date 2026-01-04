use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

use crate::models::{GearboxType, Location};

// Вспомогательные структуры для чтения из БД
#[derive(FromRow)]
pub struct InstructorSettingsRow {
    pub id: Uuid,
    pub instructor_id: Uuid,
    pub lesson_duration_minutes: i32,
    pub break_duration_minutes: i32,
    pub base_price_at: rust_decimal::Decimal,
    pub base_price_mt: rust_decimal::Decimal,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(FromRow)]
pub struct InstructorLocationPriceRow {
    pub id: Uuid,
    pub instructor_id: Uuid,
    pub location_id: Uuid,
    pub price_at: rust_decimal::Decimal,
    pub price_mt: rust_decimal::Decimal,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// Публичные структуры
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstructorSettings {
    pub id: Uuid,
    pub instructor_id: Uuid,
    pub lesson_duration_minutes: i32,
    pub break_duration_minutes: i32,
    pub base_price_at: rust_decimal::Decimal,
    pub base_price_mt: rust_decimal::Decimal,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<InstructorSettingsRow> for InstructorSettings {
    fn from(row: InstructorSettingsRow) -> Self {
        Self {
            id: row.id,
            instructor_id: row.instructor_id,
            lesson_duration_minutes: row.lesson_duration_minutes,
            break_duration_minutes: row.break_duration_minutes,
            base_price_at: row.base_price_at,
            base_price_mt: row.base_price_mt,
            created_at: row.created_at,
            updated_at: row.updated_at,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstructorLocationPrice {
    pub id: Uuid,
    pub instructor_id: Uuid,
    pub location_id: Uuid,
    pub price_at: rust_decimal::Decimal,
    pub price_mt: rust_decimal::Decimal,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<InstructorLocationPriceRow> for InstructorLocationPrice {
    fn from(row: InstructorLocationPriceRow) -> Self {
        Self {
            id: row.id,
            instructor_id: row.instructor_id,
            location_id: row.location_id,
            price_at: row.price_at,
            price_mt: row.price_mt,
            created_at: row.created_at,
            updated_at: row.updated_at,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstructorWithDetails {
    pub id: Uuid,
    pub first_name: String,
    pub last_name: String,
    pub middle_name: Option<String>,
    pub avatar_url: Option<String>,
    pub rating: Option<f64>,
    pub gearbox: GearboxType,
    pub location_id: Option<Uuid>,
    pub price_single: rust_decimal::Decimal,
    pub active_time_slots: Vec<String>, // ["09:00", "10:00", ...]
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateInstructorRequest {
    pub phone: String,
    pub email: String, // Обязательное поле
    // Убрано: password, first_name, last_name, middle_name, iin
    pub school_id: Uuid,
    pub location_ids: Vec<Uuid>,
    pub vehicle_make: String,
    pub vehicle_model: String,
    pub vehicle_year: i32,
    pub vehicle_plate: String,
    pub gearbox: GearboxType,
    pub lesson_duration_minutes: i32,
    pub break_duration_minutes: i32,
    pub base_price_at: rust_decimal::Decimal,
    pub base_price_mt: rust_decimal::Decimal,
    pub location_prices: Vec<LocationPriceInput>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocationPriceInput {
    pub location_id: Uuid,
    pub price_at: rust_decimal::Decimal,
    pub price_mt: rust_decimal::Decimal,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateInstructorRequest {
    pub vehicle_make: Option<String>,
    pub vehicle_model: Option<String>,
    pub vehicle_year: Option<i32>,
    pub vehicle_plate: Option<String>,
    pub gearbox: Option<GearboxType>,
    pub base_price_at: Option<rust_decimal::Decimal>,
    pub base_price_mt: Option<rust_decimal::Decimal>,
    pub lesson_duration_minutes: Option<i32>,
    pub break_duration_minutes: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstructorPricing {
    pub base: PricingBase,
    pub per_location: Vec<LocationPricing>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PricingBase {
    pub at: rust_decimal::Decimal,
    pub mt: rust_decimal::Decimal,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LocationPricing {
    pub location: Location,
    pub at: rust_decimal::Decimal,
    pub mt: rust_decimal::Decimal,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateInstructorPricingRequest {
    pub base_price_at: Option<rust_decimal::Decimal>,
    pub base_price_mt: Option<rust_decimal::Decimal>,
    pub location_prices: Option<Vec<LocationPriceInput>>,
}
