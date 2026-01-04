# API Документация для Инструкторов (Instructors)

## Общая информация

### Базовый URL
```
/api/instructor
```

### Аутентификация
Все эндпоинты требуют JWT токен в заголовке запроса:
```
Authorization: Bearer {token}
```

Токен получается при успешной авторизации через `/api/auth/login`.

### Формат ответов

**Успешный ответ (200/201):**
```json
{
  "success": true,
  "data": { ... }
}
```

или

```json
{
  "success": true,
  "message": "Текст сообщения"
}
```

**Ошибка:**
```json
{
  "success": false,
  "error": true,
  "code": "ERROR_CODE",
  "message": "Описание ошибки"
}
```

### Форматы данных

- **UUID**: строка в формате `123e4567-e89b-12d3-a456-426614174000`
- **Дата**: строка в формате `YYYY-MM-DD` (например, `2024-12-25`)
- **Время**: строка в формате `HH:MM` (например, `14:30`)
- **DateTime**: строка в формате ISO 8601 (например, `2024-12-25T14:30:00Z`)
- **Decimal**: число с плавающей точкой (цена)
- **Enum**: строка с одним из допустимых значений
- **Weekdays**: массив чисел от 0 до 6, где 0=воскресенье, 1=понедельник, ..., 6=суббота

## Коды ошибок

| Код | Описание | HTTP Status |
|-----|----------|-------------|
| `COMMON_001` | Ошибка базы данных | 500 |
| `COMMON_002` | Ошибка валидации | 400 |
| `COMMON_003` | Не найдено | 404 |
| `COMMON_004` | Не авторизован | 401 |
| `COMMON_005` | Доступ запрещен | 403 |
| `COMMON_006` | Конфликт | 409 |
| `COMMON_007` | Внутренняя ошибка | 500 |
| `INSTRUCTOR_001` | Бронирование не найдено | 404 |
| `INSTRUCTOR_002` | Бронирование не принадлежит инструктору | 403 |
| `INSTRUCTOR_003` | Слишком поздно отметить неявку (>3 часов) | 400 |
| `INSTRUCTOR_004` | Слишком рано отметить неявку (<0 часов) | 400 |
| `INSTRUCTOR_005` | Правило доступности не найдено | 404 |
| `INSTRUCTOR_006` | Исключение доступности не найдено | 404 |
| `INSTRUCTOR_007` | Цены не найдены | 404 |
| `INSTRUCTOR_008` | Настройки инструктора не найдены | 404 |
| `INSTRUCTOR_COMMENT_001` | Комментарий слишком длинный (>1000 символов) | 400 |
| `BOOKING_001` | Неверный формат даты | 400 |
| `BOOKING_002` | Дата в прошлом | 400 |
| `BOOKING_003` | Неверный формат времени | 400 |
| `BOOKING_004` | Дата слишком далеко в будущем | 400 |
| `BOOKING_013` | Невозможно отменить | 400 |
| `BOOKING_014` | Уже отменено | 400 |
| `BOOKING_015` | Уже завершено | 400 |
| `BOOKING_016` | Уже отмечено как no-show | 400 |
| `BOOKING_017` | Невозможно перенести | 400 |
| `BOOKING_018` | Срок переноса истек | 400 |
| `BOOKING_019` | Предложенное время переноса не найдено | 404 |
| `AVAILABILITY_001` | Время начала больше времени окончания | 400 |
| `AVAILABILITY_002` | Дни недели не указаны | 400 |
| `AVAILABILITY_003` | Дата начала больше даты окончания | 400 |
| `AVAILABILITY_004` | Неверная дата | 400 |
| `AVAILABILITY_005` | Неверное время | 400 |
| `PRICING_001` | Цена отрицательная | 400 |
| `PRICING_002` | Цена слишком высокая (>1 000 000) | 400 |
| `PRICING_003` | Цена локации отрицательная | 400 |
| `PRICING_004` | Цена локации слишком высокая (>1 000 000) | 400 |
| `ROLE_001` | Требуется роль инструктора | 403 |
| `ADMIN_006` | Локация не найдена | 404 |
| `DATABASE_001` | Нарушение уникальности | 409 |
| `DATABASE_002` | Нарушение внешнего ключа | 400 |
| `DATABASE_003` | Запись не найдена | 404 |

