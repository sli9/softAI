// Формулировки ответов команды joke: простые данные на входе, строки на выходе.
// Временное исключение: объект импортируется сценарием из application/.

const FORMAT_HINT = 'Формат: /joke или /joke <категория>\nНапример: /joke programming';

export const jokePresenter = {
  // Шутка приходит как есть, на языке источника; двухчастная —
  // завязка, пустая строка, развязка
  joke({ type, joke, setup, delivery }) {
    return type === 'single' ? `😄 ${joke}` : `😄 ${setup}\n\n${delivery}`;
  },

  invalidRequest() {
    return `🤔 Не понял запрос.\n${FORMAT_HINT}`;
  },

  // Категория неизвестна или в ней нет безопасных шуток — сервис не различает
  unknownCategory({ category }) {
    return `❌ Не нашёл шуток в категории «${category}».\n${FORMAT_HINT}`;
  },

  serviceUnavailable() {
    return '⚠️ Сервис шуток сейчас недоступен, попробуй позже.';
  },
};
