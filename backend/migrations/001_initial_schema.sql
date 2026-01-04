-- Миграция: Начальная схема базы данных
-- Создание всех основных таблиц для системы MyDriving

-- Расширения PostgreSQL
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm"; -- Для полнотекстового поиска

-- Таблица городов
CREATE TABLE IF NOT EXISTS cities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_ru VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    timezone VARCHAR(64) NOT NULL, -- IANA timezone
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT cities_name_ru_uniq UNIQUE (LOWER(name_ru)),
    CONSTRAINT cities_name_en_uniq UNIQUE (LOWER(name_en))
);

-- Таблица автодромов (локаций)
CREATE TABLE IF NOT EXISTS locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    address TEXT NOT NULL,
    city_id UUID REFERENCES cities(id) ON DELETE RESTRICT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Таблица ролей пользователей
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'user_role') THEN
        CREATE TYPE user_role AS ENUM (
            'student',           -- Курсант
            'instructor',        -- Инструктор
            'school_admin',      -- Админ автошколы
            'system_admin',      -- Админ системы MyDriving
            'tech_admin',        -- Технический админ (full)
            'city_manager',      -- Управляющий по городам автошколы
            'school_manager'     -- Менеджер по городам (read-only)
        );
    END IF;
END$$;

-- Таблица пользователей
CREATE TABLE IF NOT EXISTS users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    phone VARCHAR(20) NOT NULL UNIQUE,
    email VARCHAR(255) UNIQUE,
    password_hash VARCHAR(255), -- NULL для курсантов без пароля (SMS auth в будущем)
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    middle_name VARCHAR(100),
    iin VARCHAR(12), -- ИИН (12 цифр), только для не-курсантов
    avatar_url TEXT,
    role user_role NOT NULL,
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT iin_check CHECK (iin IS NULL OR (LENGTH(iin) = 12 AND iin ~ '^[0-9]{12}$')),
    CONSTRAINT email_check CHECK (email IS NULL OR email ~* '^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$'),
    CONSTRAINT name_check CHECK (
        first_name ~ '^[А-Яа-яA-Za-zӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]+$' AND
        last_name ~ '^[А-Яа-яA-Za-zӘәҒғҚқҢңӨөҰұҮүҺһІі\s-]+$'
    )
);

-- Индексы для users
CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email) WHERE email IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_iin ON users(iin) WHERE iin IS NOT NULL;

-- Таблица автошкол
CREATE TABLE IF NOT EXISTS schools (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(200) NOT NULL,
    bin VARCHAR(12) UNIQUE, -- БИН автошколы
    phone VARCHAR(20) NOT NULL,
    logo_url TEXT,
    is_active BOOLEAN NOT NULL DEFAULT false, -- Активна только если есть хотя бы 1 валидный инструктор
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Связь автошкол с городами (многие ко многим)
CREATE TABLE IF NOT EXISTS school_cities (
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    city_id UUID REFERENCES cities(id) ON DELETE CASCADE,
    PRIMARY KEY (school_id, city_id)
);

-- Таблица связи пользователей с автошколами (для инструкторов и админов автошкол)
CREATE TABLE IF NOT EXISTS user_schools (
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    is_primary BOOLEAN NOT NULL DEFAULT false, -- Основная школа
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    PRIMARY KEY (user_id, school_id)
);

-- Таблица управляющих по городам (city_manager) для школ
CREATE TABLE IF NOT EXISTS school_city_admins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    city_id UUID REFERENCES cities(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, school_id, city_id)
);

-- Таблица менеджеров по городам (school_manager) для школ
CREATE TABLE IF NOT EXISTS school_city_managers (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    city_id UUID REFERENCES cities(id) ON DELETE CASCADE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(user_id, school_id, city_id)
);

-- Таблица автомобилей
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'gearbox_type') THEN
        CREATE TYPE gearbox_type AS ENUM ('AT', 'MT'); -- АКПП, МКПП
    END IF;
END$$;

