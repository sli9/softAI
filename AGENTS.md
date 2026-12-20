# AGENTS.md

Проект Telegram-ботов на Node.js: ES-модули (`.mjs`), встроенный `fetch`, без TypeScript и сборки. В этом файле зафиксирован архитектурный подход, выбранный для бота на Hono (`01-bot/04-bot-hono`). Придерживаться его во всех дальнейших изменениях.

## Структура репозитория

```
incubAI/
├── AGENTS.md
├── README.md
├── .gitignore
└── 01-bot/
    ├── 01-simpliest-bot/        # один запрос getUpdates
    ├── 02-bot-with-svhedular/   # поллинг через setInterval
    ├── 03-bot-echo/             # эхо-бот на поллинге
    └── 04-bot-hono/             # актуальный бот: Hono и вебхук
```

- Каждый этап — отдельная пронумерованная папка в `01-bot/`, имя в kebab-case. Следующий этап делается в новой папке, а не внутри предыдущей.
- Папки `01`–`03` — ранние итерации, написаны до появления правил ниже. Правила действуют на `04-bot-hono` и на всё новое. Старые итерации не переписывать под них, если об этом не попросили.

## Слои

```
04-bot-hono/src/
├── index.mjs                          # точка входа: только serve()
├── config.mjs                         # объект config: значения из .env и .env.local, validateConfig()
├── presentation/                      # вход (webhook), разбор команд, формулировки ответов
│   ├── http-app.mjs                   # регистрация вебхука, сборка приложения, 404
│   ├── telegram-webhook-router.mjs    # /webhook: секрет, разбор команды, вызов сценария
│   ├── start-greeting-presenter.mjs
│   ├── get-weather-presenter.mjs
│   ├── convert-currency-presenter.mjs
│   ├── joke-presenter.mjs
│   ├── dog-presenter.mjs
│   └── unrecognized-message-presenter.mjs
├── application/                       # сценарии: решают, что происходит, и отправляют ответы
│   ├── start-greeting-use-case.mjs
│   ├── get-weather-use-case.mjs
│   ├── convert-currency-use-case.mjs
│   ├── joke-use-case.mjs
│   ├── dog-use-case.mjs
│   └── unrecognized-message-use-case.mjs
└── adapters/                          # I/O с внешними API: по одному объекту на сервис
    ├── telegram-api-client.mjs
    ├── weather-api-client.mjs
    ├── frankfurter-api-client.mjs
    ├── jokes-api-client.mjs
    └── dog-api-client.mjs
```

В папке бота также лежат `.env` (секреты), `.env.local` (личный файл разработчика: адрес туннеля) и `.env.example` (образец).

| Слой | Папка | Ответственность | Пример |
|---|---|---|---|
| Presentation | `presentation/` | Принимает вход (webhook), фильтрует лишнее, разбирает текст команды в простые данные для use case, вызывает его. Содержит presenter'ы: объекты, превращающие результат в текст ответа | `telegramWebhookRouter`, `convertCurrencyPresenter` |
| Application | `application/` | Use case: решает, что происходит и кто получит какое сообщение; формулировку берёт у своего presenter'а, отправляет через адаптер | `convertCurrencyUseCase` |
| Adapters | `adapters/` | I/O с внешними системами; единственное место, где известны их адреса и формат ответов | `telegramApiClient` |

Зависимости через прямые импорты:

```
index.mjs     → presentation
presentation  → application, adapters, config.mjs
application   → adapters, config.mjs
application   → presentation  ← временное исключение, см. «Planned evolution»
adapters      → config.mjs
```

Один сценарий проходит три файла: роутер разбирает текст сообщения в простые данные (chatId и аргументы команды) и вызывает use case; use case проверяет доменные правила, зовёт адаптеры, получает формулировку у своего presenter'а и отправляет ответ через `telegramApiClient`. К `telegramApiClient` из `presentation` обращается только `http-app.mjs` (`setWebhook` при старте); роутер и presenter'ы ответы не отправляют.

