import { telegramApi } from '../adapters/telegram-adapter.mjs';
import { handleCommands } from '../utils/handle-commands.mjs';

const UNKNOWN_ERROR_TEXT = 'Не удалось обработать команду. Попробуйте позже.';

// Текст для пользователя по коду ошибки от адаптера
const ERROR_TEXTS = {
  CITY_NOT_FOUND: (err) => `Город «${err.city}» не найден. Проверьте название.`,
  UNSUPPORTED_CURRENCY: (err) => `Валюта «${err.currency}» не поддерживается. Пример: convert 100 EUR`,
  SERVICE_UNAVAILABLE: () => 'Сервис временно недоступен. Попробуйте позже.',
};

// Контроллер Telegram-апдейтов
export const telegramController = {
  async processUpdate(update) {
    const message = update.message;
    if (!message?.text) return;

    let reply;
    try {
      reply = await handleCommands.run(message.text);
    } catch (err) {
      // Текст ошибки адаптера — служебный, он только для лога
      console.error('Ошибка обработки:', err.message, err.cause?.message ?? '');
      reply = `⚠️ ${ERROR_TEXTS[err.code]?.(err) ?? UNKNOWN_ERROR_TEXT}`;
    }

    // Не доставился ответ — ошибка уйдёт в маршрут: он ответит 500, и Telegram
    // пришлёт апдейт ещё раз. Подменять ответ текстом ошибки не нужно.
    await telegramApi.sendMessage(message.chat.id, reply);
  },
};
