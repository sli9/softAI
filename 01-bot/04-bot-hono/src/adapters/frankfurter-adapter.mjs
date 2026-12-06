// Адаптер к Frankfurter v2 (бесплатный API курсов валют, ключ не нужен)

const UNAVAILABLE_TEXT = 'Сервис курсов валют временно недоступен. Попробуйте позже.';

export const frankfurterApi = {
  // Курс одной валютной пары; опционально date (YYYY-MM-DD) и providers (например "ECB")
  async getRate(base, quote, { date, providers } = {}) {
    const params = new URLSearchParams();
    if (date) params.set('date', date);
    if (providers) params.set('providers', providers);

    const url = `https://api.frankfurter.dev/v2/rate/${encodeURIComponent(base)}/${encodeURIComponent(quote)}?${params}`;

    // Нет сети или тело не JSON: наружу уходит понятное сообщение, исходная ошибка — в cause
    let res;
    let data = null;
    try {
      res = await fetch(url);
      data = await res.json();
    } catch (err) {
      throw new Error(UNAVAILABLE_TEXT, { cause: err });
    }

    if (!res.ok) {
      const message = typeof data?.message === 'string' ? data.message : '';
      throw new Error(
        message.startsWith('invalid currency')
          ? `Валюта «${base}» не поддерживается. Пример: convert 100 EUR`
          : `${UNAVAILABLE_TEXT} (${message || res.status})`,
      );
    }

    if (typeof data?.rate !== 'number') {
      throw new Error(UNAVAILABLE_TEXT);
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
