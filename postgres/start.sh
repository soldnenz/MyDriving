#!/bin/bash

# Скрипт для запуска PostgreSQL в Docker

set -e

echo "🐘 Запуск PostgreSQL Docker контейнера..."

# Проверяем наличие Docker
if ! command -v docker &> /dev/null; then
    echo "❌ Docker не установлен. Установите Docker Desktop."
    exit 1
fi

# Проверяем наличие docker-compose
if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
    echo "❌ docker-compose не найден."
    exit 1
fi

# Проверяем, что Docker daemon запущен
if ! docker info &> /dev/null; then
    echo "❌ Docker daemon не запущен!"
    echo "   Запустите Docker Desktop и попробуйте снова."
    exit 1
fi

# Создаем необходимые папки
mkdir -p logs init

# Очищаем папку data от служебных файлов macOS/Linux если она пустая или содержит только .DS_Store/.gitkeep
if [ -d "data" ]; then
    # Удаляем служебные файлы, которые могут мешать инициализации PostgreSQL
    find data -maxdepth 1 -name ".DS_Store" -delete 2>/dev/null || true
    find data -maxdepth 1 -name ".gitkeep" -delete 2>/dev/null || true
    
    # Если папка содержит только служебные файлы или пуста, оставляем как есть
    # PostgreSQL сам создаст нужные файлы при инициализации
else
    mkdir -p data
fi

# Проверяем существование сети (если используется общая сеть)
if ! docker network inspect mydriving-network &> /dev/null; then
    echo "📡 Создание сети mydriving-network..."
    docker network create mydriving-network
fi

# Запускаем контейнер
if docker compose version &> /dev/null; then
    docker compose up -d
else
    docker-compose up -d
fi

echo "⏳ Ожидание запуска PostgreSQL..."
sleep 5

# Проверяем статус
if docker compose version &> /dev/null; then
    HEALTH=$(docker compose ps postgres | grep -o "healthy\|unhealthy" || echo "starting")
else
    HEALTH=$(docker-compose ps postgres | grep -o "healthy\|unhealthy" || echo "starting")
fi

if [ "$HEALTH" = "healthy" ] || [ "$HEALTH" = "starting" ]; then
    echo "✅ PostgreSQL запущен!"
    echo ""
    echo "📋 Параметры подключения:"
    echo "  Host:     localhost"
    echo "  Port:     5432"
    echo "  Database: mydriving"
    echo "  Username: mydriving"
    echo "  Password: sam_reshu"
    echo ""
    echo "📋 Полезные команды:"
    echo "  Проверка статуса: docker-compose ps"
    echo "  Просмотр логов: docker-compose logs -f postgres"
    echo "  Подключение: docker-compose exec postgres psql -U mydriving -d mydriving"
    echo "  Остановка: docker-compose down"
    echo ""
    echo "🔗 Connection String:"
    echo "  postgresql://mydriving:sam_reshu@localhost:5432/mydriving"
else
    echo "⚠️  PostgreSQL запускается, но еще не готов. Проверьте логи:"
    echo "  docker-compose logs postgres"
fi

