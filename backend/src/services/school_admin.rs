use sqlx::PgPool;
use uuid::Uuid;

use crate::models::instructor::{CreateInstructorRequest, UpdateInstructorRequest};
use crate::models::package::{CreatePackageRequest, UpdatePackageRequest};
use crate::models::user::{User, UserRole};
use crate::utils::errors::{AppError, ErrorCode};
use crate::validators::user::{validate_iin, validate_name, validate_email, validate_phone, validate_password, validate_vehicle_make, validate_vehicle_model, validate_vehicle_plate};
use crate::validators::package::{validate_package_name, validate_lessons_count, validate_valid_days, validate_price};
use bigdecimal::ToPrimitive;

pub struct SchoolAdminService {
    pool: PgPool,
}

impl SchoolAdminService {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Проверяет, что пользователь является админом указанной школы
    pub async fn check_school_admin_access(
        &self,
        admin_id: Uuid,
        school_id: Uuid,
    ) -> Result<(), AppError> {
        let has_access: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM user_schools
                WHERE user_id = $1 AND school_id = $2
            )
            "#
        )
        .bind(admin_id)
        .bind(school_id)
        .fetch_one(&self.pool)
        .await?;

        if !has_access {
            return Err(AppError::forbidden("Нет доступа к этой автошколе".to_string(), ErrorCode::AdminInsufficientPermissions));
        }

        Ok(())
    }

    /// Проверяет, что пользователь привязан к школе (любая роль через user_schools)
    pub async fn check_school_membership(&self, user_id: Uuid, school_id: Uuid) -> Result<(), AppError> {
        let has_access: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM user_schools
                WHERE user_id = $1 AND school_id = $2
            )
            "#
        )
        .bind(user_id)
        .bind(school_id)
        .fetch_one(&self.pool)
        .await?;

        if !has_access {
            return Err(AppError::forbidden("Нет доступа к этой автошколе".to_string(), ErrorCode::AdminInsufficientPermissions));
        }

        Ok(())
    }

    /// Проверяет, что город связан со школой
    pub async fn check_city_belongs_to_school(&self, school_id: Uuid, city_id: Uuid) -> Result<(), AppError> {
        let exists: bool = sqlx::query_scalar(
            "SELECT EXISTS(SELECT 1 FROM school_cities WHERE school_id = $1 AND city_id = $2)"
        )
        .bind(school_id)
        .bind(city_id)
        .fetch_one(&self.pool)
        .await?;

        if !exists {
            return Err(AppError::validation(
                "Город не привязан к автошколе. Добавьте город к автошколе перед назначением.".to_string(),
                ErrorCode::AdminCityNotFound
            ));
        }

        Ok(())
    }

    /// Проверяет, что city_manager имеет доступ к указанному городу в школе
    pub async fn check_city_manager_access(
        &self,
        manager_id: Uuid,
        school_id: Uuid,
        city_id: Uuid,
    ) -> Result<(), AppError> {
        let has_access: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM school_city_admins
                WHERE user_id = $1 AND school_id = $2 AND city_id = $3
            )
            "#
        )
        .bind(manager_id)
        .bind(school_id)
        .bind(city_id)
        .fetch_one(&self.pool)
        .await?;

        if !has_access {
            return Err(AppError::forbidden(
                "Нет доступа к этому городу. Вы можете работать только в рамках назначенных вам городов.".to_string(),
                ErrorCode::AdminInsufficientPermissions
            ));
        }

        Ok(())
    }

    /// Проверяет, что инструктор привязан к локациям в указанном городе
    pub async fn check_instructor_in_city(
        &self,
        instructor_id: Uuid,
        city_id: Uuid,
    ) -> Result<(), AppError> {
        let has_location: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM instructor_locations il
                INNER JOIN locations l ON il.location_id = l.id
                WHERE il.instructor_id = $1 AND l.city_id = $2
            )
            "#
        )
        .bind(instructor_id)
        .bind(city_id)
        .fetch_one(&self.pool)
        .await?;

        if !has_location {
            return Err(AppError::forbidden(
                "Инструктор не привязан к локациям в вашем городе. Вы можете работать только с инструкторами в рамках назначенных вам городов.".to_string(),
                ErrorCode::AdminInsufficientPermissions
            ));
        }

        Ok(())
    }

    /// Создает инструктора
    pub async fn create_instructor(
        &self,
        admin_id: Uuid,
        admin_role: UserRole,
        school_id: Uuid,
        city_id: Option<Uuid>,
        req: CreateInstructorRequest,
    ) -> Result<Uuid, AppError> {
        // Проверяем доступ
        match admin_role {
            UserRole::SchoolAdmin => {
                self.check_school_admin_access(admin_id, school_id).await?;
            }
            UserRole::CityManager => {
                let cid = city_id.ok_or_else(|| {
                    AppError::validation(
                        "Для управляющего по городу необходимо указать city_id.".to_string(),
                        ErrorCode::CommonValidationError,
                    )
                })?;
                self.check_school_membership(admin_id, school_id).await?;
                self.check_city_manager_access(admin_id, school_id, cid).await?;
                // Проверяем, что все локации инструктора находятся в городе управляющего
                for location_id in &req.location_ids {
                    let location_city: Option<Uuid> = sqlx::query_scalar(
                        "SELECT city_id FROM locations WHERE id = $1"
                    )
                    .bind(location_id)
                    .fetch_optional(&self.pool)
                    .await?;
                    if location_city != Some(cid) {
                        return Err(AppError::forbidden(
                            format!("Локация {} не находится в вашем городе. Вы можете создавать инструкторов только в рамках назначенных вам городов.", location_id),
                            ErrorCode::AdminInsufficientPermissions,
                        ));
                    }
                }
            }
            _ => {
                return Err(AppError::forbidden(
                    "Недостаточно прав для создания инструктора.".to_string(),
                    ErrorCode::AdminInsufficientPermissions,
                ));
            }
        }

        // Валидация
        let normalized_phone = validate_phone(&req.phone)?;
        validate_email(&req.email)?;
        validate_vehicle_make(&req.vehicle_make)?;
        validate_vehicle_model(&req.vehicle_model)?;
        validate_vehicle_plate(&req.vehicle_plate)?;

        // Поиск пользователя по телефону или email
        let user = self.find_user_by_phone_or_email(&normalized_phone, &req.email).await?;

        let user = user.ok_or_else(|| {
            AppError::not_found(
                "Пользователь с таким телефоном или email не найден. Пользователь должен быть зарегистрирован в системе.".to_string(),
                ErrorCode::AdminUserNotFound,
            )
        })?;

        // Проверяем совпадение phone и email
        if user.phone != normalized_phone {
            return Err(AppError::conflict(
                "Номер телефона не совпадает с номером пользователя в системе. Проверьте данные.".to_string(),
                ErrorCode::CommonValidationError,
            ));
        }

        if let Some(ref user_email) = user.email {
            if user_email != &req.email {
                return Err(AppError::conflict(
                    "Email не совпадает с email пользователя в системе. Проверьте данные.".to_string(),
                    ErrorCode::CommonValidationError,
                ));
            }
        }

        // Проверяем возможность повышения роли
        self.can_promote_to_role(user.id, UserRole::Instructor).await?;

        // Проверяем конфликт со школой
        self.check_user_school_conflict(user.id, school_id, UserRole::Instructor).await?;

        // Начинаем транзакцию
        let mut tx = self.pool.begin().await?;

        // Обновляем роль до instructor (если была ниже) и email если изменился
        sqlx::query(
            r#"
            UPDATE users
            SET role = 'instructor',
                email = $1,
                updated_at = NOW()
            WHERE id = $2
            "#
        )
        .bind(&req.email)
        .bind(user.id)
        .execute(&mut *tx)
        .await?;

        let user_id = user.id;

        // Связываем с школой
        sqlx::query(
            r#"
            INSERT INTO user_schools (user_id, school_id, is_primary)
            VALUES ($1, $2, true)
            ON CONFLICT (user_id, school_id) DO NOTHING
            "#
        )
        .bind(user_id)
        .bind(school_id)
        .execute(&mut *tx)
        .await?;

        // Связываем с локациями
        for location_id in req.location_ids {
            sqlx::query(
                "INSERT INTO instructor_locations (instructor_id, location_id) VALUES ($1, $2)"
            )
            .bind(user_id)
            .bind(location_id)
            .execute(&mut *tx)
            .await?;
        }

        // Создаем автомобиль
        let gearbox_value: crate::models::user::GearboxType = req.gearbox;
        let _vehicle_id = sqlx::query_scalar::<_, uuid::Uuid>(
            r#"
            INSERT INTO vehicles (
                instructor_id, make, model, year, plate, gearbox, is_default
            )
            VALUES ($1, $2, $3, $4, $5, $6, true)
            RETURNING id
            "#
        )
        .bind(user_id)
        .bind(&req.vehicle_make)
        .bind(&req.vehicle_model)
        .bind(req.vehicle_year)
        .bind(&req.vehicle_plate)
        .bind(gearbox_value)
        .fetch_one(&mut *tx)
        .await?;

        // Создаем настройки инструктора
        sqlx::query(
            r#"
            INSERT INTO instructor_settings (
                instructor_id, lesson_duration_minutes, break_duration_minutes,
                base_price_at, base_price_mt
            )
            VALUES ($1, $2, $3, $4, $5)
            "#
        )
        .bind(user_id)
        .bind(req.lesson_duration_minutes)
        .bind(req.break_duration_minutes)
        .bind(req.base_price_at)
        .bind(req.base_price_mt)
        .execute(&mut *tx)
        .await?;

        // Создаем цены по локациям
        for location_price in req.location_prices {
            sqlx::query(
                r#"
                INSERT INTO instructor_location_prices (
                    instructor_id, location_id, price_at, price_mt
                )
                VALUES ($1, $2, $3, $4)
                "#
            )
            .bind(user_id)
            .bind(location_price.location_id)
            .bind(location_price.price_at)
            .bind(location_price.price_mt)
            .execute(&mut *tx)
            .await?;
        }

        tx.commit().await?;

        // Создаем приветственное уведомление для инструктора
        use crate::services::notification::in_memory::InMemoryNotificationService;
        let notification_service = InMemoryNotificationService::new(self.pool.clone());
        if let Err(e) = notification_service
            .create_notification(
                user_id,
                "Добро пожаловать в MyDriving!".to_string(),
                format!("Вы были добавлены как инструктор в автошколу. Здесь вы сможете управлять своим расписанием, принимать запросы на занятия и отслеживать свои уроки."),
                "welcome",
                None,
            )
            .await
        {
            tracing::warn!("Ошибка создания приветственного уведомления для инструктора {}: {:?}", user_id, e);
        } else {
            tracing::debug!("Приветственное уведомление создано для инструктора: user_id={}", user_id);
        }

        Ok(user_id)
    }

    /// Обновляет инструктора
    pub async fn update_instructor(
        &self,
        admin_id: Uuid,
        admin_role: UserRole,
        school_id: Uuid,
        instructor_id: Uuid,
        city_id: Option<Uuid>,
        req: UpdateInstructorRequest,
    ) -> Result<(), AppError> {
        // Проверяем доступ
        match admin_role {
            UserRole::SchoolAdmin => {
                self.check_school_admin_access(admin_id, school_id).await?;
            }
            UserRole::CityManager => {
                let cid = city_id.ok_or_else(|| {
                    AppError::validation(
                        "Для управляющего по городу необходимо указать city_id.".to_string(),
                        ErrorCode::CommonValidationError,
                    )
                })?;
                self.check_school_membership(admin_id, school_id).await?;
                self.check_city_manager_access(admin_id, school_id, cid).await?;
                // Проверяем, что инструктор привязан к городу управляющего
                self.check_instructor_in_city(instructor_id, cid).await?;
            }
            _ => {
                return Err(AppError::forbidden(
                    "Недостаточно прав для обновления инструктора.".to_string(),
                    ErrorCode::AdminInsufficientPermissions,
                ));
            }
        }

        // Проверяем, что инструктор принадлежит школе
          let belongs_to_school: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM user_schools
                WHERE user_id = $1 AND school_id = $2
            )
            "#
          )
          .bind(instructor_id)
          .bind(school_id)
          .fetch_one(&self.pool)
          .await?;

        if !belongs_to_school {
            return Err(AppError::forbidden("Инструктор не принадлежит этой школе".to_string(), ErrorCode::AdminInsufficientPermissions));
        }

        // Обновляем автомобиль, если указано
        if req.vehicle_make.is_some() || req.vehicle_model.is_some() || 
           req.vehicle_year.is_some() || req.vehicle_plate.is_some() || req.gearbox.is_some() {
            
            if let Some(ref make) = req.vehicle_make {
                validate_vehicle_make(make)?;
            }
            if let Some(ref model) = req.vehicle_model {
                validate_vehicle_model(model)?;
            }
            if let Some(ref plate) = req.vehicle_plate {
                validate_vehicle_plate(plate)?;
            }

            let gearbox_opt = req.gearbox.map(|g| g as crate::models::user::GearboxType);
            sqlx::query(
                r#"
                UPDATE vehicles
                SET 
                    make = COALESCE($1, make),
                    model = COALESCE($2, model),
                    year = COALESCE($3, year),
                    plate = COALESCE($4, plate),
                    gearbox = COALESCE($5, gearbox),
                    updated_at = NOW()
                WHERE instructor_id = $6 AND is_default = true
                "#
            )
            .bind(req.vehicle_make.as_deref())
            .bind(req.vehicle_model.as_deref())
            .bind(req.vehicle_year)
            .bind(req.vehicle_plate.as_deref())
            .bind(gearbox_opt)
            .bind(instructor_id)
            .execute(&self.pool)
            .await?;
        }

        // Обновляем настройки, если указано
        if req.lesson_duration_minutes.is_some() || req.break_duration_minutes.is_some() ||
           req.base_price_at.is_some() || req.base_price_mt.is_some() {
            
            sqlx::query(
                r#"
                UPDATE instructor_settings
                SET 
                    lesson_duration_minutes = COALESCE($1, lesson_duration_minutes),
                    break_duration_minutes = COALESCE($2, break_duration_minutes),
                    base_price_at = COALESCE($3, base_price_at),
                    base_price_mt = COALESCE($4, base_price_mt),
                    updated_at = NOW()
                WHERE instructor_id = $5
                "#
            )
            .bind(req.lesson_duration_minutes)
            .bind(req.break_duration_minutes)
            .bind(req.base_price_at)
            .bind(req.base_price_mt)
            .bind(instructor_id)
            .execute(&self.pool)
            .await?;
        }

        Ok(())
    }

    /// Создает пакет
    pub async fn create_package(
        &self,
        admin_id: Uuid,
        admin_role: UserRole,
        school_id: Uuid,
        city_id: Option<Uuid>,
        req: CreatePackageRequest,
    ) -> Result<Uuid, AppError> {
        // Проверяем доступ
        match admin_role {
            UserRole::SchoolAdmin => {
                self.check_school_admin_access(admin_id, school_id).await?;
            }
            UserRole::CityManager => {
                let cid = city_id.ok_or_else(|| {
                    AppError::validation(
                        "Для управляющего по городу необходимо указать city_id.".to_string(),
                        ErrorCode::CommonValidationError,
                    )
                })?;
                self.check_school_membership(admin_id, school_id).await?;
                self.check_city_manager_access(admin_id, school_id, cid).await?;
                // Проверяем, что город связан со школой
                self.check_city_belongs_to_school(school_id, cid).await?;
            }
            _ => {
                return Err(AppError::forbidden(
                    "Недостаточно прав для создания пакета.".to_string(),
                    ErrorCode::AdminInsufficientPermissions,
                ));
            }
        }

        // Валидация
        validate_package_name(&req.name)?;
        validate_lessons_count(req.lessons_count)?;
        validate_valid_days(req.valid_days)?;
        validate_price(&req.price)?;

        let max_booking_days = req.max_booking_days.unwrap_or(365);

        let gearbox_value: crate::models::user::GearboxType = req.gearbox;
        let package_id = sqlx::query_scalar::<_, uuid::Uuid>(
            r#"
            INSERT INTO packages (
                school_id, name, lessons_count, valid_days, price, gearbox, max_booking_days
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7)
            RETURNING id
            "#
        )
        .bind(school_id)
        .bind(&req.name)
        .bind(req.lessons_count)
        .bind(req.valid_days)
        .bind(req.price)
        .bind(gearbox_value)
        .bind(max_booking_days)
        .fetch_one(&self.pool)
        .await?;

        Ok(package_id)
    }

    /// Обновляет пакет
    pub async fn update_package(
        &self,
        admin_id: Uuid,
        admin_role: UserRole,
        school_id: Uuid,
        package_id: Uuid,
        city_id: Option<Uuid>,
        req: UpdatePackageRequest,
    ) -> Result<(), AppError> {
        // Проверяем доступ
        match admin_role {
            UserRole::SchoolAdmin => {
                self.check_school_admin_access(admin_id, school_id).await?;
            }
            UserRole::CityManager => {
                let cid = city_id.ok_or_else(|| {
                    AppError::validation(
                        "Для управляющего по городу необходимо указать city_id.".to_string(),
                        ErrorCode::CommonValidationError,
                    )
                })?;
                self.check_school_membership(admin_id, school_id).await?;
                self.check_city_manager_access(admin_id, school_id, cid).await?;
                // Проверяем, что город связан со школой
                self.check_city_belongs_to_school(school_id, cid).await?;
            }
            _ => {
                return Err(AppError::forbidden(
                    "Недостаточно прав для обновления пакета.".to_string(),
                    ErrorCode::AdminInsufficientPermissions,
                ));
            }
        }

        // Проверяем, что пакет принадлежит школе
        let belongs_to_school: bool = sqlx::query_scalar(
            "SELECT EXISTS(SELECT 1 FROM packages WHERE id = $1 AND school_id = $2)"
        )
        .bind(package_id)
        .bind(school_id)
        .fetch_one(&self.pool)
        .await?;

        if !belongs_to_school {
            return Err(AppError::forbidden("Пакет не принадлежит этой школе".to_string(), ErrorCode::AdminInsufficientPermissions));
        }

        // Валидация
        if let Some(ref name) = req.name {
            validate_package_name(name)?;
        }
        if let Some(count) = req.lessons_count {
            validate_lessons_count(count)?;
        }
        if let Some(days) = req.valid_days {
            validate_valid_days(days)?;
        }
        if let Some(ref price) = req.price {
            validate_price(price)?;
        }

        sqlx::query(
            r#"
            UPDATE packages
            SET 
                name = COALESCE($1, name),
                lessons_count = COALESCE($2, lessons_count),
                valid_days = COALESCE($3, valid_days),
                price = COALESCE($4, price),
                max_booking_days = COALESCE($5, max_booking_days),
                is_active = COALESCE($6, is_active),
                updated_at = NOW()
            WHERE id = $7
            "#
        )
        .bind(&req.name)
        .bind(req.lessons_count)
        .bind(req.valid_days)
        .bind(req.price)
        .bind(req.max_booking_days)
        .bind(req.is_active)
        .bind(package_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }

    /// Создает админа автошколы (повышает роль существующего пользователя)
    pub async fn create_school_admin(
        &self,
        admin_id: Uuid,
        school_id: Uuid,
        phone: String,
        email: String,
        city_ids: Vec<Uuid>,
    ) -> Result<Uuid, AppError> {
        // Проверяем доступ
        self.check_school_admin_access(admin_id, school_id).await?;

        // Валидация
        let normalized_phone = validate_phone(&phone)?;
        validate_email(&email)?;

        // Поиск пользователя по телефону или email
        let user = self.find_user_by_phone_or_email(&normalized_phone, &email).await?;

        let user = user.ok_or_else(|| {
            AppError::not_found(
                "Пользователь с таким телефоном или email не найден. Пользователь должен быть зарегистрирован в системе.".to_string(),
                ErrorCode::AdminUserNotFound,
            )
        })?;

        // Проверяем совпадение phone и email
        if user.phone != normalized_phone {
            return Err(AppError::conflict(
                "Номер телефона не совпадает с номером пользователя в системе. Проверьте данные.".to_string(),
                ErrorCode::CommonValidationError,
            ));
        }

        if let Some(ref user_email) = user.email {
            if user_email != &email {
                return Err(AppError::conflict(
                    "Email не совпадает с email пользователя в системе. Проверьте данные.".to_string(),
                    ErrorCode::CommonValidationError,
                ));
            }
        }

        // Проверяем возможность повышения роли
        self.can_promote_to_role(user.id, UserRole::SchoolAdmin).await?;

        let mut tx = self.pool.begin().await?;

        // Обновляем роль до school_admin и email если изменился
        sqlx::query(
            r#"
            UPDATE users
            SET role = 'school_admin',
                email = $1,
                updated_at = NOW()
            WHERE id = $2
            "#
        )
        .bind(&email)
        .bind(user.id)
        .execute(&mut *tx)
        .await?;

        let user_id = user.id;

        // Связываем с школой
        sqlx::query(
            r#"
            INSERT INTO user_schools (user_id, school_id, is_primary)
            VALUES ($1, $2, false)
            "#
        )
        .bind(user_id)
        .bind(school_id)
        .execute(&mut *tx)
        .await?;

        // Связываем с городами через школу
        // (Админ может работать только в городах, где есть школа)
        for city_id in city_ids {
            // Проверяем, что город связан со школой
            let city_linked: bool = sqlx::query_scalar(
                "SELECT EXISTS(SELECT 1 FROM school_cities WHERE school_id = $1 AND city_id = $2)"
            )
            .bind(school_id)
            .bind(city_id)
            .fetch_one(&mut *tx)
            .await?;

            if !city_linked {
                return Err(AppError::validation(
                    "Город не связан с этой автошколой. Сначала добавьте город в список городов автошколы.".to_string(),
                    ErrorCode::AdminCityNotFound
                ));
            }
        }

        tx.commit().await?;

        // Создаем приветственное уведомление для админа автошколы
        use crate::services::notification::in_memory::InMemoryNotificationService;
        let notification_service = InMemoryNotificationService::new(self.pool.clone());
        if let Err(e) = notification_service
            .create_notification(
                user_id,
                "Добро пожаловать в MyDriving!".to_string(),
                format!("Вы были добавлены как администратор автошколы. Здесь вы сможете управлять инструкторами, пакетами и отслеживать статистику."),
                "welcome",
                None,
            )
            .await
        {
            tracing::warn!("Ошибка создания приветственного уведомления для админа автошколы {}: {:?}", user_id, e);
        } else {
            tracing::debug!("Приветственное уведомление создано для админа автошколы: user_id={}", user_id);
        }

        Ok(user_id)
    }

    /// Возвращает пакеты школы (для админа школы)
    pub async fn get_school_packages(
        &self,
        admin_id: Uuid,
        school_id: Uuid,
    ) -> Result<Vec<crate::models::package::Package>, AppError> {
        // Проверяем доступ
        self.check_school_membership(admin_id, school_id).await?;

        use crate::models::package::PackageRow;
        let packages: Vec<PackageRow> = sqlx::query_as::<_, PackageRow>(
            r#"
            SELECT 
                id, school_id, name, lessons_count, valid_days,
                price, gearbox, max_booking_days, is_active, created_at, updated_at
            FROM packages
            WHERE school_id = $1
            ORDER BY created_at DESC
            "#
        )
        .bind(school_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(packages.into_iter().map(|p| p.into()).collect())
    }

    /// Возвращает инструкторов школы (для админа школы)
    pub async fn get_school_instructors(
        &self,
        user_id: Uuid,
        school_id: Uuid,
        city_filter: Option<Uuid>,
    ) -> Result<Vec<crate::models::user::User>, AppError> {
        // Проверяем принадлежность к школе
        self.check_school_membership(user_id, school_id).await?;

        let instructors = if let Some(city_id) = city_filter {
            sqlx::query_as::<_, crate::models::user::User>(
                r#"
                SELECT DISTINCT
                    u.id, u.phone, u.email, u.password_hash, u.first_name, u.last_name,
                    u.middle_name, u.iin, u.avatar_url, u.role, u.is_active, u.created_at, u.updated_at
                FROM users u
                INNER JOIN user_schools us ON us.user_id = u.id AND us.school_id = $1
                INNER JOIN instructor_locations il ON il.instructor_id = u.id
                INNER JOIN locations l ON l.id = il.location_id
                WHERE u.role = 'instructor' AND l.city_id = $2
                ORDER BY u.created_at DESC
                "#
            )
            .bind(school_id)
            .bind(city_id)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query_as::<_, crate::models::user::User>(
                r#"
                SELECT 
                    u.id, u.phone, u.email, u.password_hash, u.first_name, u.last_name,
                    u.middle_name, u.iin, u.avatar_url, u.role, u.is_active, u.created_at, u.updated_at
                FROM users u
                INNER JOIN user_schools us ON us.user_id = u.id
                WHERE us.school_id = $1 AND u.role = 'instructor'
                ORDER BY u.created_at DESC
                "#
            )
            .bind(school_id)
            .fetch_all(&self.pool)
            .await?
        };

        Ok(instructors)
    }

    /// Возвращает список школ, к которым привязан админ школы
    pub async fn get_admin_schools(&self, admin_id: Uuid) -> Result<Vec<crate::models::school::School>, AppError> {
        use crate::models::school::School;
        let schools: Vec<School> = sqlx::query_as::<_, School>(
            r#"
            SELECT 
                s.id, s.name, s.bin, s.phone, s.logo_url, s.is_active, s.created_at, s.updated_at
            FROM schools s
            INNER JOIN user_schools us ON us.school_id = s.id
            WHERE us.user_id = $1
            ORDER BY s.name ASC
            "#
        )
        .bind(admin_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(schools)
    }

    /// Назначает city_manager для города автошколы
    pub async fn create_city_manager(
        &self,
        caller_id: Uuid,
        role: UserRole,
        school_id: Uuid,
        city_id: Uuid,
        phone: String,
        email: String,
    ) -> Result<Uuid, AppError> {
        if role != UserRole::SchoolAdmin {
            return Err(AppError::forbidden(
                "Только администратор автошколы может назначать управляющих по городам.".to_string(),
                ErrorCode::AdminInsufficientPermissions,
            ));
        }

        self.check_school_admin_access(caller_id, school_id).await?;
        self.check_city_belongs_to_school(school_id, city_id).await?;

        // Валидация
        let normalized_phone = validate_phone(&phone)?;
        validate_email(&email)?;

        // Поиск пользователя по телефону или email
        let user = self.find_user_by_phone_or_email(&normalized_phone, &email).await?;

        let user = user.ok_or_else(|| {
            AppError::not_found(
                "Пользователь с таким телефоном или email не найден. Пользователь должен быть зарегистрирован в системе.".to_string(),
                ErrorCode::AdminUserNotFound,
            )
        })?;

        // Проверяем совпадение phone и email
        if user.phone != normalized_phone {
            return Err(AppError::conflict(
                "Номер телефона не совпадает с номером пользователя в системе. Проверьте данные.".to_string(),
                ErrorCode::CommonValidationError,
            ));
        }

        if let Some(ref user_email) = user.email {
            if user_email != &email {
                return Err(AppError::conflict(
                    "Email не совпадает с email пользователя в системе. Проверьте данные.".to_string(),
                    ErrorCode::CommonValidationError,
                ));
            }
        }

        // Проверяем возможность повышения роли
        self.can_promote_to_role(user.id, UserRole::CityManager).await?;

        // Проверяем конфликт со школой
        self.check_user_school_conflict(user.id, school_id, UserRole::CityManager).await?;

        let mut tx = self.pool.begin().await?;

        // Обновляем роль пользователя на city_manager и email если изменился
        sqlx::query(
            r#"
            UPDATE users
            SET role = 'city_manager',
                email = $1,
                updated_at = NOW()
            WHERE id = $2
            "#
        )
        .bind(&email)
        .bind(user.id)
        .execute(&mut *tx)
        .await?;

        let user_id = user.id;

        sqlx::query(
            r#"
            INSERT INTO user_schools (user_id, school_id, is_primary)
            VALUES ($1, $2, false)
            ON CONFLICT (user_id, school_id) DO NOTHING
            "#,
        )
        .bind(user_id)
        .bind(school_id)
        .execute(&mut *tx)
        .await?;

        sqlx::query(
            r#"
            INSERT INTO school_city_admins (user_id, school_id, city_id)
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id, school_id, city_id) DO NOTHING
            "#
        )
        .bind(user_id)
        .bind(school_id)
        .bind(city_id)
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;

        // Логирование для аудита (продакшен)
        use tracing::info;
        let caller_name: Option<String> = sqlx::query_scalar(
            "SELECT CONCAT(first_name, ' ', last_name) FROM users WHERE id = $1"
        )
        .bind(caller_id)
        .fetch_optional(&self.pool)
        .await
        .unwrap_or(None);
        
        let school_name: Option<String> = sqlx::query_scalar(
            "SELECT name FROM schools WHERE id = $1"
        )
        .bind(school_id)
        .fetch_optional(&self.pool)
        .await
        .unwrap_or(None);
        
        let city_name: Option<String> = sqlx::query_scalar(
            "SELECT name_ru FROM cities WHERE id = $1"
        )
        .bind(city_id)
        .fetch_optional(&self.pool)
        .await
        .unwrap_or(None);

        info!(
            "✅ City Manager создан: user_id={}, phone={}, email={}, school_id={} ({}), city_id={} ({}), создатель={} ({}), роль_создателя={:?}",
            user_id,
            normalized_phone,
            email,
            school_id,
            school_name.as_deref().unwrap_or("unknown"),
            city_id,
            city_name.as_deref().unwrap_or("unknown"),
            caller_id,
            caller_name.as_deref().unwrap_or("unknown"),
            role
        );

        Ok(user_id)
    }

    /// Назначает school_manager (менеджера) по городу школы
    pub async fn create_school_manager(
        &self,
        caller_id: Uuid,
        caller_role: UserRole,
        school_id: Uuid,
        city_id: Uuid,
        phone: String,
        email: String,
    ) -> Result<Uuid, AppError> {
        match caller_role {
            UserRole::SchoolAdmin => {
                self.check_school_admin_access(caller_id, school_id).await?;
            }
            UserRole::CityManager => {
                self.check_school_membership(caller_id, school_id).await?;
                self.check_city_belongs_to_school(school_id, city_id).await?;
                let bound: bool = sqlx::query_scalar(
                    "SELECT EXISTS(SELECT 1 FROM school_city_admins WHERE user_id = $1 AND school_id = $2 AND city_id = $3)"
                )
                .bind(caller_id)
                .bind(school_id)
                .bind(city_id)
                .fetch_one(&self.pool)
                .await?;
                if !bound {
                    return Err(AppError::forbidden("Нет доступа к этому городу".to_string(), ErrorCode::AdminInsufficientPermissions));
                }
            }
            _ => {
                return Err(AppError::forbidden(
                    "Недостаточно прав для создания менеджера".to_string(),
                    ErrorCode::AdminInsufficientPermissions,
                ));
            }
        }

        // Валидация
        let normalized_phone = validate_phone(&phone)?;
        validate_email(&email)?;

        // Поиск пользователя по телефону или email
        let user = self.find_user_by_phone_or_email(&normalized_phone, &email).await?;

        let user = user.ok_or_else(|| {
            AppError::not_found(
                "Пользователь с таким телефоном или email не найден. Пользователь должен быть зарегистрирован в системе.".to_string(),
                ErrorCode::AdminUserNotFound,
            )
        })?;

        // Проверяем совпадение phone и email
        if user.phone != normalized_phone {
            return Err(AppError::conflict(
                "Номер телефона не совпадает с номером пользователя в системе. Проверьте данные.".to_string(),
                ErrorCode::CommonValidationError,
            ));
        }

        if let Some(ref user_email) = user.email {
            if user_email != &email {
                return Err(AppError::conflict(
                    "Email не совпадает с email пользователя в системе. Проверьте данные.".to_string(),
                    ErrorCode::CommonValidationError,
                ));
            }
        }

        // Проверяем возможность повышения роли
        self.can_promote_to_role(user.id, UserRole::SchoolManager).await?;

        // Проверяем конфликт со школой
        self.check_user_school_conflict(user.id, school_id, UserRole::SchoolManager).await?;

        let mut tx = self.pool.begin().await?;

        // Обновляем роль пользователя на school_manager и email если изменился
        sqlx::query(
            r#"
            UPDATE users
            SET role = 'school_manager',
                email = $1,
                updated_at = NOW()
            WHERE id = $2
            "#
        )
        .bind(&email)
        .bind(user.id)
        .execute(&mut *tx)
        .await?;

        let user_id = user.id;

        sqlx::query(
            r#"
            INSERT INTO user_schools (user_id, school_id, is_primary)
            VALUES ($1, $2, false)
            ON CONFLICT (user_id, school_id) DO NOTHING
            "#
        )
        .bind(user_id)
        .bind(school_id)
        .execute(&mut *tx)
        .await?;

        sqlx::query(
            r#"
            INSERT INTO school_city_managers (user_id, school_id, city_id)
            VALUES ($1, $2, $3)
            ON CONFLICT (user_id, school_id, city_id) DO NOTHING
            "#
        )
        .bind(user_id)
        .bind(school_id)
        .bind(city_id)
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;

        // Логирование для аудита (продакшен)
        use tracing::info;
        let caller_name: Option<String> = sqlx::query_scalar(
            "SELECT CONCAT(first_name, ' ', last_name) FROM users WHERE id = $1"
        )
        .bind(caller_id)
        .fetch_optional(&self.pool)
        .await
        .unwrap_or(None);
        
        let school_name: Option<String> = sqlx::query_scalar(
            "SELECT name FROM schools WHERE id = $1"
        )
        .bind(school_id)
        .fetch_optional(&self.pool)
        .await
        .unwrap_or(None);
        
        let city_name: Option<String> = sqlx::query_scalar(
            "SELECT name_ru FROM cities WHERE id = $1"
        )
        .bind(city_id)
        .fetch_optional(&self.pool)
        .await
        .unwrap_or(None);

        info!(
            "✅ School Manager создан: user_id={}, phone={}, email={}, school_id={} ({}), city_id={} ({}), создатель={} ({}), роль_создателя={:?}",
            user_id,
            normalized_phone,
            email,
            school_id,
            school_name.as_deref().unwrap_or("unknown"),
            city_id,
            city_name.as_deref().unwrap_or("unknown"),
            caller_id,
            caller_name.as_deref().unwrap_or("unknown"),
            caller_role
        );

        Ok(user_id)
    }

    pub async fn list_city_managers(
        &self,
        requester_id: Uuid,
        requester_role: UserRole,
        school_id: Uuid,
        city_id: Option<Uuid>,
    ) -> Result<Vec<crate::models::user::User>, AppError> {
        match requester_role {
            UserRole::SchoolAdmin => self.check_school_admin_access(requester_id, school_id).await?,
            UserRole::TechAdmin | UserRole::SystemAdmin => {}
            _ => return Err(AppError::forbidden("Недостаточно прав".to_string(), ErrorCode::AdminInsufficientPermissions)),
        }

        // Для продакшена возвращаем расширенную информацию с городом и датой назначения
        let managers = if let Some(cid) = city_id {
            sqlx::query_as::<_, crate::models::user::User>(
                r#"
                SELECT u.id, u.phone, u.email, u.password_hash, u.first_name, u.last_name,
                       u.middle_name, u.iin, u.avatar_url, u.role, u.is_active, u.created_at, u.updated_at
                FROM users u
                INNER JOIN school_city_admins sca ON sca.user_id = u.id
                WHERE sca.school_id = $1 AND sca.city_id = $2
                ORDER BY sca.created_at DESC
                "#
            )
            .bind(school_id)
            .bind(cid)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query_as::<_, crate::models::user::User>(
                r#"
                SELECT u.id, u.phone, u.email, u.password_hash, u.first_name, u.last_name,
                       u.middle_name, u.iin, u.avatar_url, u.role, u.is_active, u.created_at, u.updated_at
                FROM users u
                INNER JOIN school_city_admins sca ON sca.user_id = u.id
                WHERE sca.school_id = $1
                ORDER BY sca.created_at DESC
                "#
            )
            .bind(school_id)
            .fetch_all(&self.pool)
            .await?
        };

        // Логирование для аудита (продакшен)
        use tracing::debug;
        debug!(
            "📋 City Managers запрошены: requester_id={}, requester_role={:?}, school_id={}, city_id={:?}, найдено={}",
            requester_id, requester_role, school_id, city_id, managers.len()
        );

        Ok(managers)
    }

    pub async fn list_school_managers(
        &self,
        requester_id: Uuid,
        requester_role: UserRole,
        school_id: Uuid,
        city_id: Option<Uuid>,
    ) -> Result<Vec<crate::models::user::User>, AppError> {
        match requester_role {
            UserRole::SchoolAdmin => self.check_school_admin_access(requester_id, school_id).await?,
            UserRole::CityManager => {
                self.check_school_membership(requester_id, school_id).await?;
                if let Some(cid) = city_id {
                    self.check_city_belongs_to_school(school_id, cid).await?;
                    let bound: bool = sqlx::query_scalar(
                        "SELECT EXISTS(SELECT 1 FROM school_city_admins WHERE user_id = $1 AND school_id = $2 AND city_id = $3)"
                    )
                    .bind(requester_id)
                    .bind(school_id)
                    .bind(cid)
                    .fetch_one(&self.pool)
                    .await?;
                    if !bound {
                        return Err(AppError::forbidden("Нет доступа к этому городу".to_string(), ErrorCode::AdminInsufficientPermissions));
                    }
                }
            }
            UserRole::TechAdmin | UserRole::SystemAdmin => {}
            _ => return Err(AppError::forbidden("Недостаточно прав".to_string(), ErrorCode::AdminInsufficientPermissions)),
        }

        // Для продакшена возвращаем расширенную информацию с городом и датой назначения
        let managers = if let Some(cid) = city_id {
            sqlx::query_as::<_, crate::models::user::User>(
                r#"
                SELECT u.id, u.phone, u.email, u.password_hash, u.first_name, u.last_name,
                       u.middle_name, u.iin, u.avatar_url, u.role, u.is_active, u.created_at, u.updated_at
                FROM users u
                INNER JOIN school_city_managers scm ON scm.user_id = u.id
                WHERE scm.school_id = $1 AND scm.city_id = $2
                ORDER BY scm.created_at DESC
                "#
            )
            .bind(school_id)
            .bind(cid)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query_as::<_, crate::models::user::User>(
                r#"
                SELECT u.id, u.phone, u.email, u.password_hash, u.first_name, u.last_name,
                       u.middle_name, u.iin, u.avatar_url, u.role, u.is_active, u.created_at, u.updated_at
                FROM users u
                INNER JOIN school_city_managers scm ON scm.user_id = u.id
                WHERE scm.school_id = $1
                ORDER BY scm.created_at DESC
                "#
            )
            .bind(school_id)
            .fetch_all(&self.pool)
            .await?
        };

        // Логирование для аудита (продакшен)
        use tracing::debug;
        debug!(
            "📋 School Managers запрошены: requester_id={}, requester_role={:?}, school_id={}, city_id={:?}, найдено={}",
            requester_id, requester_role, school_id, city_id, managers.len()
        );

        Ok(managers)
    }

    /// Статистика по занятиям инструктора (read-only)
    pub async fn get_instructor_stats(
        &self,
        requester_id: Uuid,
        requester_role: UserRole,
        school_id: Uuid,
        instructor_id: Uuid,
        city_id: Option<Uuid>,
    ) -> Result<serde_json::Value, AppError> {
        // Доступ: school_admin любое; city_manager/school_manager только свои города; system/tech admin — любое
        match requester_role {
            UserRole::SchoolAdmin => self.check_school_admin_access(requester_id, school_id).await?,
            UserRole::CityManager => {
                self.check_school_membership(requester_id, school_id).await?;
                if let Some(cid) = city_id {
                    self.check_city_belongs_to_school(school_id, cid).await?;
                    let bound: bool = sqlx::query_scalar(
                        "SELECT EXISTS(SELECT 1 FROM school_city_admins WHERE user_id = $1 AND school_id = $2 AND city_id = $3)"
                    )
                    .bind(requester_id)
                    .bind(school_id)
                    .bind(cid)
                    .fetch_one(&self.pool)
                    .await?;
                    if !bound {
                        return Err(AppError::forbidden("Нет доступа к этому городу".to_string(), ErrorCode::AdminInsufficientPermissions));
                    }
                }
            }
            UserRole::SchoolManager => {
                self.check_school_membership(requester_id, school_id).await?;
                if let Some(cid) = city_id {
                    let bound: bool = sqlx::query_scalar(
                        "SELECT EXISTS(SELECT 1 FROM school_city_managers WHERE user_id = $1 AND school_id = $2 AND city_id = $3)"
                    )
                    .bind(requester_id)
                    .bind(school_id)
                    .bind(cid)
                    .fetch_one(&self.pool)
                    .await?;
                    if !bound {
                        return Err(AppError::forbidden("Нет доступа к этому городу".to_string(), ErrorCode::AdminInsufficientPermissions));
                    }
                } else {
                    return Err(AppError::validation("Укажите city_id для менеджера.".to_string(), ErrorCode::CommonValidationError));
                }
            }
            UserRole::TechAdmin | UserRole::SystemAdmin => {}
            _ => return Err(AppError::forbidden("Недостаточно прав".to_string(), ErrorCode::AdminInsufficientPermissions)),
        }

        let stats = sqlx::query!(
            r#"
            SELECT
                SUM((b.start_time::date = CURRENT_DATE)::int) as today,
                SUM((b.start_time::date = CURRENT_DATE + INTERVAL '1 day')::int) as tomorrow,
                SUM((b.start_time::date = CURRENT_DATE - INTERVAL '1 day')::int) as yesterday,
                AVG(b.rating) as avg_rating
            FROM bookings b
            INNER JOIN locations l ON l.id = b.location_id
            WHERE b.instructor_id = $1
              AND b.school_id = $2
              AND ($3::uuid IS NULL OR l.city_id = $3)
              AND b.status IN ('pending','confirmed','reschedule_pending','completed')
            "#,
            instructor_id,
            school_id,
            city_id
        )
        .fetch_one(&self.pool)
        .await?;

        let today = stats.today.unwrap_or(0);
        let tomorrow = stats.tomorrow.unwrap_or(0);
        let yesterday = stats.yesterday.unwrap_or(0);
        let avg_rating = stats.avg_rating.and_then(|d| d.to_f64());

        Ok(serde_json::json!({
            "today": today,
            "tomorrow": tomorrow,
            "yesterday": yesterday,
            "avg_rating": avg_rating
        }))
    }

    /// Поиск пользователя по телефону или email
    pub async fn find_user_by_phone_or_email(
        &self,
        phone: &str,
        email: &str,
    ) -> Result<Option<User>, AppError> {
        let user = sqlx::query_as::<_, User>(
            r#"
            SELECT id, phone, email, password_hash, first_name, last_name,
                   middle_name, iin, avatar_url, role, is_active, created_at, updated_at
            FROM users
            WHERE phone = $1 OR email = $2
            LIMIT 1
            "#
        )
        .bind(phone)
        .bind(email)
        .fetch_optional(&self.pool)
        .await?;

        Ok(user)
    }

    /// Проверка конфликта пользователя со школой
    pub async fn check_user_school_conflict(
        &self,
        user_id: Uuid,
        school_id: Uuid,
        role: UserRole,
    ) -> Result<(), AppError> {
        match role {
            UserRole::Instructor => {
                // Проверяем, не привязан ли инструктор к другой школе
                let other_school_id: Option<Uuid> = sqlx::query_scalar(
                    "SELECT school_id FROM user_schools WHERE user_id = $1 AND school_id != $2 LIMIT 1"
                )
                .bind(user_id)
                .bind(school_id)
                .fetch_optional(&self.pool)
                .await?;

                if let Some(other_school) = other_school_id {
                    let school_name: Option<String> = sqlx::query_scalar(
                        "SELECT name FROM schools WHERE id = $1"
                    )
                    .bind(other_school)
                    .fetch_optional(&self.pool)
                    .await?;

                    let school_name_str = school_name.unwrap_or_else(|| "другой автошколе".to_string());
                    return Err(AppError::conflict(
                        format!("Пользователь уже привязан к другой автошколе ({}). Инструктор может работать только в одной автошколе.", school_name_str),
                        ErrorCode::AdminUserAlreadyInAnotherSchool,
                    ));
                }
            }
            UserRole::CityManager => {
                // Проверяем, не привязан ли управляющий к другой школе
                let other_school_id: Option<Uuid> = sqlx::query_scalar(
                    "SELECT DISTINCT school_id FROM school_city_admins WHERE user_id = $1 AND school_id != $2 LIMIT 1"
                )
                .bind(user_id)
                .bind(school_id)
                .fetch_optional(&self.pool)
                .await?;

                if let Some(other_school) = other_school_id {
                    let school_name: Option<String> = sqlx::query_scalar(
                        "SELECT name FROM schools WHERE id = $1"
                    )
                    .bind(other_school)
                    .fetch_optional(&self.pool)
                    .await?;

                    let school_name_str = school_name.unwrap_or_else(|| "другой автошколе".to_string());
                    return Err(AppError::conflict(
                        format!("Пользователь уже привязан к другой автошколе ({}). Невозможно назначить в эту школу.", school_name_str),
                        ErrorCode::AdminUserAlreadyInAnotherSchool,
                    ));
                }
            }
            UserRole::SchoolManager => {
                // Проверяем, не привязан ли менеджер к другой школе
                let other_school_id: Option<Uuid> = sqlx::query_scalar(
                    "SELECT DISTINCT school_id FROM school_city_managers WHERE user_id = $1 AND school_id != $2 LIMIT 1"
                )
                .bind(user_id)
                .bind(school_id)
                .fetch_optional(&self.pool)
                .await?;

                if let Some(other_school) = other_school_id {
                    let school_name: Option<String> = sqlx::query_scalar(
                        "SELECT name FROM schools WHERE id = $1"
                    )
                    .bind(other_school)
                    .fetch_optional(&self.pool)
                    .await?;

                    let school_name_str = school_name.unwrap_or_else(|| "другой автошколе".to_string());
                    return Err(AppError::conflict(
                        format!("Пользователь уже привязан к другой автошколе ({}). Невозможно назначить в эту школу.", school_name_str),
                        ErrorCode::AdminUserAlreadyInAnotherSchool,
                    ));
                }
            }
            _ => {
                // Для других ролей проверка не требуется
            }
        }

        Ok(())
    }

    /// Проверка возможности повышения роли пользователя
    pub async fn can_promote_to_role(
        &self,
        user_id: Uuid,
        target_role: UserRole,
    ) -> Result<bool, AppError> {
        let user: Option<User> = sqlx::query_as::<_, User>(
            r#"
            SELECT id, phone, email, password_hash, first_name, last_name,
                   middle_name, iin, avatar_url, role, is_active, created_at, updated_at
            FROM users
            WHERE id = $1
            "#
        )
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await?;

        let user = user.ok_or_else(|| {
            AppError::not_found(
                "Пользователь не найден".to_string(),
                ErrorCode::AdminUserNotFound,
            )
        })?;

        // Student может быть повышен до любой роли
        if user.role == UserRole::Student {
            return Ok(true);
        }

        // Если пользователь уже имеет эту роль - нельзя повысить повторно
        if user.role == target_role {
            return Err(AppError::conflict(
                format!("Пользователь уже имеет роль {}", format_role_name(&target_role)),
                ErrorCode::AdminUserAlreadyHasRole,
            ));
        }

        // Если пользователь уже system_admin или tech_admin - нельзя понизить
        if user.role == UserRole::SystemAdmin || user.role == UserRole::TechAdmin {
            return Err(AppError::conflict(
                format!("Пользователь уже имеет роль {}. Невозможно изменить роль.", format_role_name(&user.role)),
                ErrorCode::AdminCannotPromoteRole,
            ));
        }

        Ok(true)
    }
}

/// Форматирование названия роли для сообщений об ошибках
fn format_role_name(role: &UserRole) -> &str {
    match role {
        UserRole::Student => "курсант",
        UserRole::Instructor => "инструктор",
        UserRole::SchoolAdmin => "администратор автошколы",
        UserRole::SystemAdmin => "системный администратор",
        UserRole::TechAdmin => "технический администратор",
        UserRole::CityManager => "управляющий по городам",
        UserRole::SchoolManager => "менеджер",
    }
}

