// Адаптер к Frankfurter v2 (бесплатный API курсов валют, ключ не нужен)

// Ошибка сервиса: текст — для лога, код SERVICE_UNAVAILABLE — для сценария
function unavailable(message, cause) {
  return Object.assign(new Error(message, { cause }), { code: 'SERVICE_UNAVAILABLE' });
}

export const frankfurterApiClient = {
  // Курс одной валютной пары; опционально date (YYYY-MM-DD) и providers (например "ECB").
  // Сумму эндпоинт не принимает: пересчёт делает сценарий convert-currency-use-case.mjs
  async getRate(base, quote, { date, providers } = {}) {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (providers) params.set('providers', providers);

    const url = `https://api.frankfurter.dev/v2/rate/${encodeURIComponent(base)}/${encodeURIComponent(quote)}?${params}`;

    let res;
    let data = null;
    try {
      res = await fetch(url);
      data = await res.json();
    } catch (err) {
      throw unavailable('Нет ответа Frankfurter или ответ не JSON', err);
    }

    const message = typeof data?.message === 'string' ? data.message : '';
    // Сервис сам называет отвергнутый код: "invalid currency: XXX" — это может быть и base, и quote
    if (message.startsWith('invalid currency')) {
      const rejected = message.startsWith('invalid currency:') ? message.slice('invalid currency:'.length).trim() : undefined;
      throw Object.assign(new Error(`Frankfurter: ${message}`), { code: 'UNSUPPORTED_CURRENCY', currency: rejected });
    }

    if (!res.ok) {
      throw unavailable(`Frankfurter: HTTP ${res.status} (${message || 'без описания'})`);
    }

    if (typeof data?.rate !== 'number') {
      throw unavailable('Frankfurter: неожиданный формат ответа');
    }

    return {
      date: data.date,
      base: data.base,
      quote: data.quote,
      rate: data.rate,
    };
  },
};
