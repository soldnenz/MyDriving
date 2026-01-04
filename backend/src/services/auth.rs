use jsonwebtoken::{decode, encode, DecodingKey, EncodingKey, Header, Validation};
use serde::{Deserialize, Serialize};
use sqlx::PgPool;
use uuid::Uuid;
use chrono::{Duration, Utc};
use argon2::{Argon2, PasswordHash, PasswordHasher, PasswordVerifier};
use argon2::password_hash::{rand_core::OsRng, SaltString};
use tracing::{debug, info, warn};

use crate::models::user::{User, UserRole, LoginRequest, AuthResponse, UserResponse};
use crate::models::device_session::DeviceSession;
use crate::config::Config;
use crate::utils::errors::{AppError, ErrorCode};
use crate::validators::user::{validate_phone, validate_password};

#[derive(Debug, Serialize, Deserialize)]
pub struct Claims {
    pub user_id: Uuid,
    pub role: UserRole,
    pub exp: i64,
    pub schools: Option<Vec<Uuid>>, // школы для админских ролей
    pub cities: Option<Vec<Uuid>>,  // города в контексте школ
}

pub struct AuthService {
    pool: PgPool,
    config: Config,
    encoding_key: EncodingKey,
    decoding_key: DecodingKey,
}

impl AuthService {
    pub fn new(pool: PgPool, config: Config) -> Self {
        let encoding_key = EncodingKey::from_secret(config.jwt_secret.as_ref());
        let decoding_key = DecodingKey::from_secret(config.jwt_secret.as_ref());
        
        Self {
            pool,
            config,
            encoding_key,
            decoding_key,
        }
    }

