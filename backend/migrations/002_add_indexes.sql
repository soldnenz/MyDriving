-- Добавление индексов для оптимизации запросов

-- Индекс для быстрого поиска бронирований по инструктору и времени
CREATE INDEX IF NOT EXISTS idx_bookings_instructor_start_time 
ON bookings(instructor_id, start_time);

-- Индекс для поиска активных пакетов студента
CREATE INDEX IF NOT EXISTS idx_student_packages_student_package_valid 
ON student_packages(student_id, package_id, valid_until);

-- Индекс для поиска пользователей по телефону (уникальность уже есть, но индекс ускорит поиск)
CREATE INDEX IF NOT EXISTS idx_users_phone 
ON users(phone);

-- Индекс для уведомлений (поиск непрочитанных, сортировка по дате)
CREATE INDEX IF NOT EXISTS idx_notifications_user_read_created 
ON notifications(user_id, is_read, created_at);

