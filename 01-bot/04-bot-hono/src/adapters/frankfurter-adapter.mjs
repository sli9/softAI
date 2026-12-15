// Адаптер к Frankfurter v2 (бесплатный API курсов валют, ключ не нужен)

// Ошибка сервиса: текст — для лога, код SERVICE_UNAVAILABLE — для контроллера
function unavailable(message, cause) {
  return Object.assign(new Error(message, { cause }), { code: 'SERVICE_UNAVAILABLE' });
}

export const frankfurterApi = {
  // Курс одной валютной пары; опционально date (YYYY-MM-DD) и providers (например "ECB")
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
    if (message.startsWith('invalid currency')) {
      throw Object.assign(new Error(`Frankfurter: ${message}`), { code: 'UNSUPPORTED_CURRENCY', currency: base });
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

  // Перевод суммы из валюты в доллары США: берём курс и умножаем сами,
  // т.к. эндпоинт /v2/rate параметр amount не поддерживает
  async convertToUsd(amount, currency, { date, providers } = {}) {
    const r = await this.getRate(currency, 'USD', { date, providers });

    return {
      amount,
      currency: r.base,
      usd: +(amount * r.rate).toFixed(4),
      rate: r.rate,
      date: r.date,
    };
  },
};
