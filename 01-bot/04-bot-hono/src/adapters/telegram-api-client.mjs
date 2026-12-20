import { config } from '../config.mjs';

const API_URL = `https://api.telegram.org/bot${config.telegramToken}`;

export const telegramApiClient = {
  async sendMessage(chatId, text) {
    const res = await fetch(`${API_URL}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text }),
    });
    const data = await res.json();

    if (!data.ok) {
      throw new Error(`Telegram API error: ${data.description}`);
    }
    return data.result;
  },

  async setWebhook(url) {
    const res = await fetch(`${API_URL}/setWebhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, secret_token: config.webhookSecret }),
    });
    const data = await res.json();

    if (!data.ok) {
      throw new Error(`Telegram API error: ${data.description}`);
    }
    return data.result;
  },
};
