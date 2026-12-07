import { sendThumbnailCard } from '../../services/waCard.js';
import { firstUrl } from '../../services/media.js';

const API = 'https://api.omegatech.app/api/download/Pinterest';

export default {
  name: 'pinterest',
  aliases: ['pint', 'pindl'],
  category: 'downloads',
  description: 'Download Pinterest video.',
  usage: '.pinterest <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}pinterest <url>`);
    await ctx.reply('⏳ Fetching Pinterest media...');
    try {
      const res = await fetch(`${API}?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      const d = data?.data || data;
      const videoUrl = d?.video || d?.download || d?.url || d?.media;
      if (videoUrl) {
        await ctx.sock.sendMessage(ctx.chatId, { video: { url: videoUrl }, caption: '📌 Pinterest' }, { quoted: ctx.message });
        return;
      }
      const msg = '❌ Could not extract Pinterest media.';
      if (await sendThumbnailCard(ctx, msg, { title: '📌 Pinterest', body: 'download' })) return;
      await ctx.reply(msg);
    } catch (e) {
      await ctx.reply(`❌ Pinterest download failed: ${e?.message || 'unknown'}`);
    }
  },
};
