import { Hono } from 'hono';
import { config } from '../config.mjs';
import { startGreetingUseCase } from '../application/start-greeting-use-case.mjs';
import { getWeatherUseCase } from '../application/get-weather-use-case.mjs';
import { convertCurrencyUseCase } from '../application/convert-currency-use-case.mjs';
import { jokeUseCase } from '../application/joke-use-case.mjs';
import { dogUseCase } from '../application/dog-use-case.mjs';
import { unrecognizedMessageUseCase } from '../application/unrecognized-message-use-case.mjs';

// Команда (без «/», регистр не важен, суффикс @имя_бота отрезается) → сценарий
// и разбор её аргументов из текста сообщения в простые данные для execute()
const SCENARIOS = {
  start: {
    useCase: startGreetingUseCase,
    // имя из профиля Telegram; может отсутствовать
    parse: (message) => ({
      firstName: typeof message.from?.first_name === 'string' ? message.from.first_name : undefined,
    }),
  },
  weather: {
    useCase: getWeatherUseCase,
    // город — весь текст после команды, включая пробелы
    parse: (message, args) => ({ city: args.join(' ') }),
  },
  convert: {
    useCase: convertCurrencyUseCase,
    // сумма — число (дробная часть и через запятую), из/в — коды валют
    parse: (message, args) => ({
      amount: Number(String(args[0] ?? '').replace(',', '.')),
      from: args[1],
      to: args[2],
    }),
  },
  joke: {
    useCase: jokeUseCase,
    // категория — одно слово; лишние слова отдаём сценарию: это неверный формат
    parse: (message, args) => ({ args }),
  },
  dog: {
    useCase: dogUseCase,
    // слова после команды игнорируются
    parse: () => ({}),
  },
};

export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post('/webhook', async (c) => {
  const secret = c.req.header('X-Telegram-Bot-Api-Secret-Token');
  if (secret !== config.webhookSecret) {
    console.warn('Отклонён запрос с неверным секретом вебхука');
    return c.json({ error: 'Forbidden' }, 403);
  }

  // Битый JSON фильтруем: Telegram такой апдейт не повторит
  const update = await c.req.json().catch(() => null);
  const message = update?.message;
  // Апдейт без нового сообщения (например, отредактированное) — игнорируем
  if (typeof message?.chat?.id !== 'number') {
    return c.json({ ok: true });
  }

  // Текста может не быть (стикер, фото) — это тоже сценарий по умолчанию
  const text = typeof message.text === 'string' ? message.text : '';
  const [rawCommand, ...args] = text.trim().split(/\s+/).filter(Boolean);
  // '/Joke@MyBot' → 'joke': регистр не важен, суффикс имени бота отрезается
  const command = rawCommand
    ? rawCommand.toLowerCase().replace(/^\//, '').replace(/@[\w]+$/, '')
    : '';
  const scenario = SCENARIOS[command];

  try {
    if (scenario) {
      // Ошибка отправки уйдёт из маршрута: Hono ответит 500, и Telegram пришлёт апдейт ещё раз
      await scenario.useCase.execute({ chatId: message.chat.id, ...scenario.parse(message, args) });
    } else {
      await unrecognizedMessageUseCase.execute({ chatId: message.chat.id });
    }
  } catch (err) {
    // Незнакомая ошибка: сценарий уже сообщил пользователю всё нужное или молчал бы
    console.error('Ошибка обработки:', err.message, err.cause?.message ?? '');
    return c.json({ ok: true });
  }
  return c.json({ ok: true });
});
