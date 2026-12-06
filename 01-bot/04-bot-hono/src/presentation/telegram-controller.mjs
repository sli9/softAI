import { telegramApi } from '../adapters/telegram-adapter.mjs';
import { handleCommands } from '../utils/handle-commands.mjs';

// Контроллер Telegram-апдейтов
export const telegramController = {
  async processUpdate(update) {
    const message = update.message;
    if (!message?.text) return;

    let reply;
    try {
      reply = await handleCommands.run(message.text);
    } catch (err) {
      console.error('Ошибка обработки:', err.message, err.cause?.message ?? '');
      reply = `⚠️ ${err.message}`;
    }

    // Не доставился ответ — ошибка уйдёт в маршрут: он ответит 500, и Telegram
    // пришлёт апдейт ещё раз. Подменять ответ текстом ошибки не нужно.
    await telegramApi.sendMessage(message.chat.id, reply);
  },
};