CREATE TABLE IF NOT EXISTS vehicles (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instructor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    make VARCHAR(100) NOT NULL,
    model VARCHAR(100) NOT NULL,
    year INTEGER NOT NULL CHECK (year >= 1900 AND year <= EXTRACT(YEAR FROM NOW()) + 1),
    plate VARCHAR(20) NOT NULL,
    gearbox gearbox_type NOT NULL,
    is_default BOOLEAN NOT NULL DEFAULT false,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Таблица связи инструкторов с локациями (автодромами)
CREATE TABLE IF NOT EXISTS instructor_locations (
    instructor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    PRIMARY KEY (instructor_id, location_id)
);

-- Таблица настроек инструкторов (цена, длительность занятия, перерыв)
CREATE TABLE IF NOT EXISTS instructor_settings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instructor_id UUID REFERENCES users(id) ON DELETE CASCADE UNIQUE,
    lesson_duration_minutes INTEGER NOT NULL CHECK (lesson_duration_minutes >= 30 AND lesson_duration_minutes <= 120),
    break_duration_minutes INTEGER NOT NULL DEFAULT 0 CHECK (break_duration_minutes >= 0 AND break_duration_minutes <= 60),
    base_price_at DECIMAL(10, 2) NOT NULL CHECK (base_price_at >= 0), -- Базовая цена для АКПП
    base_price_mt DECIMAL(10, 2) NOT NULL CHECK (base_price_mt >= 0), -- Базовая цена для МКПП
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Таблица цен инструкторов по локациям
CREATE TABLE IF NOT EXISTS instructor_location_prices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instructor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    price_at DECIMAL(10, 2) NOT NULL CHECK (price_at >= 0),
    price_mt DECIMAL(10, 2) NOT NULL CHECK (price_mt >= 0),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE(instructor_id, location_id)
);

-- Таблица правил доступности инструкторов
CREATE TABLE IF NOT EXISTS availability_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instructor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    weekdays INTEGER[] NOT NULL CHECK (array_length(weekdays, 1) > 0), -- 0=воскресенье, 1=понедельник, ..., 6=суббота
    time_from TIME NOT NULL,
    time_to TIME NOT NULL,
    location_id UUID REFERENCES locations(id) ON DELETE SET NULL,
    date_from DATE NOT NULL,
    date_to DATE, -- NULL означает бессрочно
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT time_check CHECK (time_from < time_to)
);

-- Таблица исключений (периоды недоступности)
CREATE TABLE IF NOT EXISTS availability_exceptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    instructor_id UUID REFERENCES users(id) ON DELETE CASCADE,
    date_from DATE NOT NULL,
    date_to DATE NOT NULL,
    reason TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT date_check CHECK (date_from <= date_to)
);

-- Таблица пакетов уроков
CREATE TABLE IF NOT EXISTS packages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    school_id UUID REFERENCES schools(id) ON DELETE CASCADE,
    name VARCHAR(200) NOT NULL,
    lessons_count INTEGER NOT NULL CHECK (lessons_count > 0),
    valid_days INTEGER NOT NULL CHECK (valid_days > 0 AND valid_days <= 365), -- Срок действия в днях
    price DECIMAL(10, 2) NOT NULL CHECK (price >= 0),
    gearbox gearbox_type NOT NULL,
    max_booking_days INTEGER NOT NULL DEFAULT 365 CHECK (max_booking_days > 0 AND max_booking_days <= 365),
    is_active BOOLEAN NOT NULL DEFAULT true,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Таблица купленных пакетов курсантами
CREATE TABLE IF NOT EXISTS student_packages (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    package_id UUID REFERENCES packages(id) ON DELETE RESTRICT,
    lessons_total INTEGER NOT NULL,
    lessons_used INTEGER NOT NULL DEFAULT 0,
    lessons_remaining INTEGER NOT NULL,
    valid_until DATE NOT NULL,
    purchased_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT lessons_check CHECK (lessons_total = lessons_used + lessons_remaining)
);

-- Типы статусов бронирований
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'booking_status') THEN
        CREATE TYPE booking_status AS ENUM (
            'pending',           -- Ожидает подтверждения инструктора
            'confirmed',         -- Подтверждено
            'reschedule_requested', -- Запрошен перенос (инструктором)
            'reschedule_pending',   -- Ожидает подтверждения переноса курсантом
            'completed',         -- Проведено
            'cancelled',         -- Отменено
            'no_show',           -- Неявка
            'late_cancel',       -- Поздняя отмена
            'expired'            -- Просрочено (не подтвержден перенос)
        );
    END IF;
END$$;

