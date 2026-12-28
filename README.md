# Ideal Day

**Ideal Day** - веб-приложение для планирования дня, управления задачами и получения рекомендаций на основе биоритмов пользователя.

Приложение помогает организовать повседневные задачи, автоматически распределять их по времени и учитывать индивидуальные особенности пользователя.

## 1. Основные возможности

- Регистрация и авторизация пользователей.
- Определение хронотипа пользователя.
- Расчёт физических, эмоциональных и интеллектуальных биоритмов.
- Формирование рекомендаций на основе биоритмов.
- Создание, просмотр, редактирование и удаление задач.
- Установка приоритетов и сроков выполнения задач.
- Автоматическое составление расписания.
- Настройка уведомлений и напоминаний.
- Просмотр уведомлений и управление их состоянием.
- Адаптивный интерфейс для компьютеров и мобильных устройств.
- Установка приложения как PWA.

## 2. Используемые технологии

### Frontend
- React 19
- JavaScript
- Vite 8
- CSS

### Backend
- Python
- FastAPI
- SQLAlchemy
- Pydantic
- PyJWT
- Argon2

### База данных
- PostgreSQL

### Дополнительные технологии
- Progressive Web App (PWA)
- Service Worker
- Web Notifications API
- Git и GitHub
- Render

## 3. Требования для запуска

Перед началом работы необходимо установить:

- Python 3.10 или новее.
- Node.js и npm.
- PostgreSQL.
- Git.
- Редактор кода (например, Visual Studio Code).

## 4. Установка проекта

### 4.1. Клонирование репозитория

```bash
git clone https://github.com/taisiapilipchuk/ideal-day.git
cd ideal-day
```

Переключение на рабочую ветку:

```bash
git checkout feature/tasks-planner
```

### 4.2. Настройка базы данных

Создайте базу данных PostgreSQL:

```sql
CREATE DATABASE ideal_day;
```

### 4.3. Настройка Backend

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

Настройте параметры подключения к базе данных и авторизации:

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

При необходимости можно указать дополнительные параметры:

```env
DATABASE_URL=
CORS_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

`DATABASE_URL` используется для подключения через единый адрес базы данных. Если он не указан, используются отдельные параметры `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST` и `DB_PORT`.

**Важно:** используйте собственные пароли и секретные ключи. Не публикуйте файл `.env` и не загружайте его в GitHub.

### 4.4. Инициализация базы данных

Находясь в папке `backend`, выполните:

```bash
python init_db.py
```

Команда создаёт необходимые таблицы базы данных.

### 4.5. Запуск Backend

В папке `backend` выполните:

```bash
python -m fastapi dev main.py
```

Backend будет доступен по адресу:

http://127.0.0.1:8000

Интерактивная документация API:

http://127.0.0.1:8000/docs

### 4.6. Запуск Frontend

Откройте второй терминал и перейдите в корневую папку проекта:

```bash
cd ideal-day
```

Установите зависимости:

```bash
npm install
```

Запустите приложение:

```bash
npm run dev
```

Frontend будет доступен по адресу:

http://localhost:5173

Для локальной разработки запросы `/api` автоматически перенаправляются на Backend через настройки Vite.

## 5. Основные API-маршруты

| Метод | Endpoint | Назначение |
|---|---|---|
| GET | `/` | Проверка работы Backend |
| GET | `/api/health` | Проверка состояния API |
| POST | `/api/register` | Регистрация |
| POST | `/api/login` | Авторизация |
| GET | `/api/users/me` | Получение данных пользователя |
| GET | `/api/biorhythm` | Расчёт биоритмов |
| GET | `/api/recommendations` | Получение рекомендаций |
| GET | `/api/tasks` | Получение задач |
| POST | `/api/tasks` | Создание задачи |
| GET | `/api/tasks/{task_id}` | Получение задачи |
| PATCH | `/api/tasks/{task_id}` | Изменение задачи |
| DELETE | `/api/tasks/{task_id}` | Удаление задачи |
| GET | `/api/tasks/schedule` | Получение расписания |
| GET | `/api/settings` | Получение настроек |
| PATCH | `/api/settings` | Изменение настроек |
| GET | `/api/notifications` | Получение уведомлений |
| PATCH | `/api/notifications/{notification_id}/read` | Прочтение уведомления |
| PATCH | `/api/notifications/read-all` | Прочтение всех уведомлений |
| POST | `/api/notifications/check-reminders` | Проверка напоминаний |

Большинство маршрутов требуют авторизации.

Для защищённых запросов используется JWT-токен с типом Bearer, который передаётся в заголовке:

```http
Authorization: Bearer YOUR_ACCESS_TOKEN
```

Полная документация API доступна через Swagger по адресу `/docs`.

## 6. Основные алгоритмы

### Расчёт биоритмов

Для расчёта используются три цикла:

- Физический - 23 дня.
- Эмоциональный - 28 дней.
- Интеллектуальный - 33 дня.

Для вычисления значений применяется синусоидальная функция. Результаты представлены в процентах.

### Формирование рекомендаций

Рекомендации формируются на основе значений биоритмов и критических дней.

В зависимости от результатов пользователь получает рекомендации по физической активности, общению, отдыху и выполнению интеллектуальных задач.

### Автоматическое планирование задач

Планировщик учитывает:

- Продолжительность задач.
- Приоритет.
- Дедлайн.
- Фиксированное или свободное время начала.
- Уже занятые промежутки.
- Статус выполнения задачи.

Рабочий интервал планировщика - с 09:00 до 18:00.

Завершённые задачи не включаются в новое расписание.

## 7. Тестирование

Для запуска автоматических тестов Backend перейдите в папку `backend` и выполните:

```bash
python -m unittest discover -v
```

Для проверки Python-файлов:

```bash
python -m compileall .
```

Для проверки Frontend:

```bash
npm run build
```

Для проверки качества кода Frontend:

```bash
npm run lint
```

## 8. PWA

Ideal Day поддерживает Progressive Web App.

Основные возможности:

- Установка приложения на устройство.
- Использование Service Worker.
- Кэширование статических ресурсов.
- Открытие сохранённой оболочки приложения без подключения к интернету.
- Поддержка уведомлений браузера.

Для получения актуальных данных и работы с Backend требуется подключение к интернету.

## 9. Структура проекта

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
│   ├── test_scheduler.py
│   ├── requirements.txt
│   └── .env.example
│
├── public/
│   ├── icons/
│   ├── manifest.webmanifest
│   └── sw.js
│
├── src/
│   ├── api/
│   ├── assets/
│   ├── components/
│   ├── pages/
│   ├── styles/
│   ├── utils/
│   ├── App.jsx
│   ├── api.js
│   └── main.jsx
│
├── index.html
├── package.json
├── package-lock.json
├── vite.config.js
└── README.md
```

## 10. Разработчики

Проект Ideal Day разрабатывается командой.

Frontend реализован с использованием React и JavaScript.

Backend реализован с использованием Python и FastAPI.

Для хранения данных используется PostgreSQL.