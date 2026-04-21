# HomeVault — Frontend

Веб-интерфейс для домашнего NAS-хранилища HomeVault. Позволяет загружать файлы на NAS через бэкенд с гарантированной доставкой, просматривать список файлов и следить за состоянием NAS.

## Стек

| Компонент | Технология |
|-----------|-----------|
| UI | React 19 |
| Язык | TypeScript 6 (strict) |
| Сборка | Vite 8 |
| Стили | Tailwind CSS 4 |
| Маршрутизация | React Router 7 |
| HTTP | Axios + Vite proxy |
| Состояние / кэш | TanStack Query v5 |
| Загрузка файлов | react-dropzone |
| Уведомления | react-hot-toast |
| E2E-тесты | Playwright |

## Быстрый старт

### Требования

- Node.js 18+
- Запущенный бэкенд HomeVault на `http://localhost:8080`

### Установка и запуск

```bash
npm install
npm run dev
```

Откройте [http://localhost:5173](http://localhost:5173).

> **Windows:** Vite по умолчанию биндится только на IPv6 (`::1`). Конфиг уже содержит `server.host: true` — при необходимости убедитесь, что эта строка присутствует в `vite.config.ts`.

Учётные данные по умолчанию (зависят от конфигурации бэкенда):

```
Логин:  admin
Пароль: admin
```

> **Примечание:** дефолтный пароль `admin` содержит 5 символов и не может быть восстановлён через форму смены пароля (минимум 6 символов). При первом входе рекомендуется сразу сменить пароль на более длинный.

### Сборка для production

```bash
npm run build       # TypeScript + Vite build → dist/
npm run preview     # Предпросмотр production-сборки
```

### Линтинг

```bash
npm run lint
```

## Тестирование

E2E-тесты написаны на Playwright (35 тестов). Для запуска нужен работающий dev-сервер.

```bash
npx playwright test          # Запустить все тесты (headless)
npx playwright test --ui     # Запустить с интерактивным UI
npx playwright show-report   # Открыть отчёт после прогона
```

Тесты покрывают: авторизацию, список файлов, пагинацию, загрузку/удаление, профиль, страницу администратора.

> Тесты используют `page.route()` для мокирования API — бэкенд при этом не нужен.

## Переменные окружения

Создайте `.env.local` для локальных настроек (не коммитится):

```env
VITE_API_BASE_URL=http://localhost:8080
```

В dev-режиме (`npm run dev`) все запросы `/api/*` и `/health/*` автоматически проксируются Vite к `localhost:8080` — отдельно прописывать `VITE_API_BASE_URL` не нужно.

В production переменная нужна, если фронтенд и бэкенд отдаются с разных хостов.

## Структура проекта

```
src/
├── api/
│   ├── client.ts           # axios инстанс + interceptors (JWT, 401→logout)
│   ├── auth.ts             # POST /api/auth/login
│   ├── files.ts            # GET/POST/DELETE /api/files, скачивание
│   ├── health.ts           # GET /health/nas
│   └── admin.ts            # GET/POST /api/admin/users, /stats, DELETE
├── components/
│   ├── AppBar.tsx          # Шапка: лого, навигация, NAS-индикатор, аватар
│   ├── NasIndicator.tsx    # Зелёный/красный индикатор NAS (опрос каждые 30 с)
│   ├── FileTypeIcon.tsx    # Цветной бейдж типа файла (ZIP/PDF/IMG/VID/…)
│   ├── StatusBadge.tsx     # Бейдж статуса (PENDING/STORED_ON_NAS/RETRYING/…)
│   ├── PreviewModal.tsx    # Модальный предпросмотр (изображение / текст / скачать)
│   └── ProtectedRoute.tsx  # ProtectedRoute + AdminRoute
├── context/
│   ├── AuthContext.tsx     # JWT, user, login(), logout() — localStorage
│   └── PreferencesContext.tsx  # Тема, pageSize — localStorage
├── hooks/
│   ├── useFiles.ts         # useFiles, useUploadFile, useDeleteFile
│   └── useNasHealth.ts     # useNasHealth (refetchInterval: 30 с)
├── layouts/
│   └── RootLayout.tsx      # AppBar + <Outlet>
├── pages/
│   ├── LoginPage.tsx       # /login
│   ├── UserFilesPage.tsx   # /files — список, upload, удаление, preview
│   ├── UserProfilePage.tsx # /profile — тема, pageSize, logout
│   └── AdminUsersPage.tsx  # /admin/users — таблица, создание и удаление пользователей
└── types/
    └── index.ts            # FileMetadata, User, PaginatedResponse и др.
e2e/
├── helpers.ts              # setAuth, mockNasUp/Down, mockFilesPage, mock-данные
├── login.spec.ts           # Авторизация, редиректы
├── files.spec.ts           # Список файлов, пагинация, загрузка, удаление
├── admin.spec.ts           # Страница администратора
└── profile.spec.ts         # Профиль, тема, выход
```

## Страницы

### `/login`
Форма входа. Бэкенд возвращает `{ token, username, role }`. `username` и `role` сохраняются в `localStorage` и используются для отображения профиля и управления доступом. После входа редирект: `ADMIN` → `/admin/users`, остальные → `/files`.

### `/files`
Основная страница. Включает:
- Drag-and-drop зону и кнопку выбора файлов
- Прогресс загрузки для каждого файла
- Таблицу с колонками: тип · имя · размер · дата · статус · действия
- Чекбоксы для множественного удаления (с подтверждением)
- Серверную пагинацию (размер страницы берётся из настроек профиля)
- Красный баннер при `NAS DOWN`
- Клик по имени файла → модальный предпросмотр / скачивание

### `/profile`
Настройки пользователя:

- **Смена пароля** — форма из двух полей (новый пароль + подтверждение, мин. 6 символов). Клиентская проверка совпадения паролей, ошибки бэкенда отображаются в toast.
- **Тема оформления** — тёмная / светлая / системная. Сохраняется в `localStorage`.
- **Файлов на странице** — 10 / 25 / 50 / 100. Сохраняется в `localStorage`.

### `/admin/users`
Таблица всех пользователей со статистикой (кол-во файлов, суммарный объём, последняя активность). Требует роли `ADMIN`. Обычный пользователь перенаправляется на `/files`.

Кнопка **+ Добавить пользователя** открывает модальное окно с полями:

| Поле | Обязательно | Ограничения |
|------|-------------|-------------|
| Имя | Да | 1–255 символов |
| Логин | Да | 3–100 символов |
| Пароль | Да | 6–255 символов |
| Роль | Да | `USER` или `ADMIN` |

## Статусы файлов

| Статус | Цвет | Описание |
|--------|------|----------|
| `PENDING` | 🟠 Оранжевый | Файл в буфере, ожидает передачи |
| `STORED` / `STORED_ON_NAS` | 🟢 Зелёный | Успешно сохранён на NAS |
| `RETRYING` | 🟡 Жёлтый | Временная ошибка, будет повтор |
| `NAS_UNAVAILABLE` | 🔴 Красный | NAS недоступен, попытки продолжаются |
| `FAILED` | 🔴 Красный | Критическая ошибка |

## API бэкенда

| Метод | Путь | Описание |
|-------|------|----------|
| POST | `/api/auth/login` | Аутентификация → `{ token, username, role }` |
| GET | `/api/files?page=0&size=25` | Список файлов (серверная пагинация) |
| POST | `/api/upload` | Загрузка файла (202 Accepted) |
| DELETE | `/api/files/{id}` | Удаление файла |
| GET | `/api/files/{id}/preview` | Предпросмотр файла |
| GET | `/api/files/{id}/preview?download=true` | Скачивание файла |
| GET | `/api/profile` | Профиль текущего пользователя |
| PUT | `/api/profile` | Обновление профиля: `{ name?, password? }` — смена пароля |
| GET | `/health/nas` | Состояние NAS → `{ status: "UP"\|"DOWN" }` |
| GET | `/api/admin/users` | Список пользователей (только ADMIN) |
| POST | `/api/admin/users` | Создание пользователя → `{ id, name, username, role, createdAt, enabled }` (только ADMIN) |
| GET | `/api/admin/users/{id}/stats` | Статистика пользователя (только ADMIN) |
| DELETE | `/api/admin/users/{id}` | Удаление пользователя (только ADMIN) |

### Формат ответа на пагинированный список файлов

```json
{
  "content": [...],
  "totalElements": 42,
  "totalPages": 2,
  "page": 0,
  "size": 25
}
```

## Безопасность

- JWT и данные пользователя хранятся в `localStorage`; при получении `401` токен автоматически удаляется и происходит редирект на `/login`
- Axios interceptor добавляет `Authorization: Bearer <token>` ко всем запросам кроме `/api/auth/login`
- Клиентская проверка роли для маршрута `/admin/*` (`AdminRoute`)
- Финальная проверка прав — на стороне бэкенда

## Docker

В репозитории есть `Dockerfile` (multi-stage) и `docker-compose.yml`.

### Запуск всего стека (фронтенд + бэкенд + БД)

`docker-compose.yml` собирает и поднимает три сервиса:

| Сервис | Образ | Порт |
|--------|-------|------|
| `homevault-db` | postgres:15-alpine | 5432 |
| `homevault-app` | сборка из `../HomeVault/Dockerfile` | 8080 |
| `homevault-frontend` | сборка из `./Dockerfile` (target: dev) | 5173 |

```bash
# Первый запуск — собрать и поднять
docker-compose -f docker-compose.yml up -d --build

# Обычный запуск (без пересборки)
docker-compose -f docker-compose.yml up -d

# Остановить и удалить контейнеры
docker-compose -f docker-compose.yml down

# Принудительная пересборка одного сервиса
docker-compose -f docker-compose.yml build --no-cache frontend
```

Приложение доступно на [http://localhost:5173](http://localhost:5173).  
Vite автоматически проксирует `/api/*` и `/health/*` на бэкенд внутри Docker-сети.

### Production-сборка (только фронтенд, nginx)

```bash
docker build --target prod -t homevault-frontend .
```

## Развёртывание вместе с бэкендом

Если фронтенд раздаётся тем же сервером что и бэкенд (Spring Boot — папка `static`):

```bash
npm run build
cp -r dist/* /path/to/homevault/src/main/resources/static/
```

Через **nginx** (раздельные серверы):

```nginx
server {
    listen 80;
    root /var/www/homevault;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
    }

    location /health/ {
        proxy_pass http://localhost:8080;
        proxy_set_header Host $host;
    }
}
```
