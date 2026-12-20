import { Hono } from 'hono';
import { telegramWebhookRouter } from './telegram-webhook-router.mjs';
import { telegramApiClient } from '../adapters/telegram-api-client.mjs';

// Адрес туннеля приходит из .env в папке бота; файл не обязателен, если WEBHOOK_URL задан в окружении
try {
  process.loadEnvFile();
} catch (err) {
  if (err.code !== 'ENOENT') throw err;
}

const WEBHOOK_URL = process.env.WEBHOOK_URL?.trim();

// Без адреса вебхук не зарегистрировать: бот запускался бы, но сообщений не получал бы
if (!WEBHOOK_URL) {
  console.error('WEBHOOK_URL не задан. Укажите в .env адрес туннеля ngrok, например: WEBHOOK_URL=https://<адрес>.ngrok-free.dev/webhook');
  process.exit(1);
}

try {
  await telegramApiClient.setWebhook(WEBHOOK_URL);
} catch (err) {
  console.error(`Не удалось зарегистрировать вебхук ${WEBHOOK_URL}:`, err.message);
  console.error('Проверьте, что туннель запущен, а адрес заканчивается на /webhook');
  process.exit(1);
}
console.log('Webhook установлен:', WEBHOOK_URL);

const app = new Hono();

app.route('/', telegramWebhookRouter);

app.notFound((c) => c.json({ error: 'Not found' }, 404));

export const httpApp = app;