---

## Эндпоинты

### GET /overview

Получение обзора инструктора: KPI за сегодня, список занятий на сегодня.

#### Request

**Path Parameters:** Нет

**Query Parameters:** Нет

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "kpi": {
      "pending_requests": 3,
      "today_confirmed": 5,
      "free_windows": 0,
      "cancelled_today": 1
    },
    "today": [
      {
        "id": "uuid",
        "student_id": "uuid",
        "instructor_id": "uuid",
        "school_id": "uuid",
        "location_id": "uuid",
        "package_id": "uuid" | null,
        "student_package_id": "uuid" | null,
        "status": "pending" | "confirmed" | "reschedule_requested" | "reschedule_pending" | "completed" | "cancelled" | "no_show" | "late_cancel" | "expired",
        "gearbox": "AT" | "MT",
        "start_time": "2024-12-25T14:30:00Z",
        "end_time": "2024-12-25T15:30:00Z",
        "price": 5000.00 | null,
        "rating": 5 | null,
        "comment": "string" | null,
        "cancellation_reason": "string" | null,
        "reschedule_from_booking_id": "uuid" | null,
        "reschedule_proposed_start": "2024-12-25T14:30:00Z" | null,
        "reschedule_proposed_end": "2024-12-25T15:30:00Z" | null,
        "reschedule_deadline": "2024-12-25T14:30:00Z" | null,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:00:00Z"
      }
    ]
  }
}
```

**Поля:**
- `kpi.pending_requests` (integer) - Количество заявок, ожидающих подтверждения
- `kpi.today_confirmed` (integer) - Количество подтвержденных занятий на сегодня
- `kpi.free_windows` (integer) - Количество свободных окон (TODO: будет реализовано)
- `kpi.cancelled_today` (integer) - Количество отмененных занятий сегодня
- `today` (Booking[]) - Массив бронирований на сегодня

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### GET /schedule

Получение расписания инструктора с возможностью фильтрации по датам.

#### Request

**Path Parameters:** Нет

**Query Parameters:**
- `view` (string, optional) - Вид расписания (не используется)
- `from` (string, optional) - Начальная дата в формате ISO 8601 (например, `2024-01-01T00:00:00Z`)
- `to` (string, optional) - Конечная дата в формате ISO 8601 (например, `2024-12-31T23:59:59Z`)
- `location_id` (UUID, optional) - Фильтр по локации
- `gearbox` (string, optional) - Фильтр по типу КПП: `"AT"` или `"MT"`
- `status` (string, optional) - Фильтр по статусу

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "bookings": [
      {
        "id": "uuid",
        "student_id": "uuid",
        "instructor_id": "uuid",
        "school_id": "uuid",
        "location_id": "uuid",
        "package_id": "uuid" | null,
        "student_package_id": "uuid" | null,
        "status": "pending" | "confirmed" | "reschedule_requested" | "reschedule_pending" | "completed" | "cancelled" | "no_show" | "late_cancel" | "expired",
        "gearbox": "AT" | "MT",
        "start_time": "2024-12-25T14:30:00Z",
        "end_time": "2024-12-25T15:30:00Z",
        "price": 5000.00 | null,
        "rating": 5 | null,
        "comment": "string" | null,
        "cancellation_reason": "string" | null,
        "reschedule_from_booking_id": "uuid" | null,
        "reschedule_proposed_start": "2024-12-25T14:30:00Z" | null,
        "reschedule_proposed_end": "2024-12-25T15:30:00Z" | null,
        "reschedule_deadline": "2024-12-25T14:30:00Z" | null,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:00:00Z"
      }
    ],
    "blocks": []
  }
}
```

**Поля:**
- `bookings` (Booking[]) - Массив бронирований
- `blocks` (array) - Блоки времени (TODO: будет реализовано)

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### GET /requests

Получение списка заявок на занятия (бронирования со статусом `pending`).

#### Request

**Path Parameters:** Нет

