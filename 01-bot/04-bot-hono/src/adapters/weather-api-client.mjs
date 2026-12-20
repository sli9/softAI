import { WEATHER_API_KEY } from '../../../token.mjs';

// Ошибка сервиса: текст — для лога, код SERVICE_UNAVAILABLE — для роутера
function unavailable(message, cause) {
  return Object.assign(new Error(message, { cause }), { code: 'SERVICE_UNAVAILABLE' });
}

// Адаптер к WeatherAPI.com
export const weatherApiClient = {
  async getCurrentWeather(city) {
    if (!WEATHER_API_KEY) {
      throw unavailable('WEATHER_API_KEY не задан в token.mjs');
    }

    const url = `https://api.weatherapi.com/v1/current.json?key=${WEATHER_API_KEY}&q=${encodeURIComponent(city)}&lang=ru`;

    let res;
    let data = null;
    try {
      res = await fetch(url);
      data = await res.json();
    } catch (err) {
      throw unavailable('Нет ответа WeatherAPI или ответ не JSON', err);
    }

    // 1006 — город не найден, остальные коды (ключ, квота, сбой) — недоступность сервиса
    if (data?.error?.code === 1006) {
      throw Object.assign(new Error(`WeatherAPI: город не найден (${city})`), { code: 'CITY_NOT_FOUND', city });
    }

    if (!res.ok) {
      throw unavailable(`WeatherAPI: HTTP ${res.status} (${data?.error?.message ?? 'без описания'})`);
    }

    const { location, current } = data ?? {};
    if (!location?.name || !location.country || !current?.condition || typeof current.temp_c !== 'number') {
      throw unavailable('WeatherAPI: неожиданный формат ответа');
    }

    return {
      city: location.name,
      country: location.country,
      tempC: current.temp_c,
      feelsLikeC: current.feelslike_c,
      condition: current.condition.text,
      humidity: current.humidity,
      windKph: current.wind_kph,
    };
  },
};
