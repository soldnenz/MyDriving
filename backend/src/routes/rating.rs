use actix_web::web;
use crate::handlers::rating;

pub fn configure(cfg: &mut web::ServiceConfig) {
    rating::configure(cfg);
}