**Query Parameters:**
- `status` (string, optional) - Фильтр по статусу (не используется, всегда возвращает `pending`)
- `date_from` (string, optional) - Начальная дата в формате ISO 8601
- `date_to` (string, optional) - Конечная дата в формате ISO 8601
- `type_` (string, optional) - Тип заявки (не используется)
- `location_id` (UUID, optional) - Фильтр по локации (не используется)

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "student_id": "uuid",
      "instructor_id": "uuid",
      "school_id": "uuid",
      "location_id": "uuid",
      "package_id": "uuid" | null,
      "student_package_id": "uuid" | null,
      "status": "pending",
      "gearbox": "AT" | "MT",
      "start_time": "2024-12-25T14:30:00Z",
      "end_time": "2024-12-25T15:30:00Z",
      "price": 5000.00 | null,
      "rating": null,
      "comment": null,
      "cancellation_reason": null,
      "reschedule_from_booking_id": null,
      "reschedule_proposed_start": null,
      "reschedule_proposed_end": null,
      "reschedule_deadline": null,
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /requests/{id}/approve

Одобрение заявки на занятие. Переводит статус бронирования из `pending` в `confirmed`.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID бронирования

**Query Parameters:** Нет

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "ok": true,
    "booking_id": "uuid"
  }
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | INSTRUCTOR_001 | Заявка уже обработана | Бронирование не в статусе `pending` |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /requests/{id}/reject

Отклонение заявки на занятие. Переводит статус бронирования из `pending` в `cancelled`. Если занятие было по пакету, урок возвращается в пакет.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID бронирования

**Query Parameters:** Нет

**Request Body:**
```json
{
  "reason": "string" | null,
  "comment": "string" | null
}
```

**Поля:**
- `reason` (string, optional) - Причина отклонения
- `comment` (string, optional) - Комментарий

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Заявка отклонена"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | INSTRUCTOR_001 | Заявка уже обработана | Бронирование не в статусе `pending` |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /requests/{id}/propose-alternatives

Предложение альтернативных времен для переноса заявки.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID бронирования

**Query Parameters:** Нет

**Request Body:**
```json
{
  "alternatives": [
    {
      "date": "YYYY-MM-DD",
      "time": "HH:MM"
    }
  ]
}
```

**Поля:**
- `alternatives` (array, required) - Массив альтернативных времен
  - `date` (string, required) - Дата в формате YYYY-MM-DD
  - `time` (string, required) - Время в формате HH:MM

**Примечание:** Используется только первое альтернативное время из массива.

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Альтернативное время предложено"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | BOOKING_001 | Неверный формат даты | Неправильный формат `date` |
| 400 | BOOKING_003 | Неверный формат времени | Неправильный формат `time` |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /bookings/{id}/move

Предложение переноса занятия на другое время. Создает запрос на перенос для студента.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID бронирования

**Query Parameters:** Нет

**Request Body:**
```json
{
  "date": "YYYY-MM-DD",
  "time": "HH:MM"
}
```

**Поля:**
- `date` (string, required) - Новая дата в формате YYYY-MM-DD
- `time` (string, required) - Новое время в формате HH:MM

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Перенос предложен курсанту"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | BOOKING_001 | Неверный формат даты | Неправильный формат `date` |
| 400 | BOOKING_003 | Неверный формат времени | Неправильный формат `time` |
| 400 | BOOKING_017 | Невозможно перенести | Бронирование уже завершено или отменено |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /bookings/{id}/complete

Завершение занятия. Переводит статус бронирования в `completed`. Можно завершить только занятия со статусом `confirmed` или `reschedule_pending`, которые уже начались (start_time <= текущее время).

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID бронирования

**Query Parameters:** Нет

**Request Body:**
```json
{
  "comment": "string" | null
}
```

**Поля:**
- `comment` (string, optional) - Комментарий инструктора (максимум 1000 символов)

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Занятие отмечено как проведенное"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | BOOKING_015 | Уже завершено | Бронирование уже в статусе `completed` |
| 400 | BOOKING_017 | Невозможно завершить | Бронирование в недопустимом статусе или еще не началось |
| 400 | INSTRUCTOR_COMMENT_001 | Комментарий слишком длинный | `comment` более 1000 символов |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /bookings/{id}/no-show

