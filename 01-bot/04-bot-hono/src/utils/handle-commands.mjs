import { commandService } from '../application/commands.mjs';

// Разбор текста сообщения и вызов нужной команды из application-слоя
export const handleCommands = {
  run(text) {
    const [command, ...args] = text.trim().split(/\s+/);

    switch (command.toLowerCase()) {
      case '/start':
      case 'start':
        return commandService.start();

      case '/weather':
      case 'weather': {
        if (args.length === 0) {
          return 'Укажите город: weather <город>, например: weather Москва';
        }
        return commandService.weather(args.join(' '));
      }

      case '/convert':
      case 'convert': {
        const amount = Number(args[0]);
        const currency = args[1];
        if (!Number.isFinite(amount) || !currency) {
          return 'Формат: convert <сумма> <валюта>, например: convert 100 EUR';
        }
        return commandService.convert(amount, currency.toUpperCase());
      }

      default:
        return 'Неизвестная команда. Напишите start, чтобы увидеть список команд.';
    }
  },
};
