use sqlx::PgPool;
use uuid::Uuid;

use crate::models::school::{School, CreateSchoolRequest};
use crate::models::city::City;
use crate::models::location::{Location, CreateLocationRequest};
use crate::models::user::{User, UserRole};
use crate::utils::errors::{AppError, ErrorCode};
use crate::validators::school::{validate_school_name, validate_bin, validate_school_phone};
use crate::validators::user::validate_iin;

pub struct SystemAdminService {
    pool: PgPool,
}

impl SystemAdminService {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Создает автошколу и назначает school_admin (существующий пользователь)
    pub async fn create_school(
        &self,
        _admin_id: Uuid,
        req: CreateSchoolRequest,
    ) -> Result<School, AppError> {
        // Валидация
        validate_school_name(&req.name)?;
        if let Some(ref bin) = req.bin {
            validate_bin(bin)?;
        }
        let normalized_phone = validate_school_phone(&req.phone)?;
        let normalized_admin_phone = validate_school_phone(&req.admin_phone)?;
        let normalized_admin_iin = validate_iin(&req.admin_iin)?;

        // Проверяем существование городов
        let cities_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM cities WHERE id = ANY($1)"
        )
        .bind(&req.city_ids)
        .fetch_one(&self.pool)
        .await?;
        if cities_count != req.city_ids.len() as i64 {
            return Err(AppError::not_found(
                "Некоторые города не найдены. Проверьте city_ids.".to_string(),
                ErrorCode::AdminCityNotFound,
            ));
        }

        // Проверяем уникальность БИН
        if let Some(ref bin) = req.bin {
            let exists: bool = sqlx::query_scalar(
                "SELECT EXISTS(SELECT 1 FROM schools WHERE bin = $1)"
            )
            .bind(bin)
            .fetch_one(&self.pool)
            .await?;

            if exists {
                return Err(AppError::conflict("Автошкола с таким БИН уже существует".to_string(), ErrorCode::AdminSchoolAlreadyExists));
            }
        }

        // Создаем школу
        let school = sqlx::query_as::<_, School>(
            r#"
            INSERT INTO schools (name, bin, phone, is_active)
            VALUES ($1, $2, $3, false)
            RETURNING 
                id, name, bin, phone, logo_url, is_active, created_at, updated_at
            "#
        )
        .bind(&req.name)
        .bind(req.bin.as_ref())
        .bind(&normalized_phone)
        .fetch_one(&self.pool)
        .await?;

        // Связываем с городами
        for city_id in req.city_ids {
            sqlx::query!(
                "INSERT INTO school_cities (school_id, city_id) VALUES ($1, $2) ON CONFLICT DO NOTHING",
                school.id,
                city_id
            )
            .execute(&self.pool)
            .await?;
        }

        // Назначаем school_admin на созданную школу (пользователь должен существовать)
        let admin_user_id: Option<Uuid> = sqlx::query_scalar(
            "SELECT id FROM users WHERE phone = $1 OR iin = $2"
        )
        .bind(&normalized_admin_phone)
        .bind(&normalized_admin_iin)
        .fetch_optional(&self.pool)
        .await?;

        let admin_user_id = admin_user_id.ok_or_else(|| {
            AppError::not_found(
                "Пользователь для назначения school_admin не найден. Зарегистрируйте пользователя и повторите."
                    .to_string(),
                ErrorCode::AdminSchoolNotFound
            )
        })?;

        // Повышаем роль до school_admin (если ниже)
        sqlx::query!(
            "UPDATE users SET role = 'school_admin', updated_at = NOW() WHERE id = $1",
            admin_user_id
        )
        .execute(&self.pool)
        .await?;

        // Привязываем к школе
        sqlx::query!(
            r#"
            INSERT INTO user_schools (user_id, school_id, is_primary)
            VALUES ($1, $2, true)
            ON CONFLICT (user_id, school_id) DO NOTHING
            "#,
            admin_user_id,
            school.id
        )
        .execute(&self.pool)
        .await?;