Отметка неявки студента. Переводит статус бронирования в `no_show`. Можно отметить только в течение 3 часов после начала занятия и только для занятий со статусом `confirmed` или `pending`.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID бронирования

**Query Parameters:** Нет

**Request Body:**
```json
{
  "comment": "string" | null
}
```

**Поля:**
- `comment` (string, optional) - Комментарий инструктора (максимум 1000 символов)

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Неявка отмечена"
}
```

**Примечание:** Если занятие было по пакету, урок автоматически возвращается в пакет студента.

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | INSTRUCTOR_003 | Слишком поздно отметить неявку | Прошло более 3 часов с начала занятия |
| 400 | INSTRUCTOR_004 | Слишком рано отметить неявку | Занятие еще не началось |
| 400 | BOOKING_016 | Уже отмечено как no-show | Бронирование уже в статусе `no_show` |
| 400 | BOOKING_015 | Уже завершено | Бронирование уже завершено |
| 400 | BOOKING_017 | Невозможно отметить неявку | Бронирование в недопустимом статусе |
| 400 | INSTRUCTOR_COMMENT_001 | Комментарий слишком длинный | `comment` более 1000 символов |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /bookings/{id}/cancel

Отмена занятия инструктором.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID бронирования

**Query Parameters:** Нет

**Request Body:**
```json
{
  "reason": "string" | null
}
```

**Поля:**
- `reason` (string, optional) - Причина отмены

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Занятие отменено"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | BOOKING_013 | Невозможно отменить | Бронирование уже завершено или отменено |
| 400 | BOOKING_014 | Уже отменено | Бронирование уже отменено |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### GET /availability

Получение всех правил и исключений доступности инструктора.

#### Request

**Path Parameters:** Нет

**Query Parameters:** Нет

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "rules": [
      {
        "id": "uuid",
        "instructor_id": "uuid",
        "weekdays": [1, 2, 3, 4, 5],
        "time_from": "09:00:00",
        "time_to": "18:00:00",
        "location_id": "uuid" | null,
        "date_from": "2024-01-01",
        "date_to": "2024-12-31" | null,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:00:00Z"
      }
    ],
    "exceptions": [
      {
        "id": "uuid",
        "instructor_id": "uuid",
        "date_from": "2024-12-25",
        "date_to": "2024-12-25",
        "reason": "Выходной" | null,
        "created_at": "2024-01-01T00:00:00Z",
        "updated_at": "2024-01-01T00:00:00Z"
      }
    ]
  }
}
```

**Поля:**
- `rules` (AvailabilityRule[]) - Правила доступности
  - `weekdays` (integer[]) - Дни недели: 0=воскресенье, 1=понедельник, ..., 6=суббота
  - `time_from` (Time) - Время начала доступности
  - `time_to` (Time) - Время окончания доступности
  - `location_id` (UUID | null) - ID локации (если правило привязано к конкретной локации)
  - `date_from` (Date) - Дата начала действия правила
  - `date_to` (Date | null) - Дата окончания действия правила (null = бессрочно)
- `exceptions` (AvailabilityException[]) - Исключения (блокировки времени)
  - `date_from` (Date) - Начальная дата исключения
  - `date_to` (Date) - Конечная дата исключения
  - `reason` (string | null) - Причина исключения

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /availability

Создание нового правила доступности.

#### Request

**Path Parameters:** Нет

**Query Parameters:** Нет

**Request Body:**
```json
{
  "weekdays": [1, 2, 3, 4, 5],
  "time_from": "09:00",
  "time_to": "18:00",
  "location_id": "uuid" | null,
  "date_from": "2024-01-01",
  "date_to": "2024-12-31" | null
}
```

**Поля:**
- `weekdays` (integer[], required) - Дни недели: 0=воскресенье, 1=понедельник, ..., 6=суббота
- `time_from` (string, required) - Время начала в формате HH:MM
- `time_to` (string, required) - Время окончания в формате HH:MM
- `location_id` (UUID, optional) - ID локации (если правило привязано к конкретной локации)
- `date_from` (string, required) - Дата начала действия в формате YYYY-MM-DD
- `date_to` (string, optional) - Дата окончания действия в формате YYYY-MM-DD (null = бессрочно)

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "instructor_id": "uuid",
    "weekdays": [1, 2, 3, 4, 5],
    "time_from": "09:00:00",
    "time_to": "18:00:00",
    "location_id": "uuid" | null,
    "date_from": "2024-01-01",
    "date_to": "2024-12-31" | null,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 400 | AVAILABILITY_001 | Время начала должно быть меньше времени окончания | `time_from` >= `time_to` |
