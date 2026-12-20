// Формулировка ответа на нераспознанное сообщение.
// Временное исключение: объект импортируется сценарием из application/.
// Здесь нет I/O и бизнес-решений — тогда превратить presenter в порт можно механически.

export const unrecognizedMessagePresenter = {
  unrecognized({ hintCommand }) {
    return `Неизвестная команда. Напишите ${hintCommand}, чтобы увидеть список команд.`;
  },
};
