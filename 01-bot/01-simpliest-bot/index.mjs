import { TELEGRAM_TOKEN } from '../token.mjs';

const API_URL = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;

export async function getUpdates(offset = 0) {
  const res = await fetch(`${API_URL}/getUpdates?offset=${offset}&timeout=0`);
  const data = await res.json();

  if (!data.ok) {
    throw new Error(`Telegram API error: ${data.description}`);
  }

  return data.result;
}

// Тестовый запуск
const updates = await getUpdates();
console.log(updates);
