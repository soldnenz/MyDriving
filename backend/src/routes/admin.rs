use actix_web::web;
use crate::handlers::admin;

pub fn configure(cfg: &mut web::ServiceConfig) {
    admin::configure(cfg);
}

