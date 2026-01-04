use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct School {
    pub id: Uuid,
    pub name: String,
    pub bin: Option<String>,
    pub phone: String,
    pub logo_url: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct SchoolWithCities {
    #[serde(flatten)]
    pub school: School,
    pub cities: Vec<CityInfo>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CityInfo {
    pub id: Uuid,
    pub name: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateSchoolRequest {
    pub name: String,
    pub bin: Option<String>,
    pub phone: String,
    pub admin_iin: String,
    pub admin_phone: String,
    pub city_ids: Vec<Uuid>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct UpdateSchoolRequest {
    pub name: Option<String>,
    pub bin: Option<String>,
    pub phone: Option<String>,
    pub city_ids: Option<Vec<Uuid>>,
}


