-- Скрипт для создания технического админа
-- ИИН: 050902551425
-- Телефон: +77072242949 -> 77072242949 (нормализованный)
-- Email: amiromar.1337@gmail.com
-- ФИО: Омар Амир Арманулы (first_name: Омар, last_name: Амир, middle_name: Арманулы)
-- Пароль: Soldenz_1

INSERT INTO users (
    phone,
    email,
    password_hash,
    first_name,
    last_name,
    middle_name,
    iin,
    role,
    is_active,
    created_at,
    updated_at
) VALUES (
    '77072242949',  -- нормализованный телефон
    'amiromar.1337@gmail.com',
    '$argon2id$v=19$m=19456,t=2,p=1$QCSsolV1prkG7ejifVm+sg$EEs9brO6H/tWFekgGA1Y5LJNwKXczbSOwoOT+p+Dpgw',  -- хеш пароля Soldenz_1
    'Омар',
    'Амир',
    'Арманулы',
    '050902551425',
    'tech_admin',
    true,
    NOW(),
    NOW()
)
ON CONFLICT (phone) DO UPDATE SET
    email = EXCLUDED.email,
    password_hash = EXCLUDED.password_hash,
    first_name = EXCLUDED.first_name,
    last_name = EXCLUDED.last_name,
    middle_name = EXCLUDED.middle_name,
    iin = EXCLUDED.iin,
    role = EXCLUDED.role,
    updated_at = NOW();
