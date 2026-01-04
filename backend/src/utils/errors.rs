use actix_web::{HttpResponse, ResponseError};
use serde_json::json;
use std::fmt;

/// Коды ошибок для локализации на фронтенде
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum ErrorCode {
    // Общие ошибки (COMMON_*)
    CommonDatabaseError,
    CommonValidationError,
    CommonNotFound,
    CommonUnauthorized,
    CommonForbidden,
    CommonConflict,
    CommonInternalError,
    
    // Auth ошибки (AUTH_*)
    AuthInvalidCredentials,
    AuthUserNotFound,
    AuthUserAlreadyExists,
    AuthTokenExpired,
    AuthTokenInvalid,
    AuthPhoneInvalid,
    AuthPhoneEmpty,
    AuthPhoneFormatInvalid,
    AuthPhoneTooLong,
    AuthPhoneOperatorInvalid,
    AuthPasswordWeak,
    AuthPasswordTooShort,
    AuthPasswordTooLong,
    AuthPasswordRequired,
    AuthEmailInvalid,
    AuthEmailEmpty,
    AuthEmailAlreadyExists,
    AuthNameInvalid,
    AuthNameEmpty,
    AuthNameTooLong,
    AuthNameInvalidCharacters,
    AuthRegistrationFailed,
    
    // Student ошибки (STUDENT_*)
    StudentBookingNotFound,
    StudentBookingNotOwned,
    StudentRescheduleTooLate,
    StudentRescheduleInvalidDate,
    StudentInstructorUnavailable,
    StudentBookingConflict,
    StudentPackageNotFound,
    StudentPackageExpired,
    StudentProfileUpdateForbidden,
    
    // Instructor ошибки (INSTRUCTOR_*)
    InstructorBookingNotFound,
    InstructorBookingNotOwned,
    InstructorNoShowTooLate,
    InstructorNoShowTooEarly,
    InstructorAvailabilityRuleNotFound,
    InstructorAvailabilityExceptionNotFound,
    InstructorPricingNotFound,
    InstructorSettingsNotFound,
    
    // Admin ошибки (ADMIN_*)
    AdminSchoolNotFound,
    AdminSchoolAlreadyExists,
    AdminInstructorNotFound,
    AdminPackageNotFound,
    AdminCityNotFound,
    AdminLocationNotFound,
    AdminApplicationNotFound,
    AdminInsufficientPermissions,
    AdminUserNotFound,
    AdminUserAlreadyInAnotherSchool,
    AdminCannotPromoteRole,
    AdminUserAlreadyHasRole,
    
    // Public ошибки (PUBLIC_*)
    PublicInvalidGearbox,
    PublicInvalidDate,
    PublicSchoolNotFound,
    PublicInstructorNotFound,
    
    // Payment ошибки (PAYMENT_*)
    PaymentBookingNotFound,
    PaymentBookingNotOwned,
    PaymentPackageNotFound,
    PaymentPackageInactive,
    PaymentProcessingFailed,
    
    // Rating ошибки (RATING_*)
    RatingBookingNotFound,
    RatingBookingNotOwned,
    RatingBookingNotCompleted,
    RatingAlreadyExists,
    RatingInvalidValue,
    RatingInstructorNotFound,
    
    // Validation ошибки для Vehicle (VEHICLE_*)
    VehicleMakeEmpty,
    VehicleMakeTooLong,
    VehicleModelEmpty,
    VehicleModelTooLong,
    VehiclePlateEmpty,
    VehiclePlateTooLong,
    
    // Validation ошибки для Package (PACKAGE_*)
    PackageNameEmpty,
    PackageNameTooLong,
    PackageLessonsCountInvalid,
    PackageValidDaysInvalid,
    PackageValidDaysTooLong,
    PackagePriceNegative,
    
    // Validation ошибки для Booking (BOOKING_*)
    BookingDateInvalid,
    BookingDatePast,
    BookingTimeInvalid,
    BookingDateTooFar,
    
    // Validation ошибки для School (SCHOOL_*)
    SchoolNameEmpty,
    SchoolNameTooLong,
    SchoolBinEmpty,
    SchoolBinInvalidLength,
    SchoolBinInvalidFormat,
    SchoolPhoneInvalid,
    
    // Validation ошибки для IIN (IIN_*)
    IinEmpty,
    IinInvalidLength,
    IinInvalidFormat,
    
    // Validation ошибки для Availability (AVAILABILITY_*)
    AvailabilityTimeFromGreaterThanTo,
    AvailabilityWeekdaysEmpty,
    AvailabilityDateFromGreaterThanTo,
    AvailabilityDateInvalid,
    AvailabilityTimeInvalid,
    
    // Validation ошибки для Pricing (PRICING_*)
    PricingPriceNegative,
    PricingPriceTooHigh,
    PricingLocationPriceNegative,
    PricingLocationPriceTooHigh,
    
    // Booking ошибки (BOOKING_*)
    BookingInstructorNotFound,
    BookingInstructorNotConfigured,
    BookingSchoolNotFound,
    BookingLocationNotFound,
    BookingPriceNotFound,
    BookingPackageNotFound,
    BookingPackageInactive,
    BookingPackageIdRequired,
    BookingCannotCancel,
    BookingAlreadyCancelled,
    BookingAlreadyCompleted,
    BookingAlreadyNoShow,
    BookingCannotReschedule,
    BookingRescheduleDeadlineExpired,
    BookingRescheduleProposedTimeNotFound,
    BookingRescheduleProposedEndTimeNotFound,
    
    // City ошибки (CITY_*)
    CityNameEmpty,
    
    // Location ошибки (LOCATION_*)
    LocationNameEmpty,
    LocationAddressEmpty,
    
    // Application ошибки (APPLICATION_*)
    ApplicationStatusInvalid,
    
    // Internal ошибки (INTERNAL_*)
    InternalDataConversionError,
    InternalPasswordHashingError,
    InternalPasswordHashParseError,
    InternalTokenGenerationError,
    InternalRegexCompilationError,
    InternalTimeInvalidError,
    InternalConfigNotFound,
    InternalDatabaseOperationFailed,
    
    // Database ошибки (DATABASE_*)
    DatabaseUniqueConstraintViolation,
    DatabaseForeignKeyViolation,
    DatabaseRowNotFound,
    
    // Role ошибки (ROLE_*)
    RoleInstructorRequired,
    RoleStudentRequired,
    RoleAdminRequired,
    
    // Instructor комментарии (INSTRUCTOR_COMMENT_*)
    InstructorCommentTooLong,
    
    // UUID валидация (UUID_*)
    UuidInvalidFormat,
}

