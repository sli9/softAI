import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { dogApiClient } from '../adapters/dog-api-client.mjs';
import { dogPresenter } from '../presentation/dog-presenter.mjs';

// Случайное фото собаки; слова после команды игнорируются.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const dogUseCase = {
  // chatId — куда ответить
  async execute({ chatId }) {
    let photo;
    try {
      photo = await dogApiClient.getRandomPhoto();
    } catch (err) {
      console.error('dogUseCase: не удалось получить фото:', err.message, err.cause?.message ?? '');
      await telegramApiClient.sendMessage(chatId, dogPresenter.serviceUnavailable());
      return;
    }

    try {
      await telegramApiClient.sendPhoto(chatId, photo.url);
    } catch (err) {
      console.error('dogUseCase: не удалось отправить фото:', err.message);
      await telegramApiClient.sendMessage(chatId, dogPresenter.sendFailed());
    }
  },
};