## Planned evolution

Структура сознательно идёт на компромиссы; план — уйти от них через порты:

- use case знает про Telegram: получает `chatId` и импортирует `telegramApiClient`, поэтому его нельзя вызвать из REST без Telegram;
- `application/` импортирует из `presentation/`: сценарий импортирует своего presenter'а;
- план: порты (интерфейсы «отправить сообщение получателю», «получить курс») объявить в `application/`, реализации — в инфраструктурном слое; `chatId` превратится в нейтральный `recipientId`, и исключение application → presentation исчезнет.

Переход механический, потому что presenter не содержит I/O и бизнес-решений: его методы только принимают простые данные и возвращают строки.

## Правила стиля кода

1. **Объекты-литералы, без классов.** Модуль — это `export const <имя> = { ... }` с методами. Свои `class` не объявлять. Единственное исключение — экземпляры самого Hono (`new Hono()`).
2. **Без DI.** Адаптеры не передаются параметрами и не подменяются, только импортируются.
3. **Один объект на файл.** Один модуль экспортирует один объект. Исключения: `index.mjs` ничего не экспортирует, `http-app.mjs` и `telegram-webhook-router.mjs` экспортируют готовые приложения Hono (`httpApp`, `telegramWebhookRouter`), `config.mjs` экспортирует объект `config` и функцию `validateConfig()`.
4. **Имена файлов в kebab-case.** Сценарий — `<действие>-use-case.mjs`, его презентер — `<то же действие>-presenter.mjs`, адаптер — `<сервис>-api-client.mjs`. Имена объектов в camelCase: `getWeatherUseCase`, `getWeatherPresenter`, `weatherApiClient`.
5. **`index.mjs` содержит только `serve()`.** Регистрация вебхука и сборка приложения живут в `presentation/http-app.mjs`.
6. **Конфигурация — через `config`.** Значения из `.env` и `.env.local` читает `src/config.mjs` и отдаёт объектом `config` со свойствами в camelCase: в месте использования видно, откуда значение — `config.weatherApiKey`, а не безымянная константа. `process.env` в остальном коде не читают. `validateConfig()` на старте проверяет значения самого `config`, а не отдельный список имён: новое свойство попадает под проверку само.
7. **Адаптер возвращает простые данные.** Ответ внешнего сервиса разбирается внутри адаптера, наружу уходят только нужные поля.
8. **Адаптер бросает ошибки с кодом, а не с текстом для пользователя.** Сообщение ошибки — служебное, оно идёт только в лог. Код лежит в свойстве `code`: `CITY_NOT_FOUND` (город не найден), `UNSUPPORTED_CURRENCY` (валюта не поддерживается), `SERVICE_UNAVAILABLE` (остальное: сбой сети, статус не 2xx, неожиданный формат ответа). Данные для текста адаптер кладёт рядом с кодом: `city`, `currency`. Сбой сети адаптер превращает в `SERVICE_UNAVAILABLE`, исходную ошибку кладёт в `cause`.
9. **Use case решает и отправляет.** У сценария один метод `execute({ chatId, ...аргументы })`: проверить доменные правила (`isValid`), вызвать адаптеры, получить формулировку ответа у своего presenter'а и отправить через `telegramApiClient`. Известные коды ошибок адаптеров переводятся в тексты presenter'а, служебное сообщение и `cause` идут в лог. Вычисления сценария живут здесь, а не в адаптере: пересчёт суммы на курс делает `convertCurrencyUseCase`.
10. **Presenter — только формулировки.** Объект в `presentation/`, по одному на use case, имя `<сценарий>Presenter`. Методы названы по бизнес-результату (`converted`, `unknownCurrency`, `ratesUnavailable`), принимают простые данные и только возвращают строки. I/O и бизнес-решений в presenter'е нет.
11. **Роутер — вход и разбор.** Принимает вебхук, отфильтровывает апдейты без текстового сообщения, разбирает текст команды в простые данные (chatId и аргументы) и вызывает use case. Формулировать ответы роутер не должен.
12. Тексты ответов и сообщений об ошибках — на русском.