impl ErrorCode {
    pub fn as_str(&self) -> &'static str {
        match self {
            ErrorCode::CommonDatabaseError => "COMMON_001",
            ErrorCode::CommonValidationError => "COMMON_002",
            ErrorCode::CommonNotFound => "COMMON_003",
            ErrorCode::CommonUnauthorized => "COMMON_004",
            ErrorCode::CommonForbidden => "COMMON_005",
            ErrorCode::CommonConflict => "COMMON_006",
            ErrorCode::CommonInternalError => "COMMON_007",
            
            ErrorCode::AuthInvalidCredentials => "AUTH_001",
            ErrorCode::AuthUserNotFound => "AUTH_002",
            ErrorCode::AuthUserAlreadyExists => "AUTH_003",
            ErrorCode::AuthTokenExpired => "AUTH_004",
            ErrorCode::AuthTokenInvalid => "AUTH_005",
            ErrorCode::AuthPhoneInvalid => "AUTH_006",
            ErrorCode::AuthPhoneEmpty => "AUTH_007",
            ErrorCode::AuthPhoneFormatInvalid => "AUTH_008",
            ErrorCode::AuthPhoneTooLong => "AUTH_009",
            ErrorCode::AuthPhoneOperatorInvalid => "AUTH_022",
            ErrorCode::AuthPasswordWeak => "AUTH_010",
            ErrorCode::AuthPasswordTooShort => "AUTH_011",
            ErrorCode::AuthPasswordTooLong => "AUTH_012",
            ErrorCode::AuthPasswordRequired => "AUTH_013",
            ErrorCode::AuthEmailInvalid => "AUTH_014",
            ErrorCode::AuthEmailEmpty => "AUTH_015",
            ErrorCode::AuthEmailAlreadyExists => "AUTH_016",
            ErrorCode::AuthNameInvalid => "AUTH_017",
            ErrorCode::AuthNameEmpty => "AUTH_018",
            ErrorCode::AuthNameTooLong => "AUTH_019",
            ErrorCode::AuthNameInvalidCharacters => "AUTH_020",
            ErrorCode::AuthRegistrationFailed => "AUTH_021",
            
            ErrorCode::StudentBookingNotFound => "STUDENT_001",
            ErrorCode::StudentBookingNotOwned => "STUDENT_002",
            ErrorCode::StudentRescheduleTooLate => "STUDENT_003",
            ErrorCode::StudentRescheduleInvalidDate => "STUDENT_004",
            ErrorCode::StudentInstructorUnavailable => "STUDENT_005",
            ErrorCode::StudentBookingConflict => "STUDENT_006",
            ErrorCode::StudentPackageNotFound => "STUDENT_007",
            ErrorCode::StudentPackageExpired => "STUDENT_008",
            ErrorCode::StudentProfileUpdateForbidden => "STUDENT_009",
            
            ErrorCode::InstructorBookingNotFound => "INSTRUCTOR_001",
            ErrorCode::InstructorBookingNotOwned => "INSTRUCTOR_002",
            ErrorCode::InstructorNoShowTooLate => "INSTRUCTOR_003",
            ErrorCode::InstructorNoShowTooEarly => "INSTRUCTOR_004",
            ErrorCode::InstructorAvailabilityRuleNotFound => "INSTRUCTOR_005",
            ErrorCode::InstructorAvailabilityExceptionNotFound => "INSTRUCTOR_006",
            ErrorCode::InstructorPricingNotFound => "INSTRUCTOR_007",
            ErrorCode::InstructorSettingsNotFound => "INSTRUCTOR_008",
            
            ErrorCode::AdminSchoolNotFound => "ADMIN_001",
            ErrorCode::AdminSchoolAlreadyExists => "ADMIN_002",
            ErrorCode::AdminInstructorNotFound => "ADMIN_003",
            ErrorCode::AdminPackageNotFound => "ADMIN_004",
            ErrorCode::AdminCityNotFound => "ADMIN_005",
            ErrorCode::AdminLocationNotFound => "ADMIN_006",
            ErrorCode::AdminApplicationNotFound => "ADMIN_007",
            ErrorCode::AdminInsufficientPermissions => "ADMIN_008",
            ErrorCode::AdminUserNotFound => "ADMIN_009",
            ErrorCode::AdminUserAlreadyInAnotherSchool => "ADMIN_010",
            ErrorCode::AdminCannotPromoteRole => "ADMIN_011",
            ErrorCode::AdminUserAlreadyHasRole => "ADMIN_012",
            
            ErrorCode::PublicInvalidGearbox => "PUBLIC_001",
            ErrorCode::PublicInvalidDate => "PUBLIC_002",
            ErrorCode::PublicSchoolNotFound => "PUBLIC_003",
            ErrorCode::PublicInstructorNotFound => "PUBLIC_004",
            
            ErrorCode::PaymentBookingNotFound => "PAYMENT_001",
            ErrorCode::PaymentBookingNotOwned => "PAYMENT_002",
            ErrorCode::PaymentPackageNotFound => "PAYMENT_003",
            ErrorCode::PaymentPackageInactive => "PAYMENT_004",
            ErrorCode::PaymentProcessingFailed => "PAYMENT_005",
            
            ErrorCode::RatingBookingNotFound => "RATING_001",
            ErrorCode::RatingBookingNotOwned => "RATING_002",
            ErrorCode::RatingBookingNotCompleted => "RATING_003",
            ErrorCode::RatingAlreadyExists => "RATING_004",
            ErrorCode::RatingInvalidValue => "RATING_005",
            ErrorCode::RatingInstructorNotFound => "RATING_006",
            
            ErrorCode::VehicleMakeEmpty => "VEHICLE_001",
            ErrorCode::VehicleMakeTooLong => "VEHICLE_002",
            ErrorCode::VehicleModelEmpty => "VEHICLE_003",
            ErrorCode::VehicleModelTooLong => "VEHICLE_004",
            ErrorCode::VehiclePlateEmpty => "VEHICLE_005",
            ErrorCode::VehiclePlateTooLong => "VEHICLE_006",
            
            ErrorCode::PackageNameEmpty => "PACKAGE_001",
            ErrorCode::PackageNameTooLong => "PACKAGE_002",
            ErrorCode::PackageLessonsCountInvalid => "PACKAGE_003",
            ErrorCode::PackageValidDaysInvalid => "PACKAGE_004",
            ErrorCode::PackageValidDaysTooLong => "PACKAGE_005",
            ErrorCode::PackagePriceNegative => "PACKAGE_006",
            
            ErrorCode::BookingDateInvalid => "BOOKING_001",
            ErrorCode::BookingDatePast => "BOOKING_002",
            ErrorCode::BookingTimeInvalid => "BOOKING_003",
            ErrorCode::BookingDateTooFar => "BOOKING_004",
            ErrorCode::BookingInstructorNotFound => "BOOKING_005",
            ErrorCode::BookingInstructorNotConfigured => "BOOKING_006",
            ErrorCode::BookingSchoolNotFound => "BOOKING_007",
            ErrorCode::BookingLocationNotFound => "BOOKING_008",
            ErrorCode::BookingPriceNotFound => "BOOKING_009",
            ErrorCode::BookingPackageNotFound => "BOOKING_010",
            ErrorCode::BookingPackageInactive => "BOOKING_011",
            ErrorCode::BookingPackageIdRequired => "BOOKING_012",
            ErrorCode::BookingCannotCancel => "BOOKING_013",
            ErrorCode::BookingAlreadyCancelled => "BOOKING_014",
            ErrorCode::BookingAlreadyCompleted => "BOOKING_015",
            ErrorCode::BookingAlreadyNoShow => "BOOKING_016",
            ErrorCode::BookingCannotReschedule => "BOOKING_017",
            ErrorCode::BookingRescheduleDeadlineExpired => "BOOKING_018",
            ErrorCode::BookingRescheduleProposedTimeNotFound => "BOOKING_019",
            ErrorCode::BookingRescheduleProposedEndTimeNotFound => "BOOKING_020",
            
            ErrorCode::SchoolNameEmpty => "SCHOOL_001",
            ErrorCode::SchoolNameTooLong => "SCHOOL_002",
            ErrorCode::SchoolBinEmpty => "SCHOOL_003",
            ErrorCode::SchoolBinInvalidLength => "SCHOOL_004",
            ErrorCode::SchoolBinInvalidFormat => "SCHOOL_005",
            ErrorCode::SchoolPhoneInvalid => "SCHOOL_006",
            
            ErrorCode::IinEmpty => "IIN_001",
            ErrorCode::IinInvalidLength => "IIN_002",
            ErrorCode::IinInvalidFormat => "IIN_003",
            
            ErrorCode::AvailabilityTimeFromGreaterThanTo => "AVAILABILITY_001",
            ErrorCode::AvailabilityWeekdaysEmpty => "AVAILABILITY_002",
            ErrorCode::AvailabilityDateFromGreaterThanTo => "AVAILABILITY_003",
            ErrorCode::AvailabilityDateInvalid => "AVAILABILITY_004",
            ErrorCode::AvailabilityTimeInvalid => "AVAILABILITY_005",
            
            ErrorCode::PricingPriceNegative => "PRICING_001",
            ErrorCode::PricingPriceTooHigh => "PRICING_002",
            ErrorCode::PricingLocationPriceNegative => "PRICING_003",
            ErrorCode::PricingLocationPriceTooHigh => "PRICING_004",
            
            ErrorCode::CityNameEmpty => "CITY_001",
            
            ErrorCode::LocationNameEmpty => "LOCATION_001",
            ErrorCode::LocationAddressEmpty => "LOCATION_002",
            
            ErrorCode::ApplicationStatusInvalid => "APPLICATION_001",
            
            ErrorCode::InternalDataConversionError => "INTERNAL_001",
            ErrorCode::InternalPasswordHashingError => "INTERNAL_002",
            ErrorCode::InternalPasswordHashParseError => "INTERNAL_003",
            ErrorCode::InternalTokenGenerationError => "INTERNAL_004",
            ErrorCode::InternalRegexCompilationError => "INTERNAL_005",
            ErrorCode::InternalTimeInvalidError => "INTERNAL_006",
            ErrorCode::InternalConfigNotFound => "INTERNAL_007",
            ErrorCode::InternalDatabaseOperationFailed => "INTERNAL_008",
            
            ErrorCode::DatabaseUniqueConstraintViolation => "DATABASE_001",
            ErrorCode::DatabaseForeignKeyViolation => "DATABASE_002",
            ErrorCode::DatabaseRowNotFound => "DATABASE_003",
            
            ErrorCode::RoleInstructorRequired => "ROLE_001",
            ErrorCode::RoleStudentRequired => "ROLE_002",
            ErrorCode::RoleAdminRequired => "ROLE_003",
            
            ErrorCode::InstructorCommentTooLong => "INSTRUCTOR_COMMENT_001",
            
            ErrorCode::UuidInvalidFormat => "UUID_001",
        }
    }
}

