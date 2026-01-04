#!/bin/bash

# Скрипт для проверки подключения к PostgreSQL

set -e

echo "🔍 Проверка подключения к PostgreSQL..."

# Проверяем, запущен ли контейнер
if ! docker ps | grep -q mydriving-postgres; then
    echo "❌ Контейнер PostgreSQL не запущен!"
    echo "   Запустите: cd postgres && docker compose up -d"
    exit 1
fi

echo "✅ Контейнер запущен"

# Проверяем health check
HEALTH=$(docker inspect --format='{{.State.Health.Status}}' mydriving-postgres 2>/dev/null || echo "unknown")

if [ "$HEALTH" = "healthy" ]; then
    echo "✅ Health check: healthy"
elif [ "$HEALTH" = "starting" ]; then
    echo "⏳ Health check: starting (подождите немного)"
else
    echo "⚠️  Health check: $HEALTH"
fi

# Пытаемся подключиться
echo ""
echo "🔌 Попытка подключения к базе данных..."

if docker compose exec -T postgres psql -U mydriving -d mydriving -c "SELECT version();" > /dev/null 2>&1; then
    echo "✅ Подключение успешно!"
    echo ""
    echo "📊 Информация о базе данных:"
    docker compose exec -T postgres psql -U mydriving -d mydriving -c "SELECT version();" | head -3
    echo ""
    echo "📋 Список баз данных:"
    docker compose exec -T postgres psql -U mydriving -d mydriving -c "\l" | grep mydriving
    echo ""
    echo "✅ PostgreSQL готов к работе!"
else
    echo "❌ Не удалось подключиться к базе данных"
    echo "   Проверьте логи: docker compose logs postgres"
    exit 1
fi