## Вебхук

- Актуальный бот получает апдейты только через вебхук: Telegram присылает каждый апдейт запросом `POST /webhook`.
- Публичный адрес — туннель Cloudflare (cloudflared). Адрес меняется при каждом запуске туннеля, поэтому его кладут в личный файл разработчика `.env.local` в переменную `PUBLIC_URL`. Запуск туннеля — `npm run tunnel` (то же самое через `pnpm tunnel`).
- `.env` (секреты) и `.env.local` подключаются флагами `--env-file=.env --env-file-if-exists=.env.local` в команде `start` (package.json); в коде `process.env` не читают. Путь `/webhook` к адресу добавляет `http-app.mjs`: вебхук = `PUBLIC_URL` + `/webhook`.
- Вебхук регистрируется при каждом старте, до запуска сервера: `http-app.mjs` сначала вызывает `validateConfig()`, затем `telegramApiClient.setWebhook(WEBHOOK_URL)`. `index.mjs` импортирует `http-app.mjs`, поэтому регистрация выполняется раньше `serve()`. Отдельного скрипта для установки вебхука нет.
- Без обязательных переменных (валидация перечислит нехватку) или при отказе `setWebhook` процесс печатает подсказку и завершается с кодом 1, без трейса. Запускать сервер в таком состоянии нельзя: он работал бы, но сообщений не получал бы.
- Вместе с адресом передаётся `secret_token`. Обработчик `/webhook` в роутере сверяет заголовок `X-Telegram-Bot-Api-Secret-Token` с `config.webhookSecret`: при несовпадении отвечает `403` и пишет предупреждение в лог, тело запроса не читает.
- Апдейты без `message` (например, отредактированное сообщение) и битый JSON фильтруются: роутер отвечает `200`, и Telegram апдейт не повторяет. Сообщение без текста (стикер, фото) получает ответ по умолчанию; `chat.id` не число — фильтр.
- Запрос на неизвестный путь получает `404` с JSON `{"error": "Not found"}`.
- `GET /health` отвечает `200` и `{"status": "ok"}` — путь для health check платформы (`healthCheckPath` в `render.yaml`) и ручной проверки живости.
- cloudflared должен проксировать публичный адрес на порт сервера (сейчас `3001`).

## Деплой на Render

- Инфраструктура как код: `render.yaml` в корне репозитория (Blueprint). Создание: Render → New → Blueprint → выбрать репозиторий и ветку с коммитами; переменные с `sync: false` Render попросит вписать при создании.
- Сервис: тип web, Root Directory `01-bot/04-bot-hono`, build `npm install`, start `npm start`, health check `/health`. Порт платформа передаёт в `PORT` — сервер слушает `config.port` (локально fallback 3001).
- Секреты (`TELEGRAM_TOKEN`, `WEBHOOK_SECRET`, `WEATHER_API_KEY`) — Secret File `.env` в настройках сервиса: Render монтирует его в `/etc/secrets/.env`, и `startCommand` подключает флагом `--env-file=/etc/secrets/.env`. `PUBLIC_URL` — обычная переменная окружения (или оставьте пустой: конфиг подхватит `RENDER_EXTERNAL_URL`). `.env.local` на сервере нет — локальные флаги `--env-file-if-exists` это переживают, а нехватку обязательных значений ловит `validateConfig()`.
- `PUBLIC_URL` — домен сервиса `https://<имя>.onrender.com`; можно не задавать — конфиг подхватит платформенный `RENDER_EXTERNAL_URL`. Туннель на платформе не нужен: сервис сам получает публичный домен.

## Конфигурация и секреты

