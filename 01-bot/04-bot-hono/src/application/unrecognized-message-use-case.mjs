import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { unrecognizedMessagePresenter } from '../presentation/unrecognized-message-presenter.mjs';

// Нераспознанное сообщение: бот не понял команду и подсказывает, с чего начать.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const unrecognizedMessageUseCase = {
  // chatId — куда ответить
  async execute({ chatId }) {
    await telegramApiClient.sendMessage(chatId, unrecognizedMessagePresenter.unrecognized({ hintCommand: 'start' }));
  },
};
