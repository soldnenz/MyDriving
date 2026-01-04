# Быстрый старт PostgreSQL

## 🚀 Запуск

1. **Убедитесь, что Docker Desktop запущен**

2. **Запустите PostgreSQL:**
   ```bash
   cd postgres
   ./start.sh
   ```

3. **Проверьте подключение:**
   ```bash
   ./test-connection.sh
   ```

## 📋 Параметры подключения

- **Host**: `localhost`
- **Port**: `5432`
- **Database**: `mydriving`
- **Username**: `mydriving`
- **Password**: `sam_reshu`

## 🔗 Connection String

```
postgresql://mydriving:sam_reshu@localhost:5432/mydriving
```

## ✅ Проверка работы

```bash
# Подключение через psql
docker compose exec postgres psql -U mydriving -d mydriving

# Выполнение SQL команды
docker compose exec postgres psql -U mydriving -d mydriving -c "SELECT version();"
```

## 📊 Просмотр логов

```bash
docker compose logs -f postgres
```

## 🛑 Остановка

```bash
docker compose down
```

## ⚠️ Важно

- Данные хранятся в папке `postgres/data/` - не удаляйте её!
- При первом запуске инициализация может занять 10-30 секунд
- Health check проверяет готовность каждые 10 секунд

