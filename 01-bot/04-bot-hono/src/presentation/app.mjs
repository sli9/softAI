import { Hono } from 'hono';
import { telegramRoutes } from './routes.mjs';
import { telegramApi } from '../adapters/telegram-adapter.mjs';

const WEBHOOK_URL = 'https://amirah-discrete-polly.ngrok-free.dev/webhook';

await telegramApi.setWebhook(WEBHOOK_URL);
console.log('Webhook установлен:', WEBHOOK_URL);

const app = new Hono();

app.route('/', telegramRoutes);

app.notFound((c) => c.json({ error: 'Not found' }, 404));

export default app;
