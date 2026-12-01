
# Ideal Day

**Ideal Day** — приложение для планирования дня, управления задачами и получения рекомендаций на основе биоритмов пользователя.

## Возможности проекта

- Регистрация и авторизация пользователей.
- Расчёт физических, эмоциональных и интеллектуальных биоритмов.
- Формирование рекомендаций на основе биоритмов.
- Создание, просмотр, изменение и удаление задач.
- Автоматическое составление расписания.
- Настройка уведомлений и напоминаний.
- Получение уведомлений и управление ими.

## Технологии

### Frontend
- React
- JavaScript
- Vite

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- PyJWT
- Argon2

### База данных
- PostgreSQL

## Требования

Перед запуском проекта необходимо установить:

- Python
- Node.js и npm
- PostgreSQL
- Git

## Установка проекта

### 1. Клонирование репозитория

```bash
git clone https://github.com/taisiapilipchuk/ideal-day.git
cd ideal-day
```

Переключитесь на рабочую ветку проекта:

```bash
git checkout feature/tasks-planner
```

### 2. Настройка базы данных

Создайте базу данных PostgreSQL с названием:

```sql
CREATE DATABASE ideal_day;
```

### 3. Настройка Backend

Перейдите в папку backend:

```bash
cd backend
```

Создайте виртуальное окружение:

```bash
python -m venv venv
```

Активируйте его в Git Bash:

```bash
source venv/Scripts/activate
```

Установите зависимости:

```bash
pip install -r requirements.txt
```

Создайте файл `.env` на основе примера:

```bash
cp .env.example .env
```

Откройте `.env` и укажите собственные параметры подключения к PostgreSQL и настройки JWT:

```env
DB_NAME=ideal_day
DB_USER=postgres
DB_PASSWORD=your_database_password
DB_HOST=localhost
DB_PORT=5432

SECRET_KEY=your_secret_key_at_least_32_characters
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=30
```

**Важно:** используйте собственный надёжный секретный ключ и пароль базы данных. Не публикуйте файл `.env`.

### 4. Инициализация базы данных

В папке `backend` выполните:

```bash
python init_db.py
```

Команда создаст необходимые таблицы базы данных.

### 5. Запуск Backend

В папке `backend` выполните:

```bash
python -m fastapi dev main.py
```

Backend будет доступен по адресу:

http://127.0.0.1:8000

Документация API Swagger:

http://127.0.0.1:8000/docs

### 6. Запуск Frontend

Откройте второй терминал и перейдите в корневую папку проекта:

```bash
cd ideal-day
```

Установите зависимости:

```bash
npm install
```

Запустите frontend:

```bash
npm run dev
```

Vite выведет адрес локального приложения в терминале. Обычно это:

http://localhost:5173

## Проверка работы

После запуска backend можно проверить:

- `GET /` — проверка главной страницы API.
- `GET /api/health` — проверка состояния сервера.
- `POST /api/register` — регистрация пользователя.
- `POST /api/login` — авторизация пользователя.
- `GET /api/users/me` — получение данных текущего пользователя.

Остальные методы API доступны в Swagger.

Для защищённых запросов необходимо использовать Bearer Token, полученный при авторизации.

## Структура проекта

```text
ideal-day/
│
├── backend/
│   ├── auth.py
│   ├── biorhythm.py
│   ├── crud.py
│   ├── database.py
│   ├── init_db.py
│   ├── main.py
│   ├── models.py
│   ├── recommendations.py
│   ├── scheduler.py
│   ├── schemas.py
│   ├── requirements.txt
│   └── .env.example
│
├── src/
│   ├── App.jsx
│   └── api.js
│
├── package.json
├── vite.config.js
└── README.md
```

## Разработчик

Проект Ideal Day разрабатывается командой.

Backend реализован с использованием Python, FastAPI, SQLAlchemy и PostgreSQL.
