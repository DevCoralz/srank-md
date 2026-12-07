import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/ytstalk';

export default {
  name: 'ytstalk',
  aliases: ['youtubestalk', 'ytinfo'],
  category: 'tools',
  description: 'YouTube channel info.',
  usage: '.ytstalk <channel>',
  async execute(ctx) {
    const ch = ctx.args.join(' ').trim();
    if (!ch) return ctx.reply(`Usage: ${ctx.settings.prefix}ytstalk <channel>`);
    await ctx.reply(`📺 Fetching YouTube channel for *${ch}*...`);
    try {
      const res = await fetch(`${API}?query=${encodeURIComponent(ch)}`);
      const data = await res.json();
      const d = data?.data || data;
      const text = [
        `📺 *${d?.name || d?.title || ch}*`,
        d?.subscribers !== undefined ? `👥 Subscribers: ${d.subscribers}` : null,
        d?.videos !== undefined ? `🎥 Videos: ${d.videos}` : null,
        d?.description ? `📝 ${String(d.description).slice(0, 200)}` : null,
      ].filter(Boolean).join('\n');
      if (await sendThumbnailCard(ctx, text, { title: '📺 YouTube', body: ch })) return;
      await ctx.reply(text || '❌ No data.');
    } catch (e) {
      await ctx.reply(`❌ YouTube stalk failed: ${e?.message || 'unknown'}`);
    }
  },
};
