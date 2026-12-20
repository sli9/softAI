import { Hono } from 'hono';
import { WEBHOOK_SECRET } from '../../../token.mjs';
import { startGreetingUseCase } from '../application/start-greeting-use-case.mjs';
import { getWeatherUseCase } from '../application/get-weather-use-case.mjs';
import { convertCurrencyUseCase } from '../application/convert-currency-use-case.mjs';
import { unrecognizedMessageUseCase } from '../application/unrecognized-message-use-case.mjs';

// Команда (без «/», регистр не важен) → сценарий и разбор его аргументов
// из текста сообщения в простые данные для execute()
const SCENARIOS = {
  start: {
    useCase: startGreetingUseCase,
    parse: () => ({}),
  },
  weather: {
    useCase: getWeatherUseCase,
    // город — весь текст после команды, включая пробелы
    parse: (args) => ({ city: args.join(' ') }),
  },
  convert: {
    useCase: convertCurrencyUseCase,
    // сумма — число (дробная часть и через запятую), из/в — коды валют
    parse: (args) => ({
      amount: Number(String(args[0] ?? '').replace(',', '.')),
      from: args[1],
      to: args[2],
    }),
  },
};

export const telegramWebhookRouter = new Hono();

telegramWebhookRouter.post('/webhook', async (c) => {
  const secret = c.req.header('X-Telegram-Bot-Api-Secret-Token');
  if (secret !== WEBHOOK_SECRET) {
    console.warn('Отклонён запрос с неверным секретом вебхука');
    return c.json({ error: 'Forbidden' }, 403);
  }

  // Битый JSON фильтруем: Telegram такой апдейт не повторит
  const update = await c.req.json().catch(() => null);
  const message = update?.message;
  // Фильтр лишнего: обрабатываем только текстовые сообщения с адресом получателя
  if (typeof message?.text !== 'string' || !message.text.trim() || typeof message.chat?.id !== 'number') {
    return c.json({ ok: true });
  }

  const [command, ...args] = message.text.trim().split(/\s+/);
  const scenario = SCENARIOS[command.toLowerCase().replace(/^\//, '')];
  if (scenario) {
    // Ошибка отправки уйдёт из маршрута: Hono ответит 500, и Telegram пришлёт апдейт ещё раз
    await scenario.useCase.execute({ chatId: message.chat.id, ...scenario.parse(args) });
  } else {
    await unrecognizedMessageUseCase.execute({ chatId: message.chat.id });
  }
  return c.json({ ok: true });
});
