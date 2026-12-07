import { sendThumbnailCard } from '../../services/waCard.js';
import { config } from '../../config/index.js';

const API = 'https://api.omegatech.app/api/tools/weather';

export default {
  name: 'weather',
  aliases: ['wthr', 'forecast'],
  category: 'tools',
  description: 'Current weather & forecast for a city.',
  usage: '.weather <city>',
  async execute(ctx) {
    const city = ctx.args.join(' ').trim();
    if (!city) return ctx.reply(`Usage: ${ctx.settings.prefix}weather <city>`);
    await ctx.reply(`🌤️ Fetching weather for *${city}*...`);
    try {
      const url = `${API}?query=${encodeURIComponent(city)}`;
      const res = await fetch(url);
      const data = await res.json();
      const t = data?.data || data;
      const text = [
        `🌤️ *${t?.location || city}*`,
        t?.temperature ? `🌡️ Temp: ${t.temperature}` : null,
        t?.condition ? `☁️ ${t.condition}` : null,
        t?.humidity ? `💧 Humidity: ${t.humidity}` : null,
        t?.wind ? `🌬️ Wind: ${t.wind}` : null,
        t?.forecast ? `\n📅 ${t.forecast}` : null,
      ].filter(Boolean).join('\n');
      if (await sendThumbnailCard(ctx, text, { title: '🌤️ Weather', body: city })) return;
      await ctx.reply(text || '❌ No weather data.');
    } catch (e) {
      await ctx.reply(`❌ Weather lookup failed: ${e?.message || 'unknown'}`);
    }
  },
};
