import { serve } from '@hono/node-server';
import { httpApp } from './presentation/http-app.mjs';

const PORT = 3001;

serve({ fetch: httpApp.fetch, port: PORT }, (info) => {
  console.log(`Сервер запущен: http://localhost:${info.port}`);
});
