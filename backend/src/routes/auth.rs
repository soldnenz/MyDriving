use actix_web::web;
use crate::handlers::auth;

pub fn configure(cfg: &mut web::ServiceConfig) {
    auth::configure(cfg);
}

