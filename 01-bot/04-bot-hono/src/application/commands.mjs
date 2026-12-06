import { weatherApi } from '../adapters/weather-api-adapter.mjs';
import { frankfurterApi } from '../adapters/frankfurter-adapter.mjs';

const HELP_TEXT = [
  'Привет! Я бот-помощник 🤖',
  '',
  'Доступные команды:',
  '• start — приветствие и подсказка по командам',
  '• weather <город> — погода в указанном городе (например: weather Москва)',
  '• convert <сумма> <валюта> — перевод в доллары США (например: convert 100 EUR)',
].join('\n');

// Команды бота
export const commandService = {
  start() {
    return HELP_TEXT;
  },

  async weather(city) {
    const w = await weatherApi.getCurrentWeather(city);
    return [
      `🌤 Погода в городе ${w.city} (${w.country}):`,
      `• ${w.condition}, ${w.tempC}°C (ощущается как ${w.feelsLikeC}°C)`,
      `• Влажность: ${w.humidity}%`,
      `• Ветер: ${w.windKph} км/ч`,
    ].join('\n');
  },

  async convert(amount, currency) {
    const r = await frankfurterApi.convertToUsd(amount, currency);
    return `💱 ${r.amount} ${r.currency} = ${r.usd} USD (курс на ${r.date})`;
  },
};
