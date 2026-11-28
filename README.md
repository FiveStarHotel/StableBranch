# Графический сценарный редактор - Stable Branch

Итоговый продукт в рамках дисциплины "Технологии Программирования" - Web-Приложение для создания и редактирования сценариев в графовом виде.

## Запуск

### Предварительная настройка
Перед любым способом запуска необходимо создать файл `.env` на основе `.env.example` и **обязательно** заменить все поля со значением `!Change_Me` (в частности `SECRET_TOKEN`):
```bash
git clone https://github.com/FiveStarHotel/StableBranch.git
cd StableBranch
cp .env.example .env
```

### Запуск через Docker Compose (весь проект)
Необходим установленный `Docker` (с поддержкой `docker compose`).
```bash
docker compose -f Compose.yaml up --build
```
Для запуска в фоновом режиме добавьте флаг `-d`:
```bash
docker compose -f Compose.yaml up -d --build
```
При запуске автоматически выполнятся следующие шаги:
1. Поднимется база данных MySQL (`database`) и пройдёт проверку готовности.
2. Контейнер `alembic` автоматически применит все миграции (`alembic upgrade head`).
3. Запустится сервер FastAPI (`backend`) на порту `8000`.
4. Соберётся и запустится фронтенд (`frontend`, Caddy) на порту `80` с проксированием `/api/*` на `backend:8000`.

После запуска приложение будет доступно по адресу `http://localhost` (API напрямую — `http://localhost:8000`).

Остановка контейнеров:
```bash
docker compose -f Compose.yaml down
```

### Миграции (Alembic)
При запуске через Docker Compose миграции применяются автоматически сервисом `alembic`. Если нужно выполнить команды Alembic вручную:

- Через Docker:
```bash
docker compose -f Compose.yaml run --rm alembic alembic upgrade head
```
- Локально (при запущенной БД):
```bash
uv run alembic upgrade head
```
- Создание новой миграции после изменения моделей:
```bash
uv run alembic revision --autogenerate -m "описание_изменений"
```

### Локальный запуск (для разработки)

#### Бэкенд
Необходим установленный пакетный менеджер `uv`:
```bash
uv sync
```
Запустите базу данных (если она ещё не запущена):
```bash
docker compose -f Compose.yaml up -d database
```
Примените миграции и запустите сервер:
```bash
uv run alembic upgrade head
uv run uvicorn backend.main:app --reload
```

#### Фронтенд
Необходим установленный `Node.js` (проверено на версии 26) вместе с `npm`:
```bash
cd frontend
npm install
npm run dev
```

Фронтенд будет доступен по адресу `http://localhost:5173`. Запросы на `/api` Vite перенаправляет на сервер `http://localhost:8000`, поэтому сервер и база данных должны быть запущены.

## Описание .env файла
### Настройки SQLAlchemy / Alembic
- `DATABASE_URL`: URL базы данных для SQLAlchemy и Alembic.
- `SQLALCHEMY_ECHO`: Булевое значения для echo движка SQLAlchemy.
### Настройки токенов
- `SECRET_TOKEN`: Секретный токен, на основе которого выполняется хэширование JWT токенов и Email токенов верификации.
#### JWT
- `JWT_ALGORITHM`: Алгоритм для хэширования JWT токена.
- `ACCESS_TOKEN_TTL`: Время жизни JWT токена в секундах.
#### Refresh токен
- `REFRESH_TOKEN_TTL`: Время жизни Refresh токена в секундах.
#### Код Email верификации
- `MAX_VERIFICATION_CODE_ATTEMTPS`: Количество попыток ввода кода до сброса регистрации.
- `VERIFICATION_CODE_TTL`: Время жизни кода Email верификации в секундах.

## Программный стек
- Backend: `FastAPI`
- Работа с БД: `SQLAlchemy` + `Alembic` + `MySQL`
- Менеджер Python зависимостей: `uv`
- Frontend: `React` + `Vite`

## Исполнители
- Супрунова А. (424-2)
- Лепехин Н. (424-2)
- Майков Ф. (424-2)
