# PostgreSQL Docker Configuration

PostgreSQL конфигурация для проекта MyDriving.

## Параметры подключения

- **Host**: `localhost` (или `postgres` из других контейнеров)
- **Port**: `5432`
- **Database**: `mydriving`
- **Username**: `mydriving`
- **Password**: `sam_reshu`

## Структура

```
postgres/
├── docker-compose.yml    # Docker Compose конфигурация
├── data/                 # Volume для данных PostgreSQL (создается автоматически)
├── logs/                 # Логи PostgreSQL
└── init/                 # Скрипты инициализации (опционально)
```

## Запуск

```bash
# Из папки postgres/
./start.sh

# Или вручную
docker compose up -d
```

**Важно**: Убедитесь, что Docker Desktop запущен перед запуском контейнера!

## Остановка

```bash
docker-compose down
```

## Подключение

### Через psql (из контейнера)

```bash
docker-compose exec postgres psql -U mydriving -d mydriving
```

### Через внешний клиент

```bash
psql -h localhost -p 5432 -U mydriving -d mydriving
```

### Connection String

```
postgresql://mydriving:sam_reshu@localhost:5432/mydriving
```

## Полезные команды

### Проверка статуса

```bash
docker-compose ps
```

### Просмотр логов

```bash
docker-compose logs -f postgres
```

### Выполнение SQL команды

```bash
docker-compose exec postgres psql -U mydriving -d mydriving -c "SELECT version();"
```

### Создание бэкапа

```bash
docker-compose exec postgres pg_dump -U mydriving mydriving > backup.sql
```

### Восстановление из бэкапа

```bash
docker-compose exec -T postgres psql -U mydriving mydriving < backup.sql
```

### Проверка подключения

```bash
./test-connection.sh
```

## Логи

Логи сохраняются в `postgres/logs/`:
- `postgresql-YYYY-MM-DD.log` - ежедневные логи

## Данные

Данные сохраняются в `postgres/data/` - это volume PostgreSQL, не удаляйте его!

## Инициализация

Если нужно выполнить SQL скрипты при первом запуске, поместите их в папку `init/` с расширением `.sql` или `.sh`.

## Health Check

Контейнер имеет health check, который проверяет готовность PostgreSQL каждые 10 секунд.

