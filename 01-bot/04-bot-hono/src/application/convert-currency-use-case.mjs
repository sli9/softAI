import { telegramApiClient } from '../adapters/telegram-api-client.mjs';
import { frankfurterApiClient } from '../adapters/frankfurter-api-client.mjs';
import { convertCurrencyPresenter } from '../presentation/convert-currency-presenter.mjs';

const CURRENCY_PATTERN = /^[a-z]{3}$/i;

// Пересчёт суммы из одной валюты в другую по курсу Frankfurter.
// Временное исключение зависимостей: сценарий импортирует своего presenter'а из presentation/
export const convertCurrencyUseCase = {
  // chatId — куда ответить; amount — положительное число; from/to — трёхбуквенные коды валют.
  // Всё, что вызывающий не смог разобрать, приходит undefined и отсекается isValid
  async execute({ chatId, amount, from, to }) {
    if (!this.isValid({ amount, from, to })) {
      await telegramApiClient.sendMessage(chatId, convertCurrencyPresenter.invalidRequest());
      return;
    }

    let text;
    try {
      const { date, base, quote, rate } = await frankfurterApiClient.getRate(from.toUpperCase(), to.toUpperCase());
      text = convertCurrencyPresenter.converted({ amount, from: base, to: quote, result: amount * rate, rate, date });
    } catch (err) {
      if (err.code === 'UNSUPPORTED_CURRENCY') {
        text = convertCurrencyPresenter.unknownCurrency({ currency: err.currency, from: from.toUpperCase(), to: to.toUpperCase() });
      } else {
        console.error('convertCurrencyUseCase: не удалось получить курс:', err.message, err.cause?.message ?? '');
        text = convertCurrencyPresenter.ratesUnavailable();
      }
    }

    await telegramApiClient.sendMessage(chatId, text);
  },

  // Доменные правила: сумма положительная, валюты — буквенные коды из трёх символов
  isValid({ amount, from, to }) {
    return Number.isFinite(amount) && amount > 0
      && CURRENCY_PATTERN.test(from) && CURRENCY_PATTERN.test(to);
  },
};
