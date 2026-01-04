use actix_web::web;
use crate::handlers::{instructor, instructor_sessions, instructor_pricing};

pub fn configure(cfg: &mut web::ServiceConfig) {
    instructor::configure(cfg);
    instructor_sessions::configure(cfg);
    instructor_pricing::configure(cfg);
}

