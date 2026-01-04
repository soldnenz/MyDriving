# Nginx Docker Configuration

Модульная конфигурация Nginx в Docker для проекта MyDriving.

## Структура

```
nginx/
├── Dockerfile              # Docker образ nginx
├── docker-compose.yml      # Docker Compose конфигурация
├── nginx.conf              # Основной конфиг nginx
├── conf.d/                 # Модульные конфиги
│   ├── frontend.conf       # Конфиг для фронтенда (localhost)
│   └── backend.conf        # Конфиг для бэкенда (api.localhost)
├── logrotate.d/            # Конфигурация ротации логов
│   └── nginx               # Настройки logrotate
└── logs/                   # Директория для логов (создается автоматически)
```

## Запуск

```bash
# Из папки nginx/
docker-compose up -d

# Или из корня проекта
cd nginx && docker-compose up -d
```

## Остановка

```bash
docker-compose down
```

## Логи

Логи сохраняются в `nginx/logs/`:
- `access.log` - общий access log
- `error.log` - общий error log
- `frontend-access.log` - логи фронтенда
- `frontend-error.log` - ошибки фронтенда
- `backend-access.log` - логи бэкенда
- `backend-error.log` - ошибки бэкенда

## Ротация логов

Логи ротируются автоматически каждый день через logrotate:
- Хранятся 14 дней
- Сжимаются после ротации
- Ротация происходит в 00:00 UTC

## Конфигурация

### Frontend
- URL: `http://localhost`
- Проксируется на: `http://host.docker.internal:3000`

### Backend
- URL: `http://api.localhost`
- Проксируется на: `http://host.docker.internal:8080`

## Когда фронтенд и бэкенд будут готовы

Раскомментируйте соответствующие сервисы в `docker-compose.yml` и измените `proxy_pass` в конфигах с `host.docker.internal` на имена сервисов:

```nginx
# Вместо
proxy_pass http://host.docker.internal:3000;

# Используйте
proxy_pass http://frontend:3000;
```

## Проверка конфигурации

```bash
docker-compose exec nginx nginx -t
```

## Перезагрузка конфигурации

```bash
docker-compose exec nginx nginx -s reload
```