| 400 | AVAILABILITY_002 | Необходимо выбрать хотя бы один день недели | `weekdays` пустой массив |
| 400 | AVAILABILITY_003 | Дата начала должна быть меньше или равна дате окончания | `date_from` > `date_to` |
| 400 | AVAILABILITY_004 | Неверная дата | Неправильный формат `date_from` или `date_to` |
| 400 | AVAILABILITY_005 | Неверное время | Неправильный формат `time_from` или `time_to` |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### PUT /availability/rules/{id}

Обновление правила доступности.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID правила

**Query Parameters:** Нет

**Request Body:**
```json
{
  "weekdays": [1, 2, 3, 4, 5] | null,
  "time_from": "09:00" | null,
  "time_to": "18:00" | null,
  "location_id": "uuid" | null,
  "date_from": "2024-01-01" | null,
  "date_to": "2024-12-31" | null
}
```

**Поля:** Все поля опциональны. Указываются только те поля, которые нужно обновить.

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Правило обновлено"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_005 | Правило доступности не найдено | `id` не существует или не принадлежит инструктору |
| 400 | AVAILABILITY_001 | Время начала должно быть меньше времени окончания | `time_from` >= `time_to` |
| 400 | AVAILABILITY_002 | Необходимо выбрать хотя бы один день недели | `weekdays` пустой массив |
| 400 | AVAILABILITY_003 | Дата начала должна быть меньше или равна дате окончания | `date_from` > `date_to` |
| 400 | AVAILABILITY_004 | Неверная дата | Неправильный формат даты |
| 400 | AVAILABILITY_005 | Неверное время | Неправильный формат времени |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### DELETE /availability/rules/{id}

Удаление правила доступности.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID правила

**Query Parameters:** Нет

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Правило удалено"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_005 | Правило доступности не найдено | `id` не существует или не принадлежит инструктору |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /availability/exceptions

Создание исключения доступности (блокировка времени).

#### Request

**Path Parameters:** Нет

**Query Parameters:** Нет

**Request Body:**
```json
{
  "date_from": "2024-12-25",
  "date_to": "2024-12-25",
  "reason": "Выходной" | null
}
```

**Поля:**
- `date_from` (string, required) - Начальная дата в формате YYYY-MM-DD
- `date_to` (string, required) - Конечная дата в формате YYYY-MM-DD
- `reason` (string, optional) - Причина исключения

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "instructor_id": "uuid",
    "date_from": "2024-12-25",
    "date_to": "2024-12-25",
    "reason": "Выходной" | null,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 400 | AVAILABILITY_003 | Дата начала должна быть меньше или равна дате окончания | `date_from` > `date_to` |
| 400 | AVAILABILITY_004 | Неверная дата | Неправильный формат `date_from` или `date_to` |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### PUT /availability/exceptions/{id}

Обновление исключения доступности.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID исключения

**Query Parameters:** Нет

**Request Body:**
```json
{
  "date_from": "2024-12-25" | null,
  "date_to": "2024-12-25" | null,
  "reason": "Выходной" | null
}
```

**Поля:** Все поля опциональны. Указываются только те поля, которые нужно обновить.

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Исключение обновлено"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_006 | Исключение доступности не найдено | `id` не существует или не принадлежит инструктору |
| 400 | AVAILABILITY_003 | Дата начала должна быть меньше или равна дате окончания | `date_from` > `date_to` |
| 400 | AVAILABILITY_004 | Неверная дата | Неправильный формат даты |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### DELETE /availability/exceptions/{id}

Удаление исключения доступности.

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID исключения

**Query Parameters:** Нет

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Исключение удалено"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_006 | Исключение доступности не найдено | `id` не существует или не принадлежит инструктору |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /availability/block

