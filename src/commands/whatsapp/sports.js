import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/sports/livescores';

export default {
  name: 'sports',
  aliases: ['livescore', 'matches'],
  category: 'general',
  description: 'Live sports matches & scores.',
  usage: '.sports',
  async execute(ctx) {
    await ctx.reply('⚽ Fetching live matches...');
    try {
      const res = await fetch(API);
      const data = await res.json();
      const items = data?.data || data?.matches || (Array.isArray(data) ? data : []);
      const lines = (Array.isArray(items) ? items : []).slice(0, 15).map((m) => {
        const home = m?.home || m?.homeTeam || m?.team1 || '?';
        const away = m?.away || m?.awayTeam || m?.team2 || '?';
        const score = m?.score || m?.result || '';
        return `⚽ ${home} ${score} ${away}`;
      });
      const text = lines.length ? lines.join('\n') : '❌ No live matches.';
      if (await sendThumbnailCard(ctx, text, { title: '⚽ Live Sports', body: 'matches' })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Sports lookup failed: ${e?.message || 'unknown'}`);
    }
  },
};
