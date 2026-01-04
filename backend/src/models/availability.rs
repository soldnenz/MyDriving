use chrono::{DateTime, Utc, NaiveDate, NaiveTime};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

use crate::models::Location;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct AvailabilityRule {
    pub id: Uuid,
    pub instructor_id: Uuid,
    pub weekdays: Vec<i32>, // 0=воскресенье, 1=понедельник, ..., 6=суббота
    pub time_from: NaiveTime,
    pub time_to: NaiveTime,
    pub location_id: Option<Uuid>,
    pub date_from: NaiveDate,
    pub date_to: Option<NaiveDate>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct AvailabilityException {
    pub id: Uuid,
    pub instructor_id: Uuid,
    pub date_from: NaiveDate,
    pub date_to: NaiveDate,
    pub reason: Option<String>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateAvailabilityRuleRequest {
    pub weekdays: Vec<i32>,
    pub time_from: String, // "HH:MM"
    pub time_to: String,   // "HH:MM"
    pub location_id: Option<Uuid>,
    pub date_from: String, // "YYYY-MM-DD"
    pub date_to: Option<String>, // "YYYY-MM-DD"
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateAvailabilityRuleRequest {
    pub weekdays: Option<Vec<i32>>,
    pub time_from: Option<String>,
    pub time_to: Option<String>,
    pub location_id: Option<Uuid>,
    pub date_from: Option<String>,
    pub date_to: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateAvailabilityExceptionRequest {
    pub date_from: String, // "YYYY-MM-DD"
    pub date_to: String,   // "YYYY-MM-DD"
    pub reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateAvailabilityExceptionRequest {
    pub date_from: Option<String>,
    pub date_to: Option<String>,
    pub reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AvailabilityRuleResponse {
    pub id: Uuid,
    pub weekdays: Vec<i32>,
    pub time_from: String,
    pub time_to: String,
    pub location: Option<Location>,
    pub date_from: String,
    pub date_to: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AvailabilityExceptionResponse {
    pub id: Uuid,
    pub date_from: String,
    pub date_to: String,
    pub reason: Option<String>,
}

