// Формулировка ответа по умолчанию: список команд на входе, строка на выходе.
// Временное исключение: объект импортируется сценарием из application/.

export const unrecognizedMessagePresenter = {
  unrecognized({ commands }) {
    return ['Рад буду помочь, выбери команду:', ...commands].join('\n');
  },
};
