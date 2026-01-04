use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

use crate::models::GearboxType;

// Вспомогательная структура для чтения из БД (с rust_decimal::Decimal)
#[derive(FromRow)]
pub struct PackageRow {
    id: Uuid,
    school_id: Uuid,
    name: String,
    lessons_count: i32,
    valid_days: i32,
    price: rust_decimal::Decimal,
    gearbox: GearboxType,
    max_booking_days: i32,
    is_active: bool,
    created_at: DateTime<Utc>,
    updated_at: DateTime<Utc>,
}

// Публичная структура (с rust_decimal)
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Package {
    pub id: Uuid,
    pub school_id: Uuid,
    pub name: String,
    pub lessons_count: i32,
    pub valid_days: i32,
    pub price: rust_decimal::Decimal,
    pub gearbox: GearboxType,
    pub max_booking_days: i32,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<PackageRow> for Package {
    fn from(row: PackageRow) -> Self {
        Self {
            id: row.id,
            school_id: row.school_id,
            name: row.name,
            lessons_count: row.lessons_count,
            valid_days: row.valid_days,
            price: row.price,
            gearbox: row.gearbox,
            max_booking_days: row.max_booking_days,
            is_active: row.is_active,
            created_at: row.created_at,
            updated_at: row.updated_at,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct StudentPackage {
    pub id: Uuid,
    pub student_id: Uuid,
    pub package_id: Uuid,
    pub lessons_total: i32,
    pub lessons_used: i32,
    pub lessons_remaining: i32,
    pub valid_until: chrono::NaiveDate,
    pub purchased_at: DateTime<Utc>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreatePackageRequest {
    pub name: String,
    pub lessons_count: i32,
    pub valid_days: i32,
    pub price: rust_decimal::Decimal,
    pub gearbox: GearboxType,
    pub max_booking_days: Option<i32>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdatePackageRequest {
    pub name: Option<String>,
    pub lessons_count: Option<i32>,
    pub valid_days: Option<i32>,
    pub price: Option<rust_decimal::Decimal>,
    pub max_booking_days: Option<i32>,
    pub is_active: Option<bool>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct PurchasePackageRequest {
    pub package_id: Uuid,
}
