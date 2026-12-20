// Формулировки ответов команды convert: простые данные на входе, строки на выходе.
// Временное исключение: объект импортируется сценарием из application/.
// Здесь нет I/O и бизнес-решений — тогда превратить presenter в порт можно механически.

const FORMAT_HINT = 'Формат: /convert <сумма> <из валюты> <в валюту>\nНапример: /convert 100 USD EUR';

export const convertCurrencyPresenter = {
  // По умолчанию до 4 знаков после запятой и разделитель тысяч: 1152.375 → "1,152.375"
  formatNumber(value, maximumFractionDigits = 4, useGrouping = true) {
    return value.toLocaleString('en-US', { maximumFractionDigits, useGrouping });
  },

  converted({ amount, from, to, result, rate, date }) {
    return [
      `💱 ${this.formatNumber(amount)} ${from} = ${this.formatNumber(result)} ${to}`,
      `Курс на ${date}: 1 ${from} = ${this.formatNumber(rate, 8, false)} ${to}`,
    ].join('\n');
  },

  invalidRequest() {
    return `🤔 Не понял запрос.\n${FORMAT_HINT}`;
  },

  // currency — код, который отверг сервис; если сервис его не назвал, перечисляем обе запрошенные
  unknownCurrency({ currency, from, to }) {
    return `❌ Не знаю такую валюту (${currency ?? `${from} или ${to}`}).\n${FORMAT_HINT}`;
  },

  ratesUnavailable() {
    return '⚠️ Сервис курсов сейчас недоступен, попробуй позже.';
  },
};
