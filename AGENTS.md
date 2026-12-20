# AGENTS.md

Проект Telegram-ботов на Node.js: ES-модули (`.mjs`), встроенный `fetch`, без TypeScript и сборки. В этом файле зафиксирован архитектурный подход, выбранный для бота на Hono (`01-bot/04-bot-hono`). Придерживаться его во всех дальнейших изменениях.

## Структура репозитория

```
incubAI/
├── AGENTS.md
├── README.md
├── .gitignore
└── 01-bot/
    ├── token.mjs                # секреты, в git не попадает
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
├── presentation/                      # вход (webhook), разбор команд, формулировки ответов
│   ├── http-app.mjs                   # регистрация вебхука, сборка приложения, 404
│   ├── telegram-webhook-router.mjs    # /webhook: секрет, разбор команды, вызов сценария
│   ├── start-greeting-presenter.mjs
│   ├── get-weather-presenter.mjs
│   ├── convert-currency-presenter.mjs
│   └── unrecognized-message-presenter.mjs
├── application/                       # сценарии: решают, что происходит, и отправляют ответы
│   ├── start-greeting-use-case.mjs
│   ├── get-weather-use-case.mjs
│   ├── convert-currency-use-case.mjs
│   └── unrecognized-message-use-case.mjs
└── adapters/                          # I/O с внешними API: по одному объекту на сервис
    ├── telegram-api-client.mjs
    ├── weather-api-client.mjs
    └── frankfurter-api-client.mjs
```

В папке бота также лежат `.env` (адрес туннеля, в git не попадает) и `.env.example` (его образец).

| Слой | Папка | Ответственность | Пример |
|---|---|---|---|
| Presentation | `presentation/` | Принимает вход (webhook), фильтрует лишнее, разбирает текст команды в простые данные для use case, вызывает его. Содержит presenter'ы: объекты, превращающие результат в текст ответа | `telegramWebhookRouter`, `convertCurrencyPresenter` |
| Application | `application/` | Use case: решает, что происходит и кто получит какое сообщение; формулировку берёт у своего presenter'а, отправляет через адаптер | `convertCurrencyUseCase` |
| Adapters | `adapters/` | I/O с внешними системами; единственное место, где известны их адреса и формат ответов | `telegramApiClient` |

Зависимости через прямые импорты:

