// Формулировка приветствия: список команд на входе, строка на выходе.
// Временное исключение: объект импортируется сценарием из application/.
// Здесь нет I/O и бизнес-решений — тогда превратить presenter в порт можно механически.

export const startGreetingPresenter = {
  greeting({ commands }) {
    return [
      'Привет! Я бот-помощник 🤖',
      '',
      'Доступные команды:',
      ...commands.map(({ signature, description }) => `• ${signature} — ${description}`),
    ].join('\n');
  },
};
