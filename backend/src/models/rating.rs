use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RatingRequest {
    pub booking_id: Uuid,
    pub rating: i32, // 1-5
    pub comment: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct InstructorRating {
    pub instructor_id: Uuid,
    pub average_rating: Option<f64>,
    pub total_ratings: i64,
}