```
index.mjs     → presentation
presentation  → application (роутер вызывает сценарии)
application   → adapters, token.mjs
application   → presentation  ← временное исключение, см. «Planned evolution»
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
3. **Один объект на файл.** Один модуль экспортирует один объект. Исключения: `index.mjs` ничего не экспортирует, `http-app.mjs` и `telegram-webhook-router.mjs` экспортируют готовые приложения Hono (`httpApp`, `telegramWebhookRouter`).
4. **Имена файлов в kebab-case.** Сценарий — `<действие>-use-case.mjs`, его презентер — `<то же действие>-presenter.mjs`, адаптер — `<сервис>-api-client.mjs`. Имена объектов в camelCase: `getWeatherUseCase`, `getWeatherPresenter`, `weatherApiClient`.
5. **`index.mjs` содержит только `serve()`.** Регистрация вебхука и сборка приложения живут в `presentation/http-app.mjs`.
6. **Адаптер возвращает простые данные.** Ответ внешнего сервиса разбирается внутри адаптера, наружу уходят только нужные поля.
7. **Адаптер бросает ошибки с кодом, а не с текстом для пользователя.** Сообщение ошибки — служебное, оно идёт только в лог. Код лежит в свойстве `code`: `CITY_NOT_FOUND` (город не найден), `UNSUPPORTED_CURRENCY` (валюта не поддерживается), `SERVICE_UNAVAILABLE` (остальное: сбой сети, статус не 2xx, неожиданный формат ответа). Данные для текста адаптер кладёт рядом с кодом: `city`, `currency`. Сбой сети адаптер превращает в `SERVICE_UNAVAILABLE`, исходную ошибку кладёт в `cause`.
8. **Use case решает и отправляет.** У сценария один метод `execute({ chatId, ...аргументы })`: проверить доменные правила (`isValid`), вызвать адаптеры, получить формулировку ответа у своего presenter'а и отправить через `telegramApiClient`. Известные коды ошибок адаптеров переводятся в тексты presenter'а, служебное сообщение и `cause` идут в лог. Вычисления сценария живут здесь, а не в адаптере: пересчёт суммы на курс делает `convertCurrencyUseCase`.
9. **Presenter — только формулировки.** Объект в `presentation/`, по одному на use case, имя `<сценарий>Presenter`. Методы названы по бизнес-результату (`converted`, `unknownCurrency`, `ratesUnavailable`), принимают простые данные и только возвращают строки. I/O и бизнес-решений в presenter'е нет.
10. **Роутер — вход и разбор.** Принимает вебхук, отфильтровывает апдейты без текстового сообщения, разбирает текст команды в простые данные (chatId и аргументы) и вызывает use case. Формулировать ответы роутер не должен.
11. Тексты ответов и сообщений об ошибках — на русском.

## Вебхук

- Актуальный бот получает апдейты только через вебхук: Telegram присылает каждый апдейт запросом `POST /webhook`.
- Публичный адрес — туннель ngrok. Адрес приходит в переменной окружения `WEBHOOK_URL`; в коде его нет, потому что ngrok выдаёт новый адрес при каждом запуске туннеля.
- Адрес читается из `.env` в папке `04-bot-hono` (загружается через `process.loadEnvFile()` в `http-app.mjs`). Файл необязателен, если `WEBHOOK_URL` задан в окружении. Образец — `.env.example`. Путь `/webhook` в адресе обязателен: без него запросы придут на несуществующий маршрут.
- Вебхук регистрируется при каждом старте, до запуска сервера: на верхнем уровне `http-app.mjs` вызывается `telegramApiClient.setWebhook(WEBHOOK_URL)`. `index.mjs` импортирует `http-app.mjs`, поэтому регистрация выполняется раньше `serve()`. Отдельного скрипта для установки вебхука нет.
- Без `WEBHOOK_URL` или при отказе `setWebhook` процесс печатает подсказку и завершается с кодом 1, без трейса. Запускать сервер в таком состоянии нельзя: он работал бы, но сообщений не получал бы.
- Вместе с адресом передаётся `secret_token`. Обработчик `/webhook` в роутере сверяет заголовок `X-Telegram-Bot-Api-Secret-Token` с `WEBHOOK_SECRET`: при несовпадении отвечает `403` и пишет предупреждение в лог, тело запроса не читает.
- Апдейты без текстового сообщения, с пустым или нестроковым `text`, без `chat.id` — а также битый JSON — фильтруются: роутер отвечает `200`, и Telegram апдейт не повторяет.
- Запрос на неизвестный путь получает `404` с JSON `{"error": "Not found"}`.
- ngrok должен проксировать публичный адрес на порт сервера (сейчас `3001`).

## Секреты

- Все секреты лежат в одном файле `01-bot/token.mjs`: `TELEGRAM_TOKEN`, `WEATHER_API_KEY`, `WEBHOOK_SECRET`. Файл внесён в `.gitignore`.
- Из папки слоя (`src/adapters/`, `src/presentation/` и так далее) путь до него `../../../token.mjs`.
- Не секреты в `token.mjs` не кладут. Адрес туннеля не секрет, поэтому он в `.env`.
- Значения секретов не попадают в код, документы, логи и ответы.
- Секрет оказался в коммите — историю переписывают до публикации, удаления файла из индекса мало.
- Секрет вебхука — 1–256 символов из `A-Z`, `a-z`, `0-9`, `_`, `-`.

## Внешние API

| Сервис | Назначение | Что учесть |
|---|---|---|
| Telegram Bot API | `sendMessage`, `setWebhook` | В ответе всегда есть `ok`; при `ok: false` текст ошибки в `description` |
| WeatherAPI.com | текущая погода | Нужен ключ. Ошибки приходят с кодом в `data.error.code`: 1006 — город не найден. Города принимаются и кириллицей, и латиницей |
| Frankfurter v2 | курс одной валюты к другой | Ключ не нужен. `/v2/rate/{base}/{quote}` принимает `date` и `providers`, но не `amount`: сумма пересчитывается умножением на курс в сценарии |

## Команды бота

| Команда | Действие | Сценарий |
|---|---|---|
| `start` | приветствие и список команд | `start-greeting` |
| `weather <город>` | погода в городе | `get-weather` |
| `convert <сумма> <из> <в>` | пересчёт между валютами по курсу Frankfurter | `convert-currency` |
| всё остальное | подсказка написать `start` | `unrecognized-message` |

- Команда распознаётся и с `/`, и без него, регистр не важен.
- Сообщения без текста игнорируются. На неверные аргументы бот отвечает подсказкой формата, на неизвестную команду — предлагает написать `start`.
- `convert`: сумма — положительное число (дробная часть через точку или запятую), валюты — трёхбуквенные коды. В тексте результата до 4 знаков после запятой и разделитель тысяч (`1,152.375`).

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
npm run start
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

- Ответ на сообщение целиком проверяют через роутер внутри процесса, с той же подменой `sendMessage`:

  ```js
  import { telegramApiClient } from './src/adapters/telegram-api-client.mjs';
  import { telegramWebhookRouter } from './src/presentation/telegram-webhook-router.mjs';
  import { WEBHOOK_SECRET } from '../token.mjs';

  telegramApiClient.sendMessage = async (chatId, text) => console.log(text);

  await telegramWebhookRouter.request('/webhook', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Telegram-Bot-Api-Secret-Token': WEBHOOK_SECRET },
    body: JSON.stringify({ message: { chat: { id: 1 }, text: 'weather Москва' } }),
  }); // текст ответа в консоли
  ```

- Для импорта `http-app.mjs` нужен `WEBHOOK_URL`, иначе процесс завершится с кодом 1.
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
- `token.mjs`, `.env` и `node_modules/` не коммитить.
