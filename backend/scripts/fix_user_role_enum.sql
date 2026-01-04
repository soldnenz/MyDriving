-- Скрипт для добавления недостающих значений в enum user_role
-- Выполните этот скрипт напрямую в базе данных

DO $$
BEGIN
    -- Проверяем и добавляем 'city_manager', если его нет
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'city_manager' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
    ) THEN
        ALTER TYPE user_role ADD VALUE 'city_manager';
        RAISE NOTICE 'Добавлено значение city_manager в enum user_role';
    ELSE
        RAISE NOTICE 'Значение city_manager уже существует в enum user_role';
    END IF;

    -- Проверяем и добавляем 'school_manager', если его нет
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'school_manager' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
    ) THEN
        ALTER TYPE user_role ADD VALUE 'school_manager';
        RAISE NOTICE 'Добавлено значение school_manager в enum user_role';
    ELSE
        RAISE NOTICE 'Значение school_manager уже существует в enum user_role';
    END IF;

    -- Проверяем и добавляем 'tech_admin', если его нет
    IF NOT EXISTS (
        SELECT 1 FROM pg_enum 
        WHERE enumlabel = 'tech_admin' 
        AND enumtypid = (SELECT oid FROM pg_type WHERE typname = 'user_role')
    ) THEN
        ALTER TYPE user_role ADD VALUE 'tech_admin';
        RAISE NOTICE 'Добавлено значение tech_admin в enum user_role';
    ELSE
        RAISE NOTICE 'Значение tech_admin уже существует в enum user_role';
    END IF;
END$$;

