# Голосование киноклуба

Интерфейс ЛР №7 для [сервера ЛР №6](https://github.com/VadimAlacrity/film-club-lab6).
[Открыть интерфейс](https://vadimalacrity.github.io/film-club-lab7/).

## Запуск сервера

Скачайте свежий образ и запустите контейнер:

```bash
docker pull ghcr.io/vadimalacrity/film-club-lab6:latest
docker run --rm -p 127.0.0.1:8000:8000 -v film-club-data:/data ghcr.io/vadimalacrity/film-club-lab6:latest
```

Откройте интерфейс в браузере на том же компьютере, введите `http://127.0.0.1:8000` и нажмите «Подключиться». Если браузер запросит доступ к локальному устройству, разрешите его для страницы киноклуба. Добавьте два фильма, проголосуйте и обновите страницу. Адрес сервера сохраняется в localStorage. Один участник может проголосовать один раз.

## Разработка

Нужен Node.js 22 или новее. Внешние зависимости отсутствуют.

```bash
npm test
npm run check
npm run build
npm run dev
```

`npm run build` копирует статические файлы в `dist/`. `npm run dev` собирает сайт и открывает локальный HTTP-сервер на `http://127.0.0.1:5173`. Pull Request запускает две отдельные задачи, тесты и проверку синтаксиса. Пуш в `main` запускает проверки, сборку и публикацию `dist/` в GitHub Pages.

Фронтенд обращается к `/health`, `/api/films` и `/api/films/{id}/votes`. Для браузерных запросов сервер должен разрешать источник `https://vadimalacrity.github.io` через CORS.
