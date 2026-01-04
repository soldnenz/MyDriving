use actix_web::web;
use crate::handlers::public;

pub fn configure(cfg: &mut web::ServiceConfig) {
    public::configure(cfg);
}

