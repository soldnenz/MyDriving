-- Миграция: Добавление недостающих значений в enum user_role
-- Добавляет city_manager и school_manager, если они еще не существуют

DO $$
BEGIN
    -- Проверяем и добавляем 'city_manager', если его нет
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'city_manager' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
    ) THEN
        ALTER TYPE user_role ADD VALUE 'city_manager';
    END IF;

    -- Проверяем и добавляем 'school_manager', если его нет
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'school_manager' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
    ) THEN
        ALTER TYPE user_role ADD VALUE 'school_manager';
    END IF;

    -- Проверяем и добавляем 'tech_admin', если его нет
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'tech_admin' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
    ) THEN
        ALTER TYPE user_role ADD VALUE 'tech_admin';
    END IF;
END$$;
