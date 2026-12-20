import { TELEGRAM_TOKEN } from '../token.mjs';

const API_URL = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;
const POLL_INTERVAL = 3000;
let offset = 0;

// Отправляем текст обратно в чат, добавив "ха-ха" в конец
async function sendMessage(chatId, text) {
  const res = await fetch(
    `${API_URL}/sendMessage?chat_id=${chatId}&text=${encodeURIComponent(text + ' ха-ха')}`
  );
  const data = await res.json();

  if (!data.ok) {
    throw new Error(`Telegram API error: ${data.description}`);
  }
}

// Если апдейт содержит текстовое сообщение — повторяем его с "ха-ха"
function processUpdate(update) {
  if (!update.message || !update.message.text) return;

  console.log('Повторяем:', update.message.text);
  sendMessage(update.message.chat.id, update.message.text).catch((err) =>
    console.error('Ошибка при отправке:', err.message)
  );
}

setInterval(async () => {
  try {
    const updates = await fetch(`${API_URL}/getUpdates?offset=${offset}&timeout=0`).then((r) => r.json());
    if (!updates.ok) throw new Error(updates.description);

    for (const update of updates.result) {
      processUpdate(update);
      offset = update.update_id + 1;
    }
  } catch (err) {
    console.error('Ошибка при получении апдейтов:', err.message);
  }
}, POLL_INTERVAL);

console.log('Эхо-бот запущен, опрашиваем апдейты каждые', POLL_INTERVAL / 1000, 'сек...');
