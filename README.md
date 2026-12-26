# WebLarek — аудит безопасности бэкенда

Проектная работа 18-го спринта Яндекс Практикума.

## Автор

- Александрова Мария Константиновна
- Когорта: 55
- Курс: «Фулстек-разработчик расширенный»
- Репозиторий: https://github.com/lksndrvvv/bad-server

## Описание проекта

WebLarek — интернет-магазин с каталогом товаров, корзиной,
оформлением заказов, личным кабинетом и административной панелью.

В рамках проектной работы проведён аудит безопасности приложения
и устранены обнаруженные уязвимости.

## Реализованные исправления

- XSS: санитизация комментариев и безопасное отображение
  пользовательских данных средствами React.
- CSRF: генерация и серверная проверка CSRF-токенов.
- NoSQL-инъекции: валидация входных данных, безопасное
  формирование запросов к MongoDB.
- ReDoS: безопасные регулярные выражения, ограничение длины
  входных данных и экранирование поисковых запросов.
- Ограничение размеров тела запроса, строк, массивов и файлов.
- Rate limiting на уровне Express и Nginx.
- Кэширование статических ресурсов.
- Path Traversal: проверка путей и генерация уникальных
  имён загружаемых изображений.
- Проверка формата, размера и метаданных изображений.
- Хеширование паролей с использованием bcrypt.
- Проверка ролей и прав доступа на сервере.
- Ротация refresh-токенов.
- Настройка CORS и защитных HTTP-заголовков.
- Ограничение размеров логов Docker.
- Обновление npm-зависимостей и устранение ошибок ESLint.

## Стек технологий

- Frontend: React, TypeScript, Redux Toolkit, Vite.
- Backend: Node.js, Express, TypeScript.
- База данных: MongoDB, Mongoose.
- Инфраструктура: Docker, Docker Compose, Nginx.
- CI: GitHub Actions.

## Запуск проекта

Для запуска необходим Docker с Docker Compose.

Создайте файлы окружения:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Для Windows PowerShell:

```powershell
Copy-Item backend/.env.example backend/.env
Copy-Item frontend/.env.example frontend/.env
```

Запустите MongoDB:

```bash
docker compose up -d --wait mongo
```

При первом запуске импортируйте учебные данные:

```bash
docker compose cp .dump/weblarek.users.json mongo:/tmp/users.json
docker compose cp .dump/weblarek.products.json mongo:/tmp/products.json

docker compose exec -T mongo mongoimport --authenticationDatabase admin -u root -p example -d weblarek -c users --jsonArray --file /tmp/users.json

docker compose exec -T mongo mongoimport --authenticationDatabase admin -u root -p example -d weblarek -c products --jsonArray --file /tmp/products.json
```

Запустите приложение:

```bash
docker compose up -d --build
```

## Адреса приложения

- Каталог: http://localhost/
- Административная панель: http://localhost/admin/
- Авторизация: http://localhost/login/
- Backend: http://localhost:3000/
- MongoDB: localhost:27018

Учебные учётные записи описаны в [.dump/README.md](.dump/README.md).

## Проверка качества кода

Backend:

```bash
cd backend
npm ci
npm audit
npm run lint
npm run build
```

Frontend:

```bash
cd frontend
npm ci
npm audit
npm run lint
npm run build
```

По результатам локального аудита frontend и backend
обнаружено 0 уязвимостей npm-зависимостей.

Автоматизированные проверки выполняются через GitHub Actions.

## Безопасность окружения

Файлы .env не должны попадать в репозиторий.
Учебные учётные данные предназначены только для локального запуска.

Для публичного развёртывания необходимо использовать собственные
секреты JWT, защищённые учётные данные MongoDB, HTTPS,
AUTH_COOKIE_SECURE=true и соответствующий список разрешённых origins.