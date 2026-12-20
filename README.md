# softAI

Учебный проект: четыре итерации Telegram-бота на Node.js. Каждая лежит в отдельной папке в `01-bot/`, актуальная — `04-bot-hono`.

## Этапы

| Папка | Что делает |
|---|---|
| `01-simpliest-bot` | один запрос `getUpdates` |
| `02-bot-with-svhedular` | опрос Telegram каждые 3 секунды через `setInterval` |
| `03-bot-echo` | эхо-бот: повторяет сообщение и добавляет «ха-ха» |
| `04-bot-hono` | бот на Hono: вебхук, слои presentation → application → adapters, по одному сценарию и презентеру на команду |

## Бот на Hono (`01-bot/04-bot-hono`)

Команды:

- `/start` — приветствие и список команд;
- `/weather <город>` — текущая погода из WeatherAPI.com;
- `/convert <сумма> <из> <в>` — пересчёт между валютами по курсу Frankfurter;

![Диалог с ботом: /start, /weather и /convert](01-bot/04-bot-hono/docs/img/bot-dialog.png)

### Запуск

Нужны Node.js (проверено на 24) и ngrok.

1. Создать `01-bot/token.mjs` с секретами — файл в `.gitignore`, в репозитории его нет:

   ```js
   export const TELEGRAM_TOKEN = '<токен бота от @BotFather>';
   export const WEATHER_API_KEY = '<ключ WeatherAPI.com>';
   export const WEBHOOK_SECRET = '<1–256 символов: буквы, цифры, _ и -';
   ```

2. Запустить туннель ngrok на порт `3001`. Скопировать `.env.example` в `.env` в папке бота и указать в `WEBHOOK_URL` публичный адрес туннеля (он меняется при каждом запуске ngrok).
3. Запустить сервер:

   ```
   cd 01-bot/04-bot-hono
   npm install
   npm run start
   ```

Устройство проекта и правила кода — в [AGENTS.md](AGENTS.md). Диаграммы C4 (PlantUML) — в [`01-bot/04-bot-hono/docs/c4/`](01-bot/04-bot-hono/docs/c4).
