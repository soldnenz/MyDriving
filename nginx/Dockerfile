FROM nginx:alpine

# Устанавливаем logrotate и cron для ротации логов
RUN apk add --no-cache logrotate dcron tzdata

# Копируем основной конфигурационный файл
COPY nginx.conf /etc/nginx/nginx.conf

# Копируем модульные конфигурации
COPY conf.d/ /etc/nginx/conf.d/

# Копируем конфигурацию logrotate
COPY logrotate.d/nginx /etc/logrotate.d/nginx

# Создаем директорию для логов
RUN mkdir -p /var/log/nginx && \
    chown -R nginx:nginx /var/log/nginx

# Настраиваем cron для ежедневной ротации логов в полночь
# Используем -s (state file) для правильной работы logrotate
RUN echo "0 0 * * * /usr/sbin/logrotate -s /var/lib/logrotate.status /etc/logrotate.d/nginx" > /etc/crontabs/root && \
    chmod 0644 /etc/crontabs/root && \
    mkdir -p /var/lib

# Создаем entrypoint скрипт
RUN echo '#!/bin/sh' > /entrypoint.sh && \
    echo 'set -e' >> /entrypoint.sh && \
    echo 'crond -f -l 2 &' >> /entrypoint.sh && \
    echo 'exec nginx -g "daemon off;"' >> /entrypoint.sh && \
    chmod +x /entrypoint.sh

ENTRYPOINT ["/entrypoint.sh"]

