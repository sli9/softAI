// Конфигурация приложения. Значения приходят из .env и .env.local —
// их подключают флаги --env-file в команде запуска (см. package.json).
// В остальном коде process.env не читают: только этот объект.
export const config = {
  telegramToken: process.env.TELEGRAM_TOKEN,
  webhookSecret: process.env.WEBHOOK_SECRET,
  weatherApiKey: process.env.WEATHER_API_KEY,
  publicUrl: process.env.PUBLIC_URL,
};

// Падаем на старте, если забыли обязательную переменную, а не при первом
// запросе погоды. Проверяем значения самого config, а не отдельный список имён:
// новое свойство попадает под проверку само.
export function validateConfig() {
  const missing = Object.entries(config)
    .filter(([, value]) => value === undefined || value === '')
    .map(([key]) => key.replace(/[A-Z]/g, (ch) => `_${ch}`).toUpperCase());

  if (missing.length > 0) {
    throw new Error(`Не хватает обязательных переменных окружения: ${missing.join(', ')}`);
  }
}
