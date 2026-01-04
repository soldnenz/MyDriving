use sqlx::PgPool;
use uuid::Uuid;
use chrono::Utc;
use tracing::{debug, info, warn};

use crate::models::package::StudentPackage;
use crate::utils::errors::{AppError, ErrorCode};

pub struct PackageService {
    pool: PgPool,
}

impl PackageService {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    /// Получает активный пакет студента
    pub async fn get_active_student_package(
        &self,
        student_id: Uuid,
        package_id: Uuid,
    ) -> Result<StudentPackage, AppError> {
        let today = Utc::now().date_naive();

        let package = sqlx::query_as::<_, StudentPackage>(
            r#"
            SELECT 
                id, student_id, package_id, lessons_total, lessons_used,
                lessons_remaining, valid_until, purchased_at, created_at, updated_at
            FROM student_packages
            WHERE student_id = $1
            AND package_id = $2
            AND valid_until >= $3
            AND lessons_remaining > 0
            ORDER BY purchased_at DESC
            LIMIT 1
            "#
        )
        .bind(student_id)
        .bind(package_id)
        .bind(today)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| AppError::not_found(
            "Активный пакет не найден. Убедитесь, что у вас есть активный пакет с доступными уроками и срок его действия не истек.".to_string(),
            ErrorCode::StudentPackageNotFound
        ))?;

        Ok(package)
    }

    /// Использует урок из пакета
    pub async fn use_lesson_from_package(&self, student_package_id: Uuid) -> Result<(), AppError> {
        debug!("Использование урока из пакета: student_package_id={}", student_package_id);
        
        let result: Option<uuid::Uuid> = sqlx::query_scalar(
            r#"
            UPDATE student_packages
            SET 
                lessons_used = lessons_used + 1,
                lessons_remaining = lessons_remaining - 1,
                updated_at = NOW()
            WHERE id = $1
            AND lessons_remaining > 0
            RETURNING id
            "#
        )
        .bind(student_package_id)
        .fetch_optional(&self.pool)
        .await?;

        if result.is_none() {
            warn!("Нет доступных уроков в пакете: student_package_id={}", student_package_id);
            return Err(AppError::validation(
                "Нет доступных уроков в пакете. Все уроки из пакета уже использованы. Приобретите новый пакет.".to_string(),
                ErrorCode::StudentPackageExpired
            ));
        }

        info!("✅ Урок использован из пакета: student_package_id={}", student_package_id);
        Ok(())
    }

    /// Возвращает урок в пакет
    pub async fn return_lesson_to_package(&self, student_package_id: Uuid) -> Result<(), AppError> {
        debug!("Возврат урока в пакет: student_package_id={}", student_package_id);
        
        sqlx::query!(
            r#"
            UPDATE student_packages
            SET 
                lessons_used = GREATEST(0, lessons_used - 1),
                lessons_remaining = lessons_remaining + 1,
                updated_at = NOW()
            WHERE id = $1
            "#,
            student_package_id
        )
        .execute(&self.pool)
        .await?;

        info!("✅ Урок возвращен в пакет: student_package_id={}", student_package_id);
        Ok(())
    }

    /// Создает пакет для студента (при покупке)
    pub async fn create_student_package(
        &self,
        student_id: Uuid,
        package_id: Uuid,
    ) -> Result<StudentPackage, AppError> {
        // Получаем информацию о пакете
        use crate::models::package::{Package, PackageRow};
        let package_row = sqlx::query_as::<_, PackageRow>(
            r#"
            SELECT 
                id, school_id, name, lessons_count, valid_days,
                price, gearbox, max_booking_days, is_active, created_at, updated_at
            FROM packages
            WHERE id = $1 AND is_active = true
            "#
        )
        .bind(package_id)
        .fetch_optional(&self.pool)
        .await?
        .ok_or_else(|| AppError::not_found(
            "Пакет не найден или неактивен. Выберите другой пакет или обратитесь в поддержку.".to_string(),
            ErrorCode::StudentPackageNotFound
        ))?;
        
        let package: Package = package_row.into();

        // Вычисляем дату окончания
        let valid_until = Utc::now().date_naive() + chrono::Duration::days(package.valid_days as i64);

        // Создаем пакет для студента
        let student_package = sqlx::query_as::<_, StudentPackage>(
            r#"
            INSERT INTO student_packages (
                student_id, package_id, lessons_total, lessons_used,
                lessons_remaining, valid_until
            )
            VALUES ($1, $2, $3, 0, $3, $4)
            RETURNING 
                id, student_id, package_id, lessons_total, lessons_used,
                lessons_remaining, valid_until, purchased_at, created_at, updated_at
            "#
        )
        .bind(student_id)
        .bind(package_id)
        .bind(package.lessons_count)
        .bind(valid_until)
        .fetch_one(&self.pool)
        .await?;

        Ok(student_package)
    }

    /// Получает пакеты студента
    pub async fn get_student_packages(&self, student_id: Uuid) -> Result<Vec<StudentPackage>, AppError> {
        let packages = sqlx::query_as::<_, StudentPackage>(
            r#"
            SELECT 
                id, student_id, package_id, lessons_total, lessons_used,
                lessons_remaining, valid_until, purchased_at, created_at, updated_at
            FROM student_packages
            WHERE student_id = $1
            ORDER BY purchased_at DESC
            "#
        )
        .bind(student_id)
        .fetch_all(&self.pool)
        .await?;

        Ok(packages)
    }
}

