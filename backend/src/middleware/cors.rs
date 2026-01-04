use actix_cors::Cors;
use actix_web::http;

pub fn cors_middleware() -> Cors {
    Cors::default()
        .allowed_origin("http://localhost:5173") // Vite default port
        .allowed_origin("http://localhost:3000") // Alternative port
        .allowed_methods(vec!["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"])
        .allowed_headers(vec![
            http::header::AUTHORIZATION,
            http::header::CONTENT_TYPE,
            http::header::ACCEPT,
        ])
        .max_age(3600)
        .supports_credentials()
}

