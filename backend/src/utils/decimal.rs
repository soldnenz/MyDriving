// Утилиты для конвертации между bigdecimal::BigDecimal и rust_decimal::Decimal
// ВАЖНО: Все денежные операции должны использовать rust_decimal::Decimal для точности
// Избегайте использования f64 для денег, так как это может привести к потере точности
use std::str::FromStr;

/// Конвертирует bigdecimal::BigDecimal в rust_decimal::Decimal
/// Использует строковое представление для сохранения точности
pub fn bigdecimal_to_decimal(bd: bigdecimal::BigDecimal) -> Result<rust_decimal::Decimal, rust_decimal::Error> {
    rust_decimal::Decimal::from_str(&bd.to_string())
}

/// Конвертирует rust_decimal::Decimal в bigdecimal::BigDecimal
pub fn decimal_to_bigdecimal(d: rust_decimal::Decimal) -> bigdecimal::BigDecimal {
    bigdecimal::BigDecimal::from_str(&d.to_string())
        .unwrap_or_else(|_| bigdecimal::BigDecimal::from(0))
}

/// Конвертирует Option<bigdecimal::BigDecimal> в Option<rust_decimal::Decimal>
pub fn option_bigdecimal_to_decimal(opt: Option<bigdecimal::BigDecimal>) -> Result<Option<rust_decimal::Decimal>, rust_decimal::Error> {
    match opt {
        Some(bd) => Ok(Some(bigdecimal_to_decimal(bd)?)),
        None => Ok(None),
    }
}

/// Конвертирует Option<rust_decimal::Decimal> в Option<bigdecimal::BigDecimal>
pub fn option_decimal_to_bigdecimal(opt: Option<rust_decimal::Decimal>) -> Option<bigdecimal::BigDecimal> {
    opt.map(decimal_to_bigdecimal)
}
