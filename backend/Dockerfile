FROM php:8.3-cli-alpine

RUN apk add --no-cache bash git unzip curl-dev libzip-dev icu-dev oniguruma-dev \
  && docker-php-ext-install curl pdo_mysql zip intl mbstring

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

WORKDIR /var/www/html