#[derive(Debug)]
pub enum AppError {
    DatabaseError(sqlx::Error),
    ValidationError(String, ErrorCode),
    NotFound(String, ErrorCode),
    Unauthorized(String, ErrorCode),
    Forbidden(String, ErrorCode),
    Conflict(String, ErrorCode),
    InternalError(String, ErrorCode),
}

impl fmt::Display for AppError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        match self {
            AppError::DatabaseError(e) => write!(f, "Ошибка базы данных: {}", e),
            AppError::ValidationError(msg, _) => write!(f, "Ошибка валидации: {}", msg),
            AppError::NotFound(msg, _) => write!(f, "Не найдено: {}", msg),
            AppError::Unauthorized(msg, _) => write!(f, "Не авторизован: {}", msg),
            AppError::Forbidden(msg, _) => write!(f, "Доступ запрещен: {}", msg),
            AppError::Conflict(msg, _) => write!(f, "Конфликт: {}", msg),
            AppError::InternalError(msg, _) => write!(f, "Внутренняя ошибка: {}", msg),
        }
    }
}

impl ResponseError for AppError {
    fn error_response(&self) -> HttpResponse {
        let (status, message, code) = match self {
            AppError::DatabaseError(e) => {
                // Не раскрывать детали БД в продакшене
                let message = if cfg!(debug_assertions) {
                    format!("Ошибка базы данных: {}", e)
                } else {
                    "Ошибка базы данных".to_string()
                };
                (actix_web::http::StatusCode::INTERNAL_SERVER_ERROR, message, ErrorCode::CommonDatabaseError)
            }
            AppError::ValidationError(msg, code) => {
                (actix_web::http::StatusCode::BAD_REQUEST, msg.clone(), *code)
            }
            AppError::NotFound(msg, code) => {
                (actix_web::http::StatusCode::NOT_FOUND, msg.clone(), *code)
            }
            AppError::Unauthorized(msg, code) => {
                (actix_web::http::StatusCode::UNAUTHORIZED, msg.clone(), *code)
            }
            AppError::Forbidden(msg, code) => {
                (actix_web::http::StatusCode::FORBIDDEN, msg.clone(), *code)
            }
            AppError::Conflict(msg, code) => {
                (actix_web::http::StatusCode::CONFLICT, msg.clone(), *code)
            }
            AppError::InternalError(msg, code) => {
                (actix_web::http::StatusCode::INTERNAL_SERVER_ERROR, msg.clone(), *code)
            }
        };

        HttpResponse::build(status).json(json!({
            "success": false,
            "error": true,
            "code": code.as_str(),
            "message": message
        }))
    }
}

