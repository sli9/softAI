import { Hono } from 'hono';
import { telegramController } from './telegram-controller.mjs';
import { WEBHOOK_SECRET } from '../../../token.mjs';

export const telegramRoutes = new Hono();

telegramRoutes.post('/webhook', async (c) => {
  const secret = c.req.header('X-Telegram-Bot-Api-Secret-Token');
  if (secret !== WEBHOOK_SECRET) {
    console.warn('Отклонён запрос с неверным секретом вебхука');
    return c.json({ error: 'Forbidden' }, 403);
  }

  const update = await c.req.json();
  await telegramController.processUpdate(update);
  return c.json({ ok: true });
});
