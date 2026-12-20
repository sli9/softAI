import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { startGreetingPresenter } from '../presentation/start-greeting-presenter.mjs';

const COMMANDS = [
  { signature: 'start', description: 'приветствие и подсказка по командам' },
  { signature: 'weather <город>', description: 'погода в указанном городе (например: weather Москва)' },
  { signature: 'convert <сумма> <из> <в>', description: 'пересчёт между валютами (например: convert 100 USD EUR)' },
];

// Приветствие: бот представляется и перечисляет, что умеет.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const startGreetingUseCase = {
  // chatId — куда ответить
  async execute({ chatId }) {
    await telegramApiClient.sendMessage(chatId, startGreetingPresenter.greeting({ commands: COMMANDS }));
  },
};