impl From<sqlx::Error> for AppError {
    fn from(err: sqlx::Error) -> Self {
        match err {
            sqlx::Error::RowNotFound => AppError::not_found(
                "Запись не найдена в базе данных. Возможно, она была удалена или никогда не существовала.".to_string(),
                ErrorCode::DatabaseRowNotFound
            ),
            sqlx::Error::Database(ref db_err) if db_err.code().as_deref() == Some("23505") => {
                AppError::conflict(
                    "Нарушение уникальности данных. Запись с такими данными уже существует. Пожалуйста, используйте другие значения.".to_string(),
                    ErrorCode::DatabaseUniqueConstraintViolation
                )
            },
            sqlx::Error::Database(ref db_err) if db_err.code().as_deref() == Some("23503") => {
                AppError::validation(
                    "Нарушение целостности данных. Связанная запись не найдена. Проверьте правильность указанных идентификаторов.".to_string(),
                    ErrorCode::DatabaseForeignKeyViolation
                )
            },
            _ => AppError::DatabaseError(err),
        }
    }
}

impl From<String> for AppError {
    fn from(msg: String) -> Self {
        AppError::validation(msg, ErrorCode::CommonValidationError)
    }
}

impl std::error::Error for AppError {
    fn source(&self) -> Option<&(dyn std::error::Error + 'static)> {
        match self {
            AppError::DatabaseError(e) => Some(e),
            _ => None,
        }
    }
}

