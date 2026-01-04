use actix_web::web;
use crate::handlers::student;

pub fn configure(cfg: &mut web::ServiceConfig) {
    student::configure(cfg);
}

