import { Hono } from 'hono';
import { config, validateConfig } from '../config.mjs';
import { telegramWebhookRouter } from './telegram-webhook-router.mjs';
import { telegramApiClient } from '../adapters/telegram-api-client.mjs';

// Конфигурация приходит из .env и .env.local — их подключают флаги --env-file
// в команде запуска. Без обязательных переменных падаем сразу, а не при первом запросе
try {
  validateConfig();
} catch (err) {
  console.error(err.message);
  console.error('Заполните .env (образец — .env.example) и .env.local: PUBLIC_URL туннеля');
  process.exit(1);
}

// PUBLIC_URL — адрес туннеля без пути; вебхук всегда на /webhook
const WEBHOOK_URL = `${config.publicUrl.replace(/\/+$/, '')}/webhook`;

try {
  await telegramApiClient.setWebhook(WEBHOOK_URL);
} catch (err) {
  console.error(`Не удалось зарегистрировать вебхук ${WEBHOOK_URL}:`, err.message);
  console.error('Проверьте, что туннель запущен (npm run tunnel), и что PUBLIC_URL в .env.local актуален');
  process.exit(1);
}
console.log('Webhook установлен:', WEBHOOK_URL);

const app = new Hono();

app.route('/', telegramWebhookRouter);

// Здоровье сервиса: для health check платформы и ручной проверки живости
app.get('/health', (c) => c.json({ status: 'ok' }));

app.notFound((c) => c.json({ error: 'Not found' }, 404));

export const httpApp = app;