- Секреты лежат в `.env` папки бота: `TELEGRAM_TOKEN`, `WEBHOOK_SECRET`, `WEATHER_API_KEY`. Файл внесён в `.gitignore`; образец — `.env.example`.
- Адрес туннеля — не секрет, но меняется при каждом запуске cloudflared, поэтому он в личном файле разработчика `.env.local` (тоже в `.gitignore`): `PUBLIC_URL=https://<адрес>.trycloudflare.com`. Запуск туннеля — `npm run tunnel` (то же самое через `pnpm tunnel`), выданный URL копируют в `PUBLIC_URL`. На Render домен подставляет сама платформа через `RENDER_EXTERNAL_URL` (см. «Деплой на Render»).
- Код читает значения из объекта `config` (`src/config.mjs`), не из `process.env`: в месте использования видно, откуда значение (`config.weatherApiKey`). Свойства в camelCase.
- `validateConfig()` падает на старте, если не хватает обязательной переменной: проверяет значения самого `config`, новое свойство попадает под проверку само.
- Значения секретов не попадают в код, документы, логи и ответы.
- Секрет оказался в коммите — историю переписывают до публикации, удаления файла из индекса мало.
- Секрет вебхука — 1–256 символов из `A-Z`, `a-z`, `0-9`, `_`, `-`.

## Внешние API

| Сервис | Назначение | Что учесть |
|---|---|---|
| Telegram Bot API | `sendMessage`, `setWebhook` | В ответе всегда есть `ok`; при `ok: false` текст ошибки в `description` |
| WeatherAPI.com | текущая погода | Нужен ключ. Ошибки приходят с кодом в `data.error.code`: 1006 — город не найден. Города принимаются и кириллицей, и латиницей |
| Frankfurter v2 | курс одной валюты к другой | Ключ не нужен. `/v2/rate/{base}/{quote}` принимает `date` и `providers`, но не `amount`: сумма пересчитывается умножением на курс в сценарии |
| JokeAPI v2 | случайная шутка, при желании из категории | Ключ не нужен. `GET /joke/<Категория>?safe-mode`; без категории — `Any`. Категории регистронезависимы. Ошибка — `error: true` в теле (HTTP 400): так сервис отвечает и на неизвестную категорию, и на категорию без безопасных шуток. `type`: `single` (`joke`) или `twopart` (`setup`, `delivery`) |
| Dog CEO | случайное фото собаки | Ключ не нужен. `GET /breeds/image/random`; `message` — адрес картинки, `status: success` при успехе. Картинку в чат отправляет Telegram (`sendPhoto` по ссылке) |

## Команды бота

| Команда | Действие | Сценарий |
|---|---|---|
| `start` | приветствие и список команд | `start-greeting` |
| `weather <город>` | погода в городе | `get-weather` |
| `convert <сумма> <из> <в>` | пересчёт между валютами по курсу Frankfurter | `convert-currency` |
| `joke [категория]` | случайная шутка, при желании из категории | `joke` |
| `dog` | случайное фото собаки | `dog` |
| всё остальное | «Рад буду помочь, выбери команду» и список команд | `unrecognized-message` |

- Команда распознаётся и с `/`, и без него, регистр не важен.
- В группах Telegram добавляет к команде имя бота (`/convert@MyBot`) — суффикс отрезается, команда работает как без него.
- На сообщения без текста (стикер, фото) бот отвечает по умолчанию, как на неизвестную команду. Апдейты без нового сообщения (отредактированное) игнорируются.
- `convert`: сумма — положительное число (дробная часть через точку или запятую), валюты — трёхбуквенные коды. В тексте результата до 4 знаков после запятой и разделитель тысяч (`1,152.375`).
- `joke`: категория — одно слово, регистр не важен; без категории — любая тема. Шутки запрашиваются в безопасном режиме (safe-mode) и приходят как есть, на английском. Двухчастная шутка: завязка, пустая строка, развязка.
- `dog`: слова после команды игнорируются; фото приходит картинкой (sendPhoto по ссылке), без подписи. Ошибка отправки картинки — отдельная подсказка «Не получилось отправить фото».

### Как добавить команду

