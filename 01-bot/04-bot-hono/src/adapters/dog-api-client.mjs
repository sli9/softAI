// Адаптер к Dog CEO API (бесплатный сервис фото собак, ключ не нужен)

export const dogApiClient = {
  // Случайное фото собаки; возвращает { url } — адрес картинки для sendPhoto
  async getRandomPhoto() {
    const url = 'https://dog.ceo/api/breeds/image/random';

    let res;
    let data = null;
    try {
      res = await fetch(url);
      data = await res.json();
    } catch (err) {
      throw unavailable('Нет ответа Dog CEO или ответ не JSON', err);
    }

    if (data?.status !== 'success' || typeof data.message !== 'string') {
      throw unavailable('Dog CEO: неожиданный формат ответа');
    }

    return { url: data.message };
  },
};

// Ошибка сервиса: текст — для лога, код SERVICE_UNAVAILABLE — для сценария
function unavailable(message, cause) {
  return Object.assign(new Error(message, { cause }), { code: 'SERVICE_UNAVAILABLE' });
}
