import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { startGreetingPresenter } from '../presentation/start-greeting-presenter.mjs';

const EXAMPLES = [
  '/convert 100 USD EUR',
  '/weather Минск',
  '/joke programming',
  '/dog',
];

// Приветствие: бот представляется, перечисляет умения и показывает примеры.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const startGreetingUseCase = {
  // chatId — куда ответить; firstName — имя из профиля Telegram, может отсутствовать
  async execute({ chatId, firstName }) {
    await telegramApiClient.sendMessage(chatId, startGreetingPresenter.greeting({ firstName, examples: EXAMPLES }));
  },
};