Блокировка времени (создание исключения доступности). Алиас для `POST /availability/exceptions`.

#### Request

**Path Parameters:** Нет

**Query Parameters:** Нет

**Request Body:**
```json
{
  "date_from": "2024-12-25",
  "date_to": "2024-12-25",
  "reason": "Выходной" | null
}
```

**Поля:** Аналогично `POST /availability/exceptions`

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "id": "uuid",
    "instructor_id": "uuid",
    "date_from": "2024-12-25",
    "date_to": "2024-12-25",
    "reason": "Выходной" | null,
    "created_at": "2024-01-01T00:00:00Z",
    "updated_at": "2024-01-01T00:00:00Z"
  }
}
```

#### Возможные ошибки

Аналогично `POST /availability/exceptions`

---

## Дополнительные эндпоинты

### GET /pricing

Получение цен инструктора (базовые цены и цены по локациям).

**Базовый URL:** `/api/instructor`

#### Request

**Path Parameters:** Нет

**Query Parameters:** Нет

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": {
    "base": {
      "at": 5000.00,
      "mt": 4500.00
    },
    "per_location": [
      {
        "location": {
          "id": "uuid",
          "name": "Автодром Центральный",
          "address": "ул. Примерная, 1"
        },
        "at": 5500.00,
        "mt": 5000.00
      }
    ]
  }
}
```

**Поля:**
- `base.at` (Decimal) - Базовая цена за занятие на АКПП
- `base.mt` (Decimal) - Базовая цена за занятие на МКПП
- `per_location` (array) - Цены по локациям
  - `location.id` (UUID) - ID локации
  - `location.name` (string) - Название локации
  - `location.address` (string) - Адрес локации
  - `at` (Decimal) - Цена на АКПП для этой локации
  - `mt` (Decimal) - Цена на МКПП для этой локации

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_008 | Настройки инструктора не найдены | Инструктор не имеет настроек |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### PUT /pricing

Обновление цен инструктора.

**Базовый URL:** `/api/instructor`

#### Request

**Path Parameters:** Нет

**Query Parameters:** Нет

**Request Body:**
```json
{
  "base": {
    "at": 5000.00,
    "mt": 4500.00
  },
  "per_location": [
    {
      "location": {
        "id": "uuid"
      },
      "at": 5500.00,
      "mt": 5000.00
    }
  ]
}
```

**Поля:**
- `base.at` (Decimal, required) - Базовая цена за занятие на АКПП (должна быть > 0 и <= 1 000 000)
- `base.mt` (Decimal, required) - Базовая цена за занятие на МКПП (должна быть > 0 и <= 1 000 000)
- `per_location` (array, optional) - Цены по локациям
  - `location.id` (UUID, required) - ID локации
  - `at` (Decimal, required) - Цена на АКПП для этой локации (должна быть > 0 и <= 1 000 000)
  - `mt` (Decimal, required) - Цена на МКПП для этой локации (должна быть > 0 и <= 1 000 000)

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Цены обновлены"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 400 | PRICING_001 | Цены должны быть положительными | `base.at` или `base.mt` <= 0 |
| 400 | PRICING_002 | Цена слишком высокая (максимум 1 000 000) | `base.at` или `base.mt` > 1 000 000 |
| 400 | PRICING_003 | Цены должны быть положительными | Цена локации <= 0 |
| 400 | PRICING_004 | Цена слишком высокая (максимум 1 000 000) | Цена локации > 1 000 000 |
| 404 | INSTRUCTOR_008 | Настройки инструктора не найдены | Инструктор не имеет настроек |
| 404 | ADMIN_006 | Локация не найдена | `location.id` не существует или инструктор не привязан к ней |
| 400 | DATABASE_002 | Нарушение внешнего ключа | Локация не существует |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### GET /sessions

Получение списка сессий (занятий) инструктора с возможностью фильтрации.

**Базовый URL:** `/api/instructor`

#### Request

**Path Parameters:** Нет

**Query Parameters:**
- `status` (string, optional) - Фильтр по статусу: `upcoming`, `done`, `no_show`, `late_cancel`
- `from` (string, optional) - Начальная дата в формате ISO 8601
- `to` (string, optional) - Конечная дата в формате ISO 8601

