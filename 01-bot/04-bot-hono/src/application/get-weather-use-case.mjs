import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { weatherApiClient } from '../adapters/weather-api-client.mjs';
import { getWeatherPresenter } from '../presentation/get-weather-presenter.mjs';

// Погода в городе прямо сейчас.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const getWeatherUseCase = {
  // chatId — куда ответить; city — весь текст после команды
  async execute({ chatId, city }) {
    let text;
    try {
      if (!city) {
        text = getWeatherPresenter.cityMissing();
      } else {
        text = getWeatherPresenter.currentWeather(await weatherApiClient.getCurrentWeather(city));
      }
    } catch (err) {
      if (err.code === 'CITY_NOT_FOUND') {
        text = getWeatherPresenter.cityNotFound({ city: err.city });
      } else {
        console.error('getWeatherUseCase: не удалось получить погоду:', err.message, err.cause?.message ?? '');
        text = getWeatherPresenter.serviceUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },
};