    /// Хеширует пароль с использованием Argon2
    /// Валидирует пароль перед хешированием
    pub fn hash_password(&self, password: &str) -> Result<String, AppError> {
        validate_password(password)?;
        
        let salt = SaltString::generate(&mut OsRng);
        let argon2 = Argon2::default();
        let password_hash = argon2
            .hash_password(password.as_bytes(), &salt)
            .map_err(|e| AppError::internal(format!("Внутренняя ошибка при хешировании пароля: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalPasswordHashingError))?;
        
        Ok(password_hash.to_string())
    }

    /// Проверяет пароль
    /// Защищен от timing attacks благодаря использованию Argon2::verify_password,
    /// который выполняет сравнение за константное время независимо от того, на каком символе произошло несовпадение
    pub fn verify_password(&self, password: &str, hash: &str) -> Result<bool, AppError> {
        let parsed_hash = PasswordHash::new(hash)
            .map_err(|e| AppError::internal(format!("Внутренняя ошибка при проверке пароля: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalPasswordHashParseError))?;
        
        let argon2 = Argon2::default();
        // Argon2::verify_password защищен от timing attacks - выполняется за константное время
        Ok(argon2.verify_password(password.as_bytes(), &parsed_hash).is_ok())
    }

    /// Генерирует JWT токен
    pub fn generate_token(&self, user_id: Uuid, role: UserRole, schools: Option<Vec<Uuid>>, cities: Option<Vec<Uuid>>) -> Result<String, AppError> {
        let exp = Utc::now() + Duration::hours(self.config.jwt_expiration_hours as i64);
        
        let claims = Claims {
            user_id,
            role,
            exp: exp.timestamp(),
            schools,
            cities,
        };
        
        encode(&Header::default(), &claims, &self.encoding_key)
            .map_err(|e| AppError::internal(format!("Внутренняя ошибка при генерации токена доступа: {}. Пожалуйста, попробуйте еще раз или обратитесь в поддержку.", e), ErrorCode::InternalTokenGenerationError))
    }

    /// Валидирует JWT токен
    pub async fn validate_token(&self, token: &str) -> Result<Claims, AppError> {
        let mut validation = Validation::default();
        validation.validate_exp = true;
        
        let token_data = decode::<Claims>(token, &self.decoding_key, &validation)
            .map_err(|_| AppError::unauthorized(
                "Неверный или истекший токен. Пожалуйста, войдите в систему снова.".to_string(),
                ErrorCode::AuthTokenInvalid
            ))?;
        
        Ok(token_data.claims)
    }

    /// Регистрация студента (курсанта)
    /// Роль всегда устанавливается как 'student' на бэкенде
    /// Возвращает токен и данные пользователя для автоматического входа
    pub async fn register_student(&self, req: crate::models::user::RegisterStudentRequest) -> Result<AuthResponse, AppError> {
        use crate::utils::masking::{mask_phone, mask_email};
        debug!("Регистрация студента: phone={}, email={:?}", 
            mask_phone(&req.phone), 
            req.email.as_ref().map(|e| mask_email(e)));
        use crate::validators::user::validate_user_data;

        // Валидация данных (включает валидацию телефона, пароля, имени, email)
        validate_user_data(&req)?;

        // Нормализация телефона (validate_user_data уже проверил, но нужно нормализовать)
        let normalized_phone = validate_phone(&req.phone)?;

        // Проверка уникальности телефона
        let phone_exists: bool = sqlx::query_scalar(
            "SELECT EXISTS(SELECT 1 FROM users WHERE phone = $1)"
        )
        .bind(&normalized_phone)
        .fetch_one(&self.pool)
        .await?;

        if phone_exists {
            warn!("Попытка регистрации с существующим номером: phone={}", normalized_phone);
            return Err(AppError::conflict(
                "Пользователь с таким номером телефона уже существует. Если это ваш номер, попробуйте войти в систему. Если вы забыли пароль, обратитесь в поддержку.".to_string(),
                crate::utils::errors::ErrorCode::AuthUserAlreadyExists
            ));
        }

        // Проверка уникальности email, если указан
        if let Some(ref email) = req.email {
            let email_exists: bool = sqlx::query_scalar(
                "SELECT EXISTS(SELECT 1 FROM users WHERE email = $1)"
            )
            .bind(email)
            .fetch_one(&self.pool)
            .await?;

            if email_exists {
                warn!("Попытка регистрации с существующим email: email={}", email);
                return Err(AppError::conflict(
                    "Пользователь с таким email уже существует. Используйте другой email или войдите в систему с существующим аккаунтом.".to_string(),
                    crate::utils::errors::ErrorCode::AuthEmailAlreadyExists
                ));
            }
        }

        // Хеширование пароля (обязателен для регистрации студентов)
        let password = req.password.as_ref()
            .ok_or_else(|| AppError::validation(
                "Пароль обязателен для регистрации. Введите пароль длиной не менее 8 символов.".to_string(),
                crate::utils::errors::ErrorCode::AuthPasswordRequired
            ))?;
        let password_hash = self.hash_password(password)?;

        // Создание пользователя
        let user_id = sqlx::query_scalar!(
            r#"
            INSERT INTO users (
                phone, email, password_hash, first_name, last_name, middle_name, role
            )
            VALUES ($1, $2, $3, $4, $5, $6, 'student')
            RETURNING id
            "#,
            normalized_phone,
            req.email,
            password_hash,
            req.first_name,
            req.last_name,
            req.middle_name
        )
        .fetch_one(&self.pool)
        .await?;

        // Получаем созданного пользователя
        let user = self.get_user_by_id(user_id).await?;
        info!("✅ Студент зарегистрирован: user_id={}, phone={}", user_id, normalized_phone);
        
        // Генерируем токен для автоматического входа
        // Для студентов schools и cities всегда None
        let token = self.generate_token(user.id, user.role, None, None)?;
        
        // Логируем успешную регистрацию как успешный вход
        use crate::utils::security_logging::log_successful_login;
        log_successful_login(user.id, "student", Some("registration"));
        
        // Создаем приветственное уведомление
        use crate::services::notification::in_memory::InMemoryNotificationService;
        let notification_service = InMemoryNotificationService::new(self.pool.clone());
        if let Err(e) = notification_service
            .create_notification(
                user_id,
                "Добро пожаловать в MyDriving!".to_string(),
                "Вы успешно зарегистрировались в системе. Здесь вы сможете записываться на занятия, покупать пакеты уроков и отслеживать свой прогресс.".to_string(),
                "welcome",
                None,
            )
            .await
        {
            warn!("Ошибка создания приветственного уведомления для студента {}: {:?}", user_id, e);
        } else {
            debug!("Приветственное уведомление создано для студента: user_id={}", user_id);
        }
        
        Ok(AuthResponse {
            token,
            user: UserResponse::from(user),
        })
    }

    /// Авторизация пользователя
    pub async fn login(&self, req: LoginRequest) -> Result<AuthResponse, AppError> {
        use crate::utils::masking::mask_phone;
        debug!("Попытка входа: phone={}", mask_phone(&req.phone));
        let normalized_phone = validate_phone(&req.phone)?;
        
        let user = sqlx::query_as::<_, User>(
            "SELECT * FROM users WHERE phone = $1 AND is_active = true"
        )
        .bind(&normalized_phone)
        .fetch_optional(&self.pool)
        .await?;
        
        let user = user.ok_or_else(|| {
            use crate::utils::security_logging::log_failed_login;
            log_failed_login(&normalized_phone, "Пользователь не найден или неактивен", None);
            AppError::unauthorized(
                "Неверный номер телефона или пароль. Проверьте правильность введенных данных и попробуйте снова.".to_string(),
                crate::utils::errors::ErrorCode::AuthInvalidCredentials
            )
        })?;
        
        // Проверяем пароль
        if let Some(ref hash) = user.password_hash {
            if !self.verify_password(&req.password, hash)? {
                use crate::utils::security_logging::log_failed_login;
                log_failed_login(&normalized_phone, "Неверный пароль", None);
                return Err(AppError::unauthorized("Неверный номер телефона или пароль".to_string(), crate::utils::errors::ErrorCode::AuthInvalidCredentials));
            }
        } else {
            use crate::utils::security_logging::log_failed_login;
            log_failed_login(&normalized_phone, "Отсутствует пароль", None);
            // Если пароля нет, значит это курсант без пароля (SMS auth в будущем)
            return Err(AppError::unauthorized(
                "Для входа требуется пароль или SMS-верификация. Обратитесь в поддержку для настройки доступа.".to_string(),
                crate::utils::errors::ErrorCode::AuthInvalidCredentials
            ));
        }
        
        // Собираем контексты для админских ролей
        let (schools, cities) = if matches!(user.role, UserRole::SchoolAdmin | UserRole::CityManager | UserRole::SchoolManager | UserRole::SystemAdmin | UserRole::TechAdmin) {
            let schools: Vec<Uuid> = sqlx::query_scalar(
                "SELECT school_id FROM user_schools WHERE user_id = $1"
            )
            .bind(user.id)
            .fetch_all(&self.pool)
            .await?;

            let cities: Vec<Uuid> = sqlx::query_scalar(
                "SELECT DISTINCT city_id FROM school_cities WHERE school_id = ANY($1)"
            )
            .bind(&schools)
            .fetch_all(&self.pool)
            .await
            .unwrap_or_default();

            (Some(schools), Some(cities))
        } else {
            (None, None)
        };

        // Управляем сессией устройства, если предоставлен device_id
        if let Some(ref device_id) = req.device_id {
            if device_id.is_empty() {
                warn!("Пустой device_id при попытке входа: user_id={}", user.id);
            } else {
                if let Err(e) = self.manage_device_session(
                    user.id,
                    user.role,
                    device_id,
                    req.device_info.as_deref(),
                ).await {
                    warn!("Ошибка управления сессией устройства: user_id={}, error={:?}", user.id, e);
                    // Не блокируем вход при ошибке управления устройством, но логируем
                }
            }
        } else {
            debug!("Вход без device_id: user_id={}, role={:?}", user.id, user.role);
        }

        // Генерируем токен
        let token = self.generate_token(user.id, user.role, schools.clone(), cities.clone())?;
        use crate::utils::security_logging::log_successful_login;
        log_successful_login(user.id, &format!("{:?}", user.role), None);
        
        Ok(AuthResponse {
            token,
            user: UserResponse::from(user),
        })
    }

    /// Получает пользователя по ID
    pub async fn get_user_by_id(&self, user_id: Uuid) -> Result<User, AppError> {
        let user = sqlx::query_as::<_, User>(
            "SELECT * FROM users WHERE id = $1"
        )
        .bind(user_id)
        .fetch_optional(&self.pool)
        .await?;
        
        user.ok_or_else(|| AppError::not_found(
            "Пользователь не найден. Проверьте правильность идентификатора пользователя.".to_string(),
            crate::utils::errors::ErrorCode::AuthUserNotFound
        ))
    }

    /// Определяет лимит устройств для роли
    fn get_device_limit(&self, role: UserRole) -> i32 {
        match role {
            UserRole::Student => 3,
            UserRole::Instructor | UserRole::SchoolAdmin | UserRole::SystemAdmin 
            | UserRole::TechAdmin | UserRole::CityManager | UserRole::SchoolManager => 1,
        }
    }

    /// Управляет сессиями устройств: создает новую или обновляет существующую,
    /// удаляет старые устройства при превышении лимита
    async fn manage_device_session(
        &self,
        user_id: Uuid,
        role: UserRole,
        device_id: &str,
        device_info: Option<&str>,
    ) -> Result<(), AppError> {
        let device_limit = self.get_device_limit(role);
        
        // Проверяем существующую сессию для этого устройства
        let existing_session: Option<DeviceSession> = sqlx::query_as::<_, DeviceSession>(
            r#"
            SELECT id, user_id, device_id, device_info, last_activity, created_at
            FROM device_sessions
            WHERE user_id = $1 AND device_id = $2
            "#
        )
        .bind(user_id)
        .bind(device_id)
        .fetch_optional(&self.pool)
        .await?;

        if let Some(_) = existing_session {
            // Обновляем last_activity для существующей сессии
            sqlx::query(
                r#"
                UPDATE device_sessions
                SET last_activity = NOW(), device_info = COALESCE($1, device_info)
                WHERE user_id = $2 AND device_id = $3
                "#
            )
            .bind(device_info)
            .bind(user_id)
            .bind(device_id)
            .execute(&self.pool)
            .await?;
            
            debug!("Обновлена сессия устройства: user_id={}, device_id={}", user_id, device_id);
        } else {
            // Получаем количество активных сессий
            let active_sessions_count: i64 = sqlx::query_scalar(
                r#"
                SELECT COUNT(*) FROM device_sessions WHERE user_id = $1
                "#
            )
            .bind(user_id)
            .fetch_one(&self.pool)
            .await?;

            // Если достигнут лимит, удаляем самые старые сессии
            if active_sessions_count >= device_limit as i64 {
                let sessions_to_remove = active_sessions_count - device_limit as i64 + 1;
                
                sqlx::query(
                    r#"
                    DELETE FROM device_sessions
                    WHERE id IN (
                        SELECT id FROM device_sessions
                        WHERE user_id = $1
                        ORDER BY last_activity ASC
                        LIMIT $2
                    )
                    "#
                )
                .bind(user_id)
                .bind(sessions_to_remove)
                .execute(&self.pool)
                .await?;
                
                use crate::utils::security_logging::log_device_session_removed;
                log_device_session_removed(user_id, sessions_to_remove as i32, Some(&format!("Достигнут лимит устройств: {}", device_limit)));
            }

            // Создаем новую сессию
            sqlx::query(
                r#"
                INSERT INTO device_sessions (user_id, device_id, device_info, last_activity)
                VALUES ($1, $2, $3, NOW())
                "#
            )
            .bind(user_id)
            .bind(device_id)
            .bind(device_info)
            .execute(&self.pool)
            .await?;
            
            info!("Создана новая сессия устройства: user_id={}, device_id={}, role={:?}", user_id, device_id, role);
        }

        Ok(())
    }

    /// Проверяет, активна ли сессия устройства
    pub async fn validate_device_session(
        &self,
        user_id: Uuid,
        device_id: &str,
    ) -> Result<bool, AppError> {
        let session_exists: bool = sqlx::query_scalar(
            r#"
            SELECT EXISTS(
                SELECT 1 FROM device_sessions
                WHERE user_id = $1 AND device_id = $2
            )
            "#
        )
        .bind(user_id)
        .bind(device_id)
        .fetch_one(&self.pool)
        .await?;

        Ok(session_exists)
    }

    /// Обновляет активность устройства
    pub async fn update_device_activity(
        &self,
        user_id: Uuid,
        device_id: &str,
    ) -> Result<(), AppError> {
        sqlx::query(
            r#"
            UPDATE device_sessions
            SET last_activity = NOW()
            WHERE user_id = $1 AND device_id = $2
            "#
        )
        .bind(user_id)
        .bind(device_id)
        .execute(&self.pool)
        .await?;

        Ok(())
    }
}

