import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { jokesApiClient } from '../adapters/jokes-api-client.mjs';
import { jokePresenter } from '../presentation/joke-presenter.mjs';

// Случайная шутка, при желании из выбранной категории.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const jokeUseCase = {
  // chatId — куда ответить; args — слова после команды: категория и, возможно, лишние
  async execute({ chatId, args }) {
    if (args.length > 1) {
      await telegramApiClient.sendMessage(chatId, jokePresenter.invalidRequest());
      return;
    }

    const category = args[0];

    let text;
    try {
      const joke = await jokesApiClient.getJoke(category);
      text = jokePresenter.joke(joke);
    } catch (err) {
      if (err.code === 'JOKES_NOT_FOUND') {
        text = jokePresenter.unknownCategory({ category });
      } else {
        console.error('jokeUseCase: не удалось получить шутку:', err.message, err.cause?.message ?? '');
        text = jokePresenter.serviceUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },
};
