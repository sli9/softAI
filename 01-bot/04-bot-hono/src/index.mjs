import { serve } from '@hono/node-server';
import app from './presentation/app.mjs';

const PORT = 3001;

serve({ fetch: app.fetch, port: PORT }, (info) => {
  console.log(`Сервер запущен: http://localhost:${info.port}`);
});