**Request Body:** Нет

#### Response

**200 OK:**
```json
{
  "success": true,
  "data": [
    {
      "id": "uuid",
      "student_id": "uuid",
      "instructor_id": "uuid",
      "school_id": "uuid",
      "location_id": "uuid",
      "package_id": "uuid" | null,
      "student_package_id": "uuid" | null,
      "status": "pending" | "confirmed" | "reschedule_requested" | "reschedule_pending" | "completed" | "cancelled" | "no_show" | "late_cancel" | "expired",
      "gearbox": "AT" | "MT",
      "start_time": "2024-12-25T14:30:00Z",
      "end_time": "2024-12-25T15:30:00Z",
      "price": 5000.00 | null,
      "rating": 5 | null,
      "comment": "string" | null,
      "cancellation_reason": "string" | null,
      "reschedule_from_booking_id": "uuid" | null,
      "reschedule_proposed_start": "2024-12-25T14:30:00Z" | null,
      "reschedule_proposed_end": "2024-12-25T15:30:00Z" | null,
      "reschedule_deadline": "2024-12-25T14:30:00Z" | null,
      "created_at": "2024-01-01T00:00:00Z",
      "updated_at": "2024-01-01T00:00:00Z"
    }
  ]
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

### POST /sessions/{id}/status

Обновление статуса сессии (занятия). Позволяет завершить занятие или отметить неявку.

**Базовый URL:** `/api/instructor`

#### Request

**Path Parameters:**
- `id` (UUID, required) - ID сессии (бронирования)

**Query Parameters:** Нет

**Request Body:**
```json
{
  "status": "done" | "no_show",
  "comment": "string" | null
}
```

**Поля:**
- `status` (string, required) - Новый статус: `"done"` (завершено) или `"no_show"` (неявка)
- `comment` (string, optional) - Комментарий инструктора

#### Response

**200 OK:**
```json
{
  "success": true,
  "message": "Занятие отмечено как проведенное" | "Неявка отмечена"
}
```

#### Возможные ошибки

| HTTP Status | ErrorCode | Сообщение | Когда возникает |
|-------------|-----------|-----------|-----------------|
| 404 | INSTRUCTOR_001 | Бронирование не найдено | `id` не существует |
| 403 | INSTRUCTOR_002 | Бронирование не принадлежит инструктору | Бронирование принадлежит другому инструктору |
| 400 | BOOKING_001 | Неверный статус | `status` не равен `"done"` или `"no_show"` |
| 400 | BOOKING_015 | Уже завершено | Попытка завершить уже завершенное занятие |
| 400 | BOOKING_016 | Уже отмечено как no-show | Попытка отметить неявку повторно |
| 400 | INSTRUCTOR_003 | Слишком поздно отметить неявку | Прошло более 3 часов с начала занятия |
| 400 | INSTRUCTOR_COMMENT_001 | Комментарий слишком длинный | `comment` более 1000 символов |
| 401 | COMMON_004 | Пользователь не авторизован | Отсутствует или неверный токен |
| 403 | ROLE_001 | Требуется роль инструктора | Пользователь не является инструктором |

---

## Статусы бронирования

| Статус | Описание |
|--------|----------|
| `pending` | Ожидает подтверждения инструктором |
| `confirmed` | Подтверждено инструктором |
| `reschedule_requested` | Запрошен перенос студентом |
| `reschedule_pending` | Ожидает подтверждения переноса |
| `completed` | Занятие завершено |
| `cancelled` | Отменено |
| `no_show` | Студент не явился |
| `late_cancel` | Отменено менее чем за 24 часа |
| `expired` | Истек срок действия |

---

## Дни недели для правил доступности

| Значение | День недели |
|----------|-------------|
| 0 | Воскресенье |
| 1 | Понедельник |
| 2 | Вторник |
| 3 | Среда |
| 4 | Четверг |
| 5 | Пятница |
| 6 | Суббота |

---

## Типы КПП

| Значение | Описание |
|----------|----------|
| `AT` | Автоматическая коробка передач (АКПП) |
| `MT` | Механическая коробка передач (МКПП) |

