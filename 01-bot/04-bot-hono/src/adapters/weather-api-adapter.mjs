import { WEATHER_API_KEY } from '../../../token.mjs';

const UNAVAILABLE_TEXT = 'Сервис погоды временно недоступен. Попробуйте позже.';

// Адаптер к WeatherAPI.com
export const weatherApi = {
  async getCurrentWeather(city) {
    if (!WEATHER_API_KEY) {
      throw new Error('WEATHER_API_KEY не задан — вставьте ключ в token.mjs');
    }

    const url = `https://api.weatherapi.com/v1/current.json?key=${WEATHER_API_KEY}&q=${encodeURIComponent(city)}&lang=ru`;

    // Нет сети или тело не JSON: наружу уходит понятное сообщение, исходная ошибка — в cause
    let data;
    try {
      const res = await fetch(url);
      data = await res.json();
    } catch (err) {
      throw new Error(UNAVAILABLE_TEXT, { cause: err });
    }

    if (data?.error) {
      // 1006 — город не найден, остальные коды (ключ, квота, сбой) — недоступность сервиса
      throw new Error(
        data.error.code === 1006
          ? `Город «${city}» не найден. Проверьте название.`
          : `${UNAVAILABLE_TEXT} (${data.error.message})`,
      );
    }

    const { location, current } = data ?? {};
    if (!location?.name || !location.country || !current?.condition || typeof current.temp_c !== 'number') {
      throw new Error(UNAVAILABLE_TEXT);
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
