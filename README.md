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
- `/joke [категория]` — случайная шутка из JokeAPI (safe mode, приходит на английском);
- `/dog` — случайное фото собаки из Dog CEO картинкой.

### Ручная проверка

| Команда | Ожидаемый ответ |
|---|---|
| `/joke` | случайная шутка на английском: текст целиком или завязка, пустая строка, развязка |
| `/joke programming` | шутка из категории Programming |
| `/joke programming please` | `🤔 Не понял запрос.` + `Формат: /joke или /joke <категория>\nНапример: /joke programming` |
| `/joke foo` | `❌ Не нашёл шуток в категории «foo».` + та же подсказка формата |
| `/dog` | фото собаки картинкой в чате, без подписи и без ссылки |
| `/dog пожалуйста` | фото собаки — слова после команды игнорируются |
| `/joke` при недоступном JokeAPI | `⚠️ Сервис шуток сейчас недоступен, попробуй позже.` |
| `/dog` при недоступном Dog CEO | `⚠️ Сервис с фото собак сейчас недоступен, попробуй позже.` |

![Диалог с ботом: /start, /weather и /convert](01-bot/04-bot-hono/docs/img/bot-dialog.png)

### Запуск

Нужны Node.js (проверено на 24) и cloudflared (Cloudflare Tunnel).

1. Скопировать `.env.example` в `.env` в папке бота и вписать секреты — `.env` и `.env.local` в `.gitignore`, в репозитории их нет:

   ```text
   TELEGRAM_TOKEN=<токен бота от @BotFather>
   WEBHOOK_SECRET=<1–256 символов: буквы, цифры, _ и ->
   WEATHER_API_KEY=<ключ WeatherAPI.com>
   ```

2. Запустить туннель: `npm run tunnel` (или `pnpm tunnel`) — cloudflared выдаст адрес вида `https://<случайное>.trycloudflare.com`. Скопировать его в `.env.local` в папке бота: `PUBLIC_URL=https://<адрес>.trycloudflare.com` — без `/webhook`, путь добавит код при регистрации вебхука. Адрес меняется при каждом запуске туннеля.
3. Запустить сервер:

   ```
   cd 01-bot/04-bot-hono
   npm install
   npm run start
   ```

Устройство проекта и правила кода — в [AGENTS.md](AGENTS.md). Диаграммы C4 (PlantUML) — в [`01-bot/04-bot-hono/docs/c4/`](01-bot/04-bot-hono/docs/c4).

### Деплой на Render

В корне репозитория лежит `render.yaml` (Blueprint): тип сервиса, Root Directory `01-bot/04-bot-hono`, команды сборки и запуска. Render → New → Blueprint → выбрать репозиторий и ветку с этим файлом; секреты вписать по подсказке (`sync: false`). `PUBLIC_URL` — домен сервиса `https://<имя>.onrender.com` (можно не задавать: платформа подставит `RENDER_EXTERNAL_URL`). Туннель при деплое не нужен.
