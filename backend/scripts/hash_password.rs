// Простой скрипт для хеширования пароля
// Использование: cargo run --bin hash_password -- <password>

use argon2::{Argon2, PasswordHasher};
use argon2::password_hash::{rand_core::OsRng, SaltString};

fn main() {
    let args: Vec<String> = std::env::args().collect();
    if args.len() < 2 {
        eprintln!("Использование: cargo run --bin hash_password -- <password>");
        std::process::exit(1);
    }
    
    let password = &args[1];
    let salt = SaltString::generate(&mut OsRng);
    let argon2 = Argon2::default();
    let password_hash = argon2
        .hash_password(password.as_bytes(), &salt)
        .expect("Ошибка при хешировании пароля");
    
    println!("{}", password_hash);
}

