use actix_web::web;
use crate::handlers::payment;

pub fn configure(cfg: &mut web::ServiceConfig) {
    payment::configure(cfg);
}

