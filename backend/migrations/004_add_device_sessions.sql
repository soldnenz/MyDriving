-- Миграция: Добавление таблицы для управления сессиями устройств
-- Ограничение одновременных активных устройств: 1 для админов/менеджеров/инструкторов, 3 для студентов

CREATE TABLE IF NOT EXISTS device_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_id VARCHAR(255) NOT NULL, -- Уникальный идентификатор устройства (генерируется на клиенте)
    device_info TEXT, -- Дополнительная информация об устройстве (user agent, OS, etc.)
    last_activity TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT device_sessions_user_device_unique UNIQUE (user_id, device_id)
);

CREATE INDEX IF NOT EXISTS idx_device_sessions_user_id ON device_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_device_sessions_last_activity ON device_sessions(last_activity);
CREATE INDEX IF NOT EXISTS idx_device_sessions_user_activity ON device_sessions(user_id, last_activity DESC);

-- Функция для автоматического обновления last_activity
CREATE OR REPLACE FUNCTION update_device_session_activity()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_activity = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Триггер для автоматического обновления last_activity
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_device_sessions_activity') THEN
        CREATE TRIGGER update_device_sessions_activity
        BEFORE UPDATE ON device_sessions
        FOR EACH ROW 
        WHEN (OLD.last_activity IS DISTINCT FROM NEW.last_activity)
        EXECUTE FUNCTION update_device_session_activity();
    END IF;
END$$;