-- Таблица бронирований
CREATE TABLE IF NOT EXISTS bookings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    instructor_id UUID REFERENCES users(id) ON DELETE RESTRICT,
    school_id UUID REFERENCES schools(id) ON DELETE RESTRICT,
    location_id UUID REFERENCES locations(id) ON DELETE RESTRICT,
    package_id UUID REFERENCES packages(id) ON DELETE SET NULL, -- NULL если одно занятие
    student_package_id UUID REFERENCES student_packages(id) ON DELETE SET NULL,
    status booking_status NOT NULL DEFAULT 'pending',
    gearbox gearbox_type NOT NULL,
    start_time TIMESTAMPTZ NOT NULL,
    end_time TIMESTAMPTZ NOT NULL,
    price DECIMAL(10, 2), -- NULL если из пакета
    rating INTEGER CHECK (rating IS NULL OR (rating >= 1 AND rating <= 5)),
    comment TEXT, -- Комментарий инструктора после занятия
    cancellation_reason TEXT, -- Причина отмены
    reschedule_from_booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL, -- Если это перенос
    reschedule_proposed_start TIMESTAMPTZ, -- Предложенное время для переноса
    reschedule_proposed_end TIMESTAMPTZ,
    reschedule_deadline TIMESTAMPTZ, -- Дедлайн для подтверждения переноса
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT time_check CHECK (start_time < end_time),
    CONSTRAINT reschedule_check CHECK (
        (reschedule_proposed_start IS NULL AND reschedule_proposed_end IS NULL AND reschedule_deadline IS NULL) OR
        (reschedule_proposed_start IS NOT NULL AND reschedule_proposed_end IS NOT NULL AND reschedule_deadline IS NOT NULL)
    )
);

-- Индексы для bookings
CREATE INDEX IF NOT EXISTS idx_bookings_student ON bookings(student_id);
CREATE INDEX IF NOT EXISTS idx_bookings_instructor ON bookings(instructor_id);
CREATE INDEX IF NOT EXISTS idx_bookings_status ON bookings(status);
CREATE INDEX IF NOT EXISTS idx_bookings_start_time ON bookings(start_time);
CREATE INDEX IF NOT EXISTS idx_bookings_end_time ON bookings(end_time);
CREATE INDEX IF NOT EXISTS idx_bookings_school ON bookings(school_id);

-- Таблица истории отмен (для защиты от злоупотреблений)
CREATE TABLE IF NOT EXISTS cancellation_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    booking_id UUID REFERENCES bookings(id) ON DELETE CASCADE,
    student_id UUID REFERENCES users(id) ON DELETE CASCADE,
    cancelled_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    reason TEXT,
    hours_before_lesson INTEGER, -- За сколько часов до урока отменено
    lesson_returned BOOLEAN NOT NULL DEFAULT true -- Вернулся ли урок в пакет/баланс
);

-- Таблица уведомлений
CREATE TABLE IF NOT EXISTS notifications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    message TEXT NOT NULL,
    type VARCHAR(50) NOT NULL, -- 'booking', 'cancellation', 'reschedule', etc.
    is_read BOOLEAN NOT NULL DEFAULT false,
    related_booking_id UUID REFERENCES bookings(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read) WHERE is_read = false;

-- Таблица заявок от автошкол (для подключения к системе)
CREATE TABLE IF NOT EXISTS school_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    school_name VARCHAR(200) NOT NULL,
    bin VARCHAR(12) NOT NULL,
    phone VARCHAR(20) NOT NULL,
    contact_person VARCHAR(200),
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    processed_by UUID REFERENCES users(id) ON DELETE SET NULL, -- Админ системы
    processed_at TIMESTAMPTZ,
    notes TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Функция для автоматического обновления updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Триггеры для автоматического обновления updated_at
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_users_updated_at') THEN
        CREATE TRIGGER update_users_updated_at
        BEFORE UPDATE ON users
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_schools_updated_at') THEN
        CREATE TRIGGER update_schools_updated_at
        BEFORE UPDATE ON schools
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_bookings_updated_at') THEN
        CREATE TRIGGER update_bookings_updated_at
        BEFORE UPDATE ON bookings
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_packages_updated_at') THEN
        CREATE TRIGGER update_packages_updated_at
        BEFORE UPDATE ON packages
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_student_packages_updated_at') THEN
        CREATE TRIGGER update_student_packages_updated_at
        BEFORE UPDATE ON student_packages
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_instructor_settings_updated_at') THEN
        CREATE TRIGGER update_instructor_settings_updated_at
        BEFORE UPDATE ON instructor_settings
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_availability_rules_updated_at') THEN
        CREATE TRIGGER update_availability_rules_updated_at
        BEFORE UPDATE ON availability_rules
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_availability_exceptions_updated_at') THEN
        CREATE TRIGGER update_availability_exceptions_updated_at
        BEFORE UPDATE ON availability_exceptions
        FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END$$;

-- Вставка начальных данных: город Астана
INSERT INTO cities (name) VALUES ('Астана') ON CONFLICT (name) DO NOTHING;

