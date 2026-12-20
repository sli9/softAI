import { TELEGRAM_TOKEN } from '../token.mjs';
import { getUpdates } from '../01-simpliest-bot/index.mjs';

const API_URL = `https://api.telegram.org/bot${TELEGRAM_TOKEN}`;

const POLL_INTERVAL = 3000; // 3 секунды
let offset = 0;

function processUpdate(update) {
  console.log('Новое обновление:', JSON.stringify(update, null, 2));
}

// Запрашиваем апдейты каждые POLL_INTERVAL миллисекунд
setInterval(async () => {
  try {
    const updates = await getUpdates(offset);

    for (const update of updates) {
      processUpdate(update);
      // offset = id последнего апдейта + 1, чтобы не получать его снова
      offset = update.update_id + 1;
    }
  } catch (err) {
    console.error('Ошибка при получении апдейтов:', err.message);
  }
}, POLL_INTERVAL);

console.log('Бот запущен, опрашиваем апдейты каждые', POLL_INTERVAL / 1000, 'сек...');