// Helper функции для создания ошибок с кодами
impl AppError {
    pub fn validation(msg: String, code: ErrorCode) -> Self {
        AppError::ValidationError(msg, code)
    }
    
    pub fn not_found(msg: String, code: ErrorCode) -> Self {
        AppError::NotFound(msg, code)
    }
    
    pub fn unauthorized(msg: String, code: ErrorCode) -> Self {
        AppError::Unauthorized(msg, code)
    }
    
    pub fn forbidden(msg: String, code: ErrorCode) -> Self {
        AppError::Forbidden(msg, code)
    }
    
    pub fn conflict(msg: String, code: ErrorCode) -> Self {
        AppError::Conflict(msg, code)
    }
    
    pub fn internal(msg: String, code: ErrorCode) -> Self {
        AppError::InternalError(msg, code)
    }
}

// Макрос для упрощения создания ошибок (для обратной совместимости)
#[macro_export]
macro_rules! app_error {
    (validation, $msg:expr, $code:expr) => {
        AppError::validation($msg.to_string(), $code)
    };
    (not_found, $msg:expr, $code:expr) => {
        AppError::not_found($msg.to_string(), $code)
    };
    (unauthorized, $msg:expr, $code:expr) => {
        AppError::unauthorized($msg.to_string(), $code)
    };
    (forbidden, $msg:expr, $code:expr) => {
        AppError::forbidden($msg.to_string(), $code)
    };
    (conflict, $msg:expr, $code:expr) => {
        AppError::conflict($msg.to_string(), $code)
    };
    (internal, $msg:expr, $code:expr) => {
        AppError::internal($msg.to_string(), $code)
    };
}

