use actix_web::{web, HttpResponse, HttpRequest, HttpMessage};
use sqlx::PgPool;
use uuid::Uuid;

use crate::utils::responses;
use crate::utils::errors::{AppError, ErrorCode};
use crate::models::school::CreateSchoolRequest;
use crate::models::city::CreateCityRequest;
use crate::models::location::CreateLocationRequest;
use crate::services::system_admin::SystemAdminService;
use crate::services::school_admin::SchoolAdminService;
use crate::middleware::auth::AuthMiddleware;
use crate::models::user::UserRole;

#[derive(Debug, Clone, serde::Deserialize)]
pub struct CityManagerRequest {
    pub phone: String,
    pub email: String, // Обязательное поле
    // Убрано: password, first_name, last_name, middle_name, iin
    pub city_id: Uuid,
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct SchoolManagerRequest {
    pub phone: String,
    pub email: String, // Обязательное поле
    // Убрано: password, first_name, last_name, middle_name, iin
    pub city_id: Uuid,
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct CreateSystemAdminRequest {
    pub phone: String,
    pub email: String, // Обязательное поле
    pub iin: String, // Обязательное поле
    // Убрано: password, first_name, last_name, middle_name
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct CheckUserForPromotionRequest {
    pub phone: String,
    pub email: String,
}

fn get_user_id(req: &HttpRequest) -> Result<Uuid, AppError> {
    req.extensions()
        .get::<Uuid>()
        .copied()
        .ok_or_else(|| AppError::unauthorized(
            "Пользователь не авторизован. Пожалуйста, войдите в систему.".to_string(),
            ErrorCode::CommonUnauthorized
        ))
}

fn get_user_role(req: &HttpRequest) -> Result<UserRole, AppError> {
    req.extensions()
        .get::<UserRole>()
        .copied()
        .ok_or_else(|| AppError::unauthorized(
            "Роль пользователя не найдена. Пожалуйста, войдите в систему снова.".to_string(),
            ErrorCode::CommonUnauthorized
        ))
}

#[derive(Debug, Clone, serde::Deserialize)]
pub struct CityFilterQuery {
    pub city_id: Option<Uuid>,
}

// ========== SYSTEM ADMIN HANDLERS ==========

pub async fn create_school(
    pool: web::Data<PgPool>,
    _config: web::Data<crate::config::Config>,
    req: HttpRequest,
    body: web::Json<CreateSchoolRequest>,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SystemAdmin && role != UserRole::TechAdmin {
        return Err(AppError::forbidden(
            "Только системные админы могут создавать школы. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SystemAdminService::new(pool.get_ref().clone());
    let school = service.create_school(admin_id, body.into_inner()).await?;

    Ok(responses::success(school))
}

pub async fn create_city(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<CreateCityRequest>,
) -> Result<HttpResponse, AppError> {
    let role = get_user_role(&req)?;

    if role != UserRole::SystemAdmin && role != UserRole::TechAdmin {
        return Err(AppError::forbidden(
            "Только системные админы могут создавать города. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SystemAdminService::new(pool.get_ref().clone());
    let city = service.create_city(body.name_ru.clone(), body.name_en.clone(), body.name_kz.clone(), body.timezone.clone()).await?;

    Ok(responses::success(city))
}

pub async fn create_location(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<CreateLocationRequest>,
) -> Result<HttpResponse, AppError> {
    let role = get_user_role(&req)?;

    if role != UserRole::SystemAdmin && role != UserRole::TechAdmin {
        return Err(AppError::forbidden(
            "Только системные админы могут создавать автодромы. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SystemAdminService::new(pool.get_ref().clone());
    let location = service.create_location(body.into_inner()).await?;

    Ok(responses::success(location))
}

pub async fn get_statistics(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    let role = get_user_role(&req)?;

    if role != UserRole::SystemAdmin && role != UserRole::TechAdmin {
        return Err(AppError::forbidden(
            "Только системные админы могут просматривать статистику. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SystemAdminService::new(pool.get_ref().clone());
    let stats = service.get_statistics().await?;

    Ok(responses::success(stats))
}

pub async fn create_system_admin(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<CreateSystemAdminRequest>,
) -> Result<HttpResponse, AppError> {
    let role = get_user_role(&req)?;

    if role != UserRole::TechAdmin {
        return Err(AppError::forbidden(
            "Только технические админы могут создавать системных админов. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SystemAdminService::new(pool.get_ref().clone());
    let user_id = service.create_system_admin(
        body.phone.clone(),
        body.email.clone(),
        body.iin.clone(),
    ).await?;

    Ok(responses::success(serde_json::json!({ "user_id": user_id })))
}

pub async fn check_user_for_promotion(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    body: web::Json<CheckUserForPromotionRequest>,
) -> Result<HttpResponse, AppError> {
    let role = get_user_role(&req)?;

    if role != UserRole::TechAdmin {
        return Err(AppError::forbidden(
            "Только технические админы могут проверять пользователей. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SystemAdminService::new(pool.get_ref().clone());
    let result = service.check_user_for_promotion(
        &body.phone,
        &body.email,
    ).await?;

    Ok(responses::success(result))
}

pub async fn list_system_admins(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    let role = get_user_role(&req)?;

    if role != UserRole::TechAdmin {
        return Err(AppError::forbidden(
            "Только технические админы могут просматривать список системных админов. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SystemAdminService::new(pool.get_ref().clone());
    let admins = service.list_system_admins().await?;

    Ok(responses::success(admins))
}


// ========== SCHOOL ADMIN HANDLERS ==========

pub async fn create_instructor(
    pool: web::Data<PgPool>,
    _config: web::Data<crate::config::Config>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    query: web::Query<CityFilterQuery>,
    body: web::Json<crate::models::instructor::CreateInstructorRequest>,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SchoolAdmin && role != UserRole::CityManager {
        return Err(AppError::forbidden(
            "Только админы автошкол и управляющие по городам могут создавать инструкторов. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    // Для city_manager требуется city_id
    let city_id = if role == UserRole::CityManager {
        Some(query.city_id.ok_or_else(|| {
            AppError::validation(
                "Для управляющего по городу необходимо указать city_id.".to_string(),
                ErrorCode::CommonValidationError,
            )
        })?)
    } else {
        None
    };

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let instructor_id = service.create_instructor(admin_id, role, *school_id, city_id, body.into_inner()).await?;

    Ok(responses::success(serde_json::json!({
        "instructor_id": instructor_id
    })))
}

pub async fn update_instructor(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    instructor_id: web::Path<Uuid>,
    query: web::Query<CityFilterQuery>,
    body: web::Json<crate::models::instructor::UpdateInstructorRequest>,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SchoolAdmin && role != UserRole::CityManager {
        return Err(AppError::forbidden(
            "Только админы автошкол и управляющие по городам могут обновлять инструкторов. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    // Для city_manager требуется city_id
    let city_id = if role == UserRole::CityManager {
        Some(query.city_id.ok_or_else(|| {
            AppError::validation(
                "Для управляющего по городу необходимо указать city_id.".to_string(),
                ErrorCode::CommonValidationError,
            )
        })?)
    } else {
        None
    };

    let service = SchoolAdminService::new(pool.get_ref().clone());
    service.update_instructor(admin_id, role, *school_id, *instructor_id, city_id, body.into_inner()).await?;

    Ok(responses::success_message("Инструктор обновлен"))
}

pub async fn create_package(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    query: web::Query<CityFilterQuery>,
    body: web::Json<crate::models::package::CreatePackageRequest>,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SchoolAdmin && role != UserRole::CityManager {
        return Err(AppError::forbidden(
            "Только админы автошкол и управляющие по городам могут создавать пакеты. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    // Для city_manager требуется city_id
    let city_id = if role == UserRole::CityManager {
        Some(query.city_id.ok_or_else(|| {
            AppError::validation(
                "Для управляющего по городу необходимо указать city_id.".to_string(),
                ErrorCode::CommonValidationError,
            )
        })?)
    } else {
        None
    };

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let package_id = service.create_package(admin_id, role, *school_id, city_id, body.into_inner()).await?;

    Ok(responses::success(serde_json::json!({
        "package_id": package_id
    })))
}

pub async fn update_package(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    package_id: web::Path<Uuid>,
    query: web::Query<CityFilterQuery>,
    body: web::Json<crate::models::package::UpdatePackageRequest>,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SchoolAdmin && role != UserRole::CityManager {
        return Err(AppError::forbidden(
            "Только админы автошкол и управляющие по городам могут обновлять пакеты. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    // Для city_manager требуется city_id
    let city_id = if role == UserRole::CityManager {
        Some(query.city_id.ok_or_else(|| {
            AppError::validation(
                "Для управляющего по городу необходимо указать city_id.".to_string(),
                ErrorCode::CommonValidationError,
            )
        })?)
    } else {
        None
    };

    let service = SchoolAdminService::new(pool.get_ref().clone());
    service.update_package(admin_id, role, *school_id, *package_id, city_id, body.into_inner()).await?;

    Ok(responses::success_message("Пакет обновлен"))
}

pub async fn get_school_instructors(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    query: web::Query<CityFilterQuery>,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SchoolAdmin && role != UserRole::CityManager && role != UserRole::SchoolManager && role != UserRole::TechAdmin && role != UserRole::SystemAdmin {
        return Err(AppError::forbidden(
            "Только админы автошкол могут просматривать инструкторов. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SchoolAdminService::new(pool.get_ref().clone());
    // Для city_manager/school_manager требуем указания города
    let city_filter = if (role == UserRole::CityManager || role == UserRole::SchoolManager) && query.city_id.is_none() {
        return Err(AppError::validation(
            "Укажите city_id для просмотра данных по своему городу.".to_string(),
            ErrorCode::CommonValidationError
        ));
    } else {
        query.city_id
    };

    let instructors = service.get_school_instructors(admin_id, *school_id, city_filter).await?;

    Ok(responses::success(instructors))
}

pub async fn get_school_packages(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SchoolAdmin && role != UserRole::CityManager && role != UserRole::SchoolManager && role != UserRole::TechAdmin && role != UserRole::SystemAdmin {
        return Err(AppError::forbidden(
            "Только админы автошкол могут просматривать пакеты. У вас недостаточно прав для выполнения этой операции.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let packages = service.get_school_packages(admin_id, *school_id).await?;

    Ok(responses::success(packages))
}

pub async fn get_admin_schools(
    pool: web::Data<PgPool>,
    req: HttpRequest,
) -> Result<HttpResponse, AppError> {
    let admin_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    if role != UserRole::SchoolAdmin && role != UserRole::CityManager && role != UserRole::SchoolManager && role != UserRole::TechAdmin && role != UserRole::SystemAdmin {
        return Err(AppError::forbidden(
            "Только админы автошкол могут просматривать свои школы.".to_string(),
            ErrorCode::AdminInsufficientPermissions
        ));
    }

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let schools = service.get_admin_schools(admin_id).await?;

    Ok(responses::success(schools))
}

pub async fn create_city_manager(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    body: web::Json<CityManagerRequest>,
) -> Result<HttpResponse, AppError> {
    let caller_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let user_id = service.create_city_manager(
        caller_id,
        role,
        *school_id,
        body.city_id,
        body.phone.clone(),
        body.email.clone(),
    ).await?;

    Ok(responses::success(serde_json::json!({ "user_id": user_id })))
}

pub async fn list_city_managers(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    query: web::Query<CityFilterQuery>,
) -> Result<HttpResponse, AppError> {
    let requester_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let managers = service
        .list_city_managers(requester_id, role, *school_id, query.city_id)
        .await?;

    Ok(responses::success(managers))
}

pub async fn create_school_manager(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    body: web::Json<SchoolManagerRequest>,
) -> Result<HttpResponse, AppError> {
    let caller_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let user_id = service.create_school_manager(
        caller_id,
        role,
        *school_id,
        body.city_id,
        body.phone.clone(),
        body.email.clone(),
    ).await?;

    Ok(responses::success(serde_json::json!({ "user_id": user_id })))
}

pub async fn list_school_managers(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    school_id: web::Path<Uuid>,
    query: web::Query<CityFilterQuery>,
) -> Result<HttpResponse, AppError> {
    let requester_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let managers = service
        .list_school_managers(requester_id, role, *school_id, query.city_id)
        .await?;

    Ok(responses::success(managers))
}

pub async fn get_instructor_stats(
    pool: web::Data<PgPool>,
    req: HttpRequest,
    path: web::Path<(Uuid, Uuid)>, // (school_id, instructor_id)
    query: web::Query<CityFilterQuery>,
) -> Result<HttpResponse, AppError> {
    let requester_id = get_user_id(&req)?;
    let role = get_user_role(&req)?;

    let (school_id, instructor_id) = path.into_inner();

    let service = SchoolAdminService::new(pool.get_ref().clone());
    let stats = service
        .get_instructor_stats(requester_id, role, school_id, instructor_id, query.city_id)
        .await?;

    Ok(responses::success(stats))
}

pub fn configure(cfg: &mut web::ServiceConfig) {
    // System admin routes
    cfg.service(
        web::resource("/system/schools")
            .route(web::post().to(create_school))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/system/cities")
            .route(web::post().to(create_city))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/system/locations")
            .route(web::post().to(create_location))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/system/statistics")
            .route(web::get().to(get_statistics))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/system/admins")
            .route(web::post().to(create_system_admin))
            .route(web::get().to(list_system_admins))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/system/admins/check")
            .route(web::post().to(check_user_for_promotion))
            .wrap(AuthMiddleware::require_auth())
    )
    // School admin routes
    .service(
        web::resource("/schools")
            .route(web::get().to(get_admin_schools))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schools/{school_id}/instructors")
            .route(web::get().to(get_school_instructors))
            .route(web::post().to(create_instructor))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schools/{school_id}/instructors/{instructor_id}")
            .route(web::patch().to(update_instructor))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schools/{school_id}/instructors/{instructor_id}/stats")
            .route(web::get().to(get_instructor_stats))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schools/{school_id}/packages")
            .route(web::get().to(get_school_packages))
            .route(web::post().to(create_package))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schools/{school_id}/packages/{package_id}")
            .route(web::patch().to(update_package))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schools/{school_id}/city-managers")
            .route(web::get().to(list_city_managers))
            .route(web::post().to(create_city_manager))
            .wrap(AuthMiddleware::require_auth())
    )
    .service(
        web::resource("/schools/{school_id}/city-managers/{city_id}/managers")
            .route(web::get().to(list_school_managers))
            .route(web::post().to(create_school_manager))
            .wrap(AuthMiddleware::require_auth())
    );
}
