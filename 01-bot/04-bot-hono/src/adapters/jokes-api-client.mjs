// Адаптер к JokeAPI v2 (бесплатный сервис шуток, ключ не нужен)

export const jokesApiClient = {
  // Случайная шутка; category — тема или undefined для любой.
  // safe-mode: только шутки, приемлемые для широкой аудитории.
  // Возвращает простые данные: { type: 'single', joke } или { type: 'twopart', setup, delivery }.
  async getJoke(category) {
    const target = category ?? 'Any';
    const url = `https://v2.jokeapi.dev/joke/${encodeURIComponent(target)}?safe-mode`;

    let res;
    let data = null;
    try {
      res = await fetch(url);
      data = await res.json();
    } catch (err) {
      throw unavailable('Нет ответа JokeAPI или ответ не JSON', err);
    }

    // Сервис отвечает error: true и на неизвестную категорию, и на категорию
    // без безопасных шуток — для бота это одна ситуация «шуток не нашлось»
    if (data?.error === true) {
      throw Object.assign(new Error(`JokeAPI: ${data.message ?? 'ошибка сервиса'}`), {
        code: 'JOKES_NOT_FOUND',
        category,
      });
    }

    if ((data?.type !== 'single' || typeof data.joke !== 'string')
      && (data?.type !== 'twopart' || typeof data.setup !== 'string' || typeof data.delivery !== 'string')) {
      throw unavailable('JokeAPI: неожиданный формат ответа');
    }

    return {
      type: data.type,
      joke: data.joke,
      setup: data.setup,
      delivery: data.delivery,
    };
  },
};

// Ошибка сервиса: текст — для лога, код SERVICE_UNAVAILABLE — для сценария
function unavailable(message, cause) {
  return Object.assign(new Error(message, { cause }), { code: 'SERVICE_UNAVAILABLE' });
}
