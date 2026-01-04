use actix_web::{HttpRequest, HttpMessage};
use crate::utils::errors::{AppError, ErrorCode};
use crate::models::user::UserRole;

/// Получает роль пользователя из запроса
pub fn get_user_role(req: &HttpRequest) -> Result<UserRole, AppError> {
    req.extensions()
        .get::<UserRole>()
        .copied()
        .ok_or_else(|| AppError::unauthorized("Роль не найдена".to_string(), ErrorCode::CommonUnauthorized))
}

/// Проверяет, что пользователь имеет роль студента
pub fn require_student_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = get_user_role(req)?;
    if role != UserRole::Student {
        return Err(AppError::forbidden("Только студенты могут выполнять это действие. У вас недостаточно прав для выполнения этой операции.".to_string(), ErrorCode::RoleStudentRequired));
    }
    Ok(())
}

/// Проверяет, что пользователь имеет роль инструктора
pub fn require_instructor_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = get_user_role(req)?;
    if role != UserRole::Instructor {
        return Err(AppError::forbidden("Только инструкторы могут выполнять это действие. У вас недостаточно прав для выполнения этой операции.".to_string(), ErrorCode::RoleInstructorRequired));
    }
    Ok(())
}

/// Проверяет, что пользователь имеет роль системного администратора
pub fn require_system_admin_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = get_user_role(req)?;
    if role != UserRole::SystemAdmin {
        return Err(AppError::forbidden("Только системные администраторы могут выполнять это действие. У вас недостаточно прав для выполнения этой операции.".to_string(), ErrorCode::RoleAdminRequired));
    }
    Ok(())
}

/// Проверяет, что пользователь имеет роль администратора школы
pub fn require_school_admin_role(req: &HttpRequest) -> Result<(), AppError> {
    let role = get_user_role(req)?;
    if role != UserRole::SchoolAdmin {
        return Err(AppError::forbidden("Только администраторы школы могут выполнять это действие. У вас недостаточно прав для выполнения этой операции.".to_string(), ErrorCode::RoleAdminRequired));
    }
    Ok(())
}
