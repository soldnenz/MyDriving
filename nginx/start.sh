#!/bin/bash

# Скрипт для запуска nginx в Docker

set -e

echo "🚀 Запуск Nginx Docker контейнера..."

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

# Создаем папку для логов если её нет
mkdir -p logs

# Запускаем контейнер
if docker compose version &> /dev/null; then
    docker compose up -d --build
else
    docker-compose up -d --build
fi

echo "✅ Nginx запущен!"
echo ""
echo "📋 Полезные команды:"
echo "  Проверка статуса: docker-compose ps"
echo "  Просмотр логов: docker-compose logs -f nginx"
echo "  Остановка: docker-compose down"
echo "  Перезагрузка конфига: docker-compose exec nginx nginx -s reload"
echo ""
echo "🌐 Доступные URL:"
echo "  Frontend: http://localhost"
echo "  Backend:  http://api.localhost"