1. Нужна новая внешняя система — создать `adapters/<сервис>-api-client.mjs` с объектом-литералом.
2. Создать `presentation/<действие>-presenter.mjs` с объектом `<действие>Presenter`: методы по бизнес-результату, простые данные → строки.
3. Создать `application/<действие>-use-case.mjs` с объектом `<действие>UseCase` и методом `execute({ chatId, ... })`: доменная проверка, вызов адаптеров, формулировка через presenter, отправка через `telegramApiClient`.
4. Добавить команду в таблицу `SCENARIOS` роутера: сценарий и разбор её аргументов (`parse`).
5. Дописать команду в список `COMMANDS` сценария `start-greeting-use-case.mjs`.

## Запуск и проверка

```
cd 01-bot/04-bot-hono
npm install
npm run tunnel    # в отдельном терминале; то же самое через pnpm tunnel
npm run start     # подключает .env и .env.local через --env-file
```

Перед сдачей изменений:

- Синтаксис изменённых файлов проверять через `node --check <файл>`.
- Методы адаптеров и presenter'ов можно вызывать напрямую из `node` без подмен — в них нет I/O. Сценарий проверяют с подменой `telegramApiClient.sendMessage`, иначе ответ уйдёт в настоящий чат:

  ```js
  import { telegramApiClient } from './src/adapters/telegram-api-client.mjs';
  import { convertCurrencyUseCase } from './src/application/convert-currency-use-case.mjs';

  telegramApiClient.sendMessage = async (chatId, text) => console.log(`→ ${chatId}: ${text}`);
  await convertCurrencyUseCase.execute({ chatId: 1, amount: 100, from: 'USD', to: 'EUR' });
  ```

- Ответ на сообщение целиком проверяют через роутер внутри процесса, с той же подменой `sendMessage` и с секретом из `config` (файл в папке бота, запуск: `node --env-file=.env check.mjs`):

  ```js
  import { telegramApiClient } from './src/adapters/telegram-api-client.mjs';
  import { telegramWebhookRouter } from './src/presentation/telegram-webhook-router.mjs';
  import { config } from './src/config.mjs';

  telegramApiClient.sendMessage = async (chatId, text) => console.log(text);

  await telegramWebhookRouter.request('/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': config.webhookSecret },
    body: JSON.stringify({ message: { chat: { id: 1 }, text: 'weather Москва' } }),
  }); // текст ответа в консоли
  ```

- Для импорта `http-app.mjs` нужны значения конфигурации: запускать через `npm start` или с `--env-file=.env`, иначе `validateConfig()` завершит процесс с кодом 1.
- Импорт `presentation/http-app.mjs` регистрирует вебхук в Telegram. Для проверки без этого эффекта импортировать `telegram-webhook-router.mjs` и вызывать маршрут внутри процесса:

  ```js
  import { telegramWebhookRouter } from './src/presentation/telegram-webhook-router.mjs';

  const res = await telegramWebhookRouter.request('/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': 'wrong' },
    body: '{}',
  }); // ожидается 403
  ```

- Запрос с верным секретом и настоящим `chat_id` без подмены `sendMessage` реально отправляет ответ в этот чат.
- Кириллицу не отправлять через `curl` в Git Bash: он кодирует её в Windows-1251, сервер получает испорченный текст, и WeatherAPI отвечает `No matching location found`. Тестовый запрос с кириллицей делать через `fetch` в `node`.
- Тестовый сервер останавливать сразу после проверки: он занимает порт `3001`, и `npm run start` падает с `EADDRINUSE`. Если порт занят, его держит сервер пользователя, этот процесс не трогать.
- В Git Bash `kill $!` не останавливает `node`, запущенный в фоне. Взять PID из `netstat -ano | grep :3001`, выполнить `taskkill //PID <pid> //T //F` и убедиться, что порт свободен.

## Git

- Коммитить и пушить только по явной просьбе.
- `.env`, `.env.local` и `node_modules/` не коммитить.
