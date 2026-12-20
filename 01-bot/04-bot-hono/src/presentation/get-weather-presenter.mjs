// Формулировки ответов команды weather: простые данные на входе, строки на выходе.
// Временное исключение: объект импортируется сценарием из application/.
// Здесь нет I/O и бизнес-решений — тогда превратить presenter в порт можно механически.

export const getWeatherPresenter = {
  cityMissing() {
    return 'Укажите город: weather <город>, например: weather Москва';
  },

  currentWeather({ city, country, condition, tempC, feelsLikeC, humidity, windKph }) {
    return [
      `🌤 Погода в городе ${city} (${country}):`,
      `• ${condition}, ${tempC}°C (ощущается как ${feelsLikeC}°C)`,
      `• Влажность: ${humidity}%`,
      `• Ветер: ${windKph} км/ч`,
    ].join('\n');
  },

  cityNotFound({ city }) {
    return `⚠️ Город «${city}» не найден. Проверьте название.`;
  },

  serviceUnavailable() {
    return '⚠️ Сервис погоды временно недоступен. Попробуйте позже.';
  },
};
