use actix_web::web;

pub mod auth;
pub mod student;
pub mod instructor;
pub mod admin;
pub mod public;
pub mod payment;
pub mod rating;

pub fn configure(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::scope("/public")
            .configure(public::configure)
    )
    .service(
        web::scope("/auth")
            .configure(auth::configure)
    )
    .service(
        web::scope("/student")
            .configure(student::configure)
    )
    .service(
        web::scope("/instructor")
            .configure(instructor::configure)
    )
    .service(
        web::scope("/admin")
            .configure(admin::configure)
    )
    .service(
        web::scope("/payment")
            .configure(payment::configure)
    )
    .service(
        web::scope("/rating")
            .configure(rating::configure)
    )
    .service(
        web::resource("/health")
            .route(web::get().to(health_check))
    );
}

async fn health_check() -> actix_web::Result<actix_web::HttpResponse> {
    Ok(actix_web::HttpResponse::Ok().json(serde_json::json!({
        "status": "ok",
        "service": "mydriving-backend"
    })))
}

