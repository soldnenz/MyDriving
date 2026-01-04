use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use uuid::Uuid;

use crate::models::GearboxType;

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize, sqlx::Type)]
#[sqlx(type_name = "booking_status", rename_all = "snake_case")]
pub enum BookingStatus {
    Pending,
    Confirmed,
    RescheduleRequested,
    ReschedulePending,
    Completed,
    Cancelled,
    NoShow,
    LateCancel,
    Expired,
}

// Вспомогательная структура для чтения из БД
#[derive(FromRow)]
pub struct BookingRow {
    pub id: Uuid,
    pub student_id: Uuid,
    pub instructor_id: Uuid,
    pub school_id: Uuid,
    pub location_id: Uuid,
    pub package_id: Option<Uuid>,
    pub student_package_id: Option<Uuid>,
    pub status: BookingStatus,
    pub gearbox: GearboxType,
    pub start_time: DateTime<Utc>,
    pub end_time: DateTime<Utc>,
    pub price: Option<rust_decimal::Decimal>,
    pub rating: Option<i32>,
    pub comment: Option<String>,
    pub cancellation_reason: Option<String>,
    pub reschedule_from_booking_id: Option<Uuid>,
    pub reschedule_proposed_start: Option<DateTime<Utc>>,
    pub reschedule_proposed_end: Option<DateTime<Utc>>,
    pub reschedule_deadline: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

// Публичная структура
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Booking {
    pub id: Uuid,
    pub student_id: Uuid,
    pub instructor_id: Uuid,
    pub school_id: Uuid,
    pub location_id: Uuid,
    pub package_id: Option<Uuid>,
    pub student_package_id: Option<Uuid>,
    pub status: BookingStatus,
    pub gearbox: GearboxType,
    pub start_time: DateTime<Utc>,
    pub end_time: DateTime<Utc>,
    pub price: Option<rust_decimal::Decimal>,
    pub rating: Option<i32>,
    pub comment: Option<String>,
    pub cancellation_reason: Option<String>,
    pub reschedule_from_booking_id: Option<Uuid>,
    pub reschedule_proposed_start: Option<DateTime<Utc>>,
    pub reschedule_proposed_end: Option<DateTime<Utc>>,
    pub reschedule_deadline: Option<DateTime<Utc>>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<BookingRow> for Booking {
    fn from(row: BookingRow) -> Self {
        Self {
            id: row.id,
            student_id: row.student_id,
            instructor_id: row.instructor_id,
            school_id: row.school_id,
            location_id: row.location_id,
            package_id: row.package_id,
            student_package_id: row.student_package_id,
            status: row.status,
            gearbox: row.gearbox,
            start_time: row.start_time,
            end_time: row.end_time,
            price: row.price,
            rating: row.rating,
            comment: row.comment,
            cancellation_reason: row.cancellation_reason,
            reschedule_from_booking_id: row.reschedule_from_booking_id,
            reschedule_proposed_start: row.reschedule_proposed_start,
            reschedule_proposed_end: row.reschedule_proposed_end,
            reschedule_deadline: row.reschedule_deadline,
            created_at: row.created_at,
            updated_at: row.updated_at,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct BookingWithDetails {
    #[serde(flatten)]
    pub booking: Booking,
    pub instructor_name: String,
    pub student_name: String,
    pub school_name: String,
    pub location_name: String,
    pub location_address: String,
    pub package_name: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CreateBookingRequest {
    pub school_id: Option<Uuid>,
    pub gearbox: GearboxType,
    pub type_: String, // 'single' or 'package'
    pub instructor_id: Uuid,
    pub date: String, // ISO date format
    pub time: String, // "HH:MM" format
    pub package_id: Option<Uuid>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CancelBookingRequestBody {
    pub reason: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RescheduleBookingRequestBody {
    pub date: String,
    pub time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ConfirmRescheduleRequest {
    pub confirm: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct InstructorRescheduleRequestBody {
    pub date: String,
    pub time: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CompleteBookingRequestBody {
    pub comment: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NoShowBookingRequestBody {
    pub comment: Option<String>,
}
