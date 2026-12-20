import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { unrecognizedMessagePresenter } from '../presentation/unrecognized-message-presenter.mjs';

const COMMANDS = [
  '/start - приветствие',
  '/convert <сумма> <из валюты> <в валюту> - конвертация, например /convert 100 USD EUR',
  '/weather <город> - погода сейчас, например /weather Минск',
  '/joke [категория] - шутка, например /joke programming',
  '/dog - случайное фото собаки',
];

// Ответ по умолчанию: обязательная фраза «Рад буду помочь, выбери команду» и список команд.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const unrecognizedMessageUseCase = {
  // chatId — куда ответить
  async execute({ chatId }) {
    await telegramApiClient.sendMessage(chatId, unrecognizedMessagePresenter.unrecognized({ commands: COMMANDS }));
  },
};
