-- Миграция: Пересоздание таблицы cities с полем name_kz и добавление данных

-- ВАЖНО: Эта миграция удаляет все существующие данные в таблице cities!
-- Если нужно сохранить данные, сначала выполните бэкап.

-- Удаляем старую таблицу (CASCADE удалит все связанные данные в других таблицах)
DROP TABLE IF EXISTS cities CASCADE;

-- Создаем новую таблицу с полем name_kz
CREATE TABLE cities (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name_ru VARCHAR(100) NOT NULL,
    name_en VARCHAR(100) NOT NULL,
    name_kz VARCHAR(100) NOT NULL,
    timezone VARCHAR(64) NOT NULL, -- IANA timezone
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Добавляем реальные данные: Алматы и Астана
INSERT INTO cities (name_ru, name_en, name_kz, timezone) VALUES
    ('Алматы', 'Almaty', 'Алматы', 'Asia/Almaty'),
    ('Астана', 'Astana', 'Астана', 'Asia/Almaty');

-- Создаем уникальные функциональные индексы для обеспечения уникальности имен
-- Эти индексы также обеспечивают быстрый поиск
CREATE UNIQUE INDEX IF NOT EXISTS idx_cities_name_ru_uniq ON cities USING btree (LOWER(name_ru));
CREATE UNIQUE INDEX IF NOT EXISTS idx_cities_name_en_uniq ON cities USING btree (LOWER(name_en));
CREATE UNIQUE INDEX IF NOT EXISTS idx_cities_name_kz_uniq ON cities USING btree (LOWER(name_kz));

