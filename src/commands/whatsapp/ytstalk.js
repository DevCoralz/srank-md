import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/Stalk/Youtube';

export default {
  name: 'ytstalk',
  aliases: ['youtubestalk', 'ytinfo'],
  category: 'tools',
  description: 'YouTube channel info with thumbnail.',
  usage: '.ytstalk <channel>',
  async execute(ctx) {
    const ch = ctx.args.join(' ').trim();
    if (!ch) return ctx.reply(`Usage: ${ctx.settings.prefix}ytstalk <channel>`);
    await ctx.reply(`📺 Fetching YouTube channel for *${ch}*...`);
    try {
      const res = await fetch(`${API}?action=stalk&channel=${encodeURIComponent(ch)}`);
      const data = await res.json();
      if (!data?.success) {
        return ctx.reply(`❌ ${data?.error || 'channel not found'}`);
      }
      const d = data?.data || {};
      const lines = [
        `📺 *${d.name || ch}*`,
        d.verified ? '✅ Verified' : null,
        d.subscribers ? `👥 Subscribers: ${d.subscribers}` : null,
        d.video_count && d.video_count !== '-1' ? `🎥 Videos: ${d.video_count}` : null,
        d.url ? `🔗 ${d.url}` : null,
        d.about ? `📝 ${String(d.about).slice(0, 200)}` : null,
      ].filter(Boolean).join('\n');

      const thumb = d.thumbnail;
      if (thumb) {
        try {
          await ctx.sock.sendMessage(ctx.chatId, { image: { url: thumb }, caption: lines }, { quoted: ctx.message });
          return;
        } catch (e) {
          // fall through
        }
      }
      if (await sendThumbnailCard(ctx, lines, { title: '📺 YouTube', body: ch })) return;
      await ctx.reply(lines || '❌ No data.');
    } catch (e) {
      await ctx.reply(`❌ YouTube stalk failed: ${e?.message || 'unknown'}`);
    }
  },
};