        Ok(school)
    }

    /// Создает город с именами и таймзоной
    pub async fn create_city(&self, name_ru: String, name_en: String, name_kz: String, timezone: String) -> Result<City, AppError> {
        if name_ru.is_empty() || name_en.is_empty() || name_kz.is_empty() {
            return Err(AppError::validation(
                "Название города не может быть пустым. Укажите name_ru, name_en и name_kz.".to_string(),
                ErrorCode::CityNameEmpty
            ));
        }

        if timezone.is_empty() {
            return Err(AppError::validation(
                "Таймзона обязательна. Укажите timezone в формате IANA (например, Asia/Almaty).".to_string(),
                ErrorCode::CityNameEmpty
            ));
        }

        let city = sqlx::query_as::<_, City>(
            r#"
            INSERT INTO cities (name_ru, name_en, name_kz, timezone)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (LOWER(name_ru)) DO NOTHING
            RETURNING id, name_ru, name_en, name_kz, timezone, created_at, updated_at
            "#
        )
        .bind(&name_ru)
        .bind(&name_en)
        .bind(&name_kz)
        .bind(&timezone)
        .fetch_optional(&self.pool)
        .await?;

        if let Some(city) = city {
            Ok(city)
        } else {
            sqlx::query_as::<_, City>(
                "SELECT id, name_ru, name_en, name_kz, timezone, created_at, updated_at FROM cities WHERE LOWER(name_ru) = LOWER($1)"
            )
            .bind(&name_ru)
            .fetch_one(&self.pool)
            .await
            .map_err(|_| AppError::internal("Произошла внутренняя ошибка при создании города. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.".to_string(), ErrorCode::InternalDatabaseOperationFailed))
        }
    }

    /// Создает автодром
    pub async fn create_location(&self, req: CreateLocationRequest) -> Result<Location, AppError> {
        if req.name.is_empty() {
            return Err(AppError::validation(
                "Название автодрома не может быть пустым. Введите название автодрома.".to_string(),
                ErrorCode::LocationNameEmpty
            ));
        }

        if req.address.is_empty() {
            return Err(AppError::validation(
                "Адрес не может быть пустым. Введите адрес автодрома.".to_string(),
                ErrorCode::LocationAddressEmpty
            ));
        }

        // Проверяем существование города
        let city_exists: bool = sqlx::query_scalar(
            "SELECT EXISTS(SELECT 1 FROM cities WHERE id = $1)"
        )
        .bind(req.city_id)
        .fetch_one(&self.pool)
        .await?;

        if !city_exists {
            return Err(AppError::not_found(
                "Город не найден. Проверьте city_id.".to_string(),
                ErrorCode::AdminCityNotFound,
            ));
        }

        let location = sqlx::query_as::<_, Location>(
            r#"
            INSERT INTO locations (name, address, city_id)
            VALUES ($1, $2, $3)
            RETURNING id, name, address, city_id, created_at, updated_at
            "#
        )
        .bind(&req.name)
        .bind(&req.address)
        .bind(req.city_id)
        .fetch_one(&self.pool)
        .await?;

        Ok(location)
    }


    /// Создает системного админа (повышает роль существующего пользователя)
    pub async fn create_system_admin(
        &self,
        phone: String,
        email: String,
        iin: String,
    ) -> Result<Uuid, AppError> {
        // Валидация
        use crate::utils::phone::normalize_phone;
        let normalized_phone = normalize_phone(&phone)?;
        
        use crate::validators::user::validate_email;
        validate_email(&email)?;

        // Валидация ИИН
        if iin.trim().is_empty() {
            return Err(AppError::validation(
                "ИИН обязателен для создания системного админа.".to_string(),
                ErrorCode::CommonValidationError,
            ));
        }

        // Поиск пользователя по телефону или email
        let user = self.find_user_by_phone_or_email(&normalized_phone, &email).await?;

        let user = user.ok_or_else(|| {
            AppError::not_found(
                "Пользователь с таким телефоном или email не найден. Пользователь должен быть зарегистрирован в системе.".to_string(),
                ErrorCode::AdminUserNotFound,
            )
        })?;

        // Проверяем, что email совпадает
        if let Some(ref user_email) = user.email {
            if user_email != &email {
                return Err(AppError::conflict(
                    "Email не совпадает с email пользователя в системе. Проверьте данные.".to_string(),
                    ErrorCode::CommonValidationError,
                ));
            }
        }

        // Проверяем, что ИИН совпадает
        if let Some(ref user_iin) = user.iin {
            if user_iin != &iin {
                return Err(AppError::conflict(
                    "ИИН не совпадает с ИИН пользователя в системе. Проверьте данные.".to_string(),
                    ErrorCode::CommonValidationError,
                ));
            }
        } else {
            return Err(AppError::conflict(
                "У пользователя в системе не указан ИИН. Невозможно создать системного админа.".to_string(),
                ErrorCode::CommonValidationError,
            ));
        }

        // Проверяем возможность повышения роли
        self.can_promote_to_role(user.id, UserRole::SystemAdmin).await?;

        // Обновляем роль до system_admin и email если изменился
        sqlx::query(
            r#"
            UPDATE users
            SET role = 'system_admin',
                email = $1,
                updated_at = NOW()
            WHERE id = $2
            "#
        )
        .bind(&email)
        .bind(user.id)
        .execute(&self.pool)
        .await?;

        // Создаем приветственное уведомление для системного админа
        use crate::services::notification::in_memory::InMemoryNotificationService;
        let notification_service = InMemoryNotificationService::new(self.pool.clone());
        if let Err(e) = notification_service
            .create_notification(
                user.id,
                "Добро пожаловать в MyDriving!".to_string(),
                "Вы были добавлены как системный администратор. Здесь вы сможете управлять автошколами, городами и всей системой.".to_string(),
                "welcome",
                None,
            )
            .await
        {
            tracing::warn!("Ошибка создания приветственного уведомления для системного админа {}: {:?}", user.id, e);
        } else {
            tracing::debug!("Приветственное уведомление создано для системного админа: user_id={}", user.id);
        }

        Ok(user.id)
    }

    /// Получение статистики для системного админа
    pub async fn get_statistics(&self) -> Result<serde_json::Value, AppError> {
        // Подсчет школ
        let schools_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM schools"
        )
        .fetch_one(&self.pool)
        .await?;

        // Подсчет инструкторов
        let instructors_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM users WHERE role = 'instructor'"
        )
        .fetch_one(&self.pool)
        .await?;

        // Подсчет менеджеров (city_manager + school_manager)
        let managers_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM users WHERE role IN ('city_manager', 'school_manager')"
        )
        .fetch_one(&self.pool)
        .await?;

        // Подсчет курсантов (студентов)
        let students_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM users WHERE role = 'student'"
        )
        .fetch_one(&self.pool)
        .await?;

        // Подсчет городов
        let cities_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM cities"
        )
        .fetch_one(&self.pool)
        .await?;

        // Подсчет локаций (автодромов)
        let locations_count: i64 = sqlx::query_scalar(
            "SELECT COUNT(*) FROM locations"
        )
        .fetch_one(&self.pool)
        .await?;

        Ok(serde_json::json!({
            "schools": schools_count,
            "instructors": instructors_count,
            "managers": managers_count,
            "students": students_count,
            "cities": cities_count,
            "locations": locations_count,
        }))
    }

    /// Получение списка системных админов (только для tech_admin)
    pub async fn list_system_admins(&self) -> Result<Vec<crate::models::user::User>, AppError> {
        let admins = sqlx::query_as::<_, crate::models::user::User>(
            r#"
            SELECT id, phone, email, password_hash, first_name, last_name,
                   middle_name, iin, avatar_url, role, is_active, created_at, updated_at
            FROM users
            WHERE role = 'system_admin'
            ORDER BY created_at DESC
            "#
        )
        .fetch_all(&self.pool)
        .await?;

        Ok(admins)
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

    /// Проверяет пользователя по телефону/email и возможность повышения роли до system_admin
    pub async fn check_user_for_promotion(
        &self,
        phone: &str,
        email: &str,
    ) -> Result<serde_json::Value, AppError> {
        use crate::utils::phone::normalize_phone;
        let normalized_phone = normalize_phone(phone)?;
        
        use crate::validators::user::validate_email;
        validate_email(email)?;

        // Поиск пользователя по телефону или email
        let user = self.find_user_by_phone_or_email(&normalized_phone, email).await?;

        if let Some(user) = user {
            // Проверяем возможность повышения роли
            match self.can_promote_to_role(user.id, UserRole::SystemAdmin).await {
                Ok(_) => {
                    Ok(serde_json::json!({
                        "found": true,
                        "can_promote": true,
                        "user": {
                            "id": user.id,
                            "phone": user.phone,
                            "email": user.email,
                            "first_name": user.first_name,
                            "last_name": user.last_name,
                            "middle_name": user.middle_name,
                            "iin": user.iin,
                            "role": user.role,
                        }
                    }))
                }
                Err(e) => {
                    Ok(serde_json::json!({
                        "found": true,
                        "can_promote": false,
                        "error": e.message,
                        "error_code": format!("{:?}", e.error_code),
                        "user": {
                            "id": user.id,
                            "phone": user.phone,
                            "email": user.email,
                            "first_name": user.first_name,
                            "last_name": user.last_name,
                            "middle_name": user.middle_name,
                            "iin": user.iin,
                            "role": user.role,
                        }
                    }))
                }
            }
        } else {
            Ok(serde_json::json!({
                "found": false,
                "can_promote": false,
                "error": "Пользователь с таким телефоном или email не найден. Пользователь должен быть зарегистрирован в системе."
            }))
        }
    }

    /// Проверка возможности повышения роли пользователя
    pub async fn can_promote_to_role(
        &self,
        user_id: Uuid,
        target_role: UserRole,
    ) -> Result<(), AppError> {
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
            return Ok(());
        }

        // Если пользователь уже имеет эту роль - нельзя повысить повторно
        if user.role == target_role {
            return Err(AppError::conflict(
                format!("Пользователь уже имеет роль {}", format_role_name(&target_role)),
                ErrorCode::AdminUserAlreadyHasRole,
            ));
        }

        // Если пользователь уже system_admin - нельзя повысить повторно
        if user.role == UserRole::SystemAdmin || user.role == UserRole::TechAdmin {
            return Err(AppError::conflict(
                format!("Пользователь уже имеет роль {}. Невозможно повысить роль.", format_role_name(&user.role)),
                ErrorCode::AdminCannotPromoteRole,
            ));
        }

        // Если пытаются повысить до system_admin, а пользователь уже instructor/manager - нужно проверить конфликты
        if target_role == UserRole::SystemAdmin {
            // Проверяем, не привязан ли пользователь к школе
            let has_school_binding: bool = sqlx::query_scalar(
                "SELECT EXISTS(SELECT 1 FROM user_schools WHERE user_id = $1)"
            )
            .bind(user_id)
            .fetch_one(&self.pool)
            .await?;

            if has_school_binding {
                return Err(AppError::conflict(
                    "Пользователь привязан к автошколе. Невозможно повысить до системного администратора.".to_string(),
                    ErrorCode::AdminCannotPromoteRole,
                ));
            }
        }

        Ok(())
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

