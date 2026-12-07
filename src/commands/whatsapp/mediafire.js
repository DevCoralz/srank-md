import { sendThumbnailCard } from '../../services/waCard.js';
import { firstUrl } from '../../services/media.js';

const API = 'https://api.omegatech.app/api/download/Mediafire';

export default {
  name: 'mediafire',
  aliases: ['mf', 'mfdir'],
  category: 'downloads',
  description: 'Resolve MediaFire direct download link.',
  usage: '.mediafire <url>',
  async execute(ctx) {
    const url = firstUrl(ctx.args.join(' '));
    if (!url) return ctx.reply(`Usage: ${ctx.settings.prefix}mediafire <url>`);
    await ctx.reply('⏳ Resolving MediaFire link...');
    try {
      const res = await fetch(`${API}?url=${encodeURIComponent(url)}`);
      const data = await res.json();
      const d = data?.data || data;
      const dl = d?.download || d?.url || d?.direct;
      const text = dl ? `📥 *Direct link:*\n${dl}` : '❌ Could not resolve MediaFire link.';
      if (await sendThumbnailCard(ctx, text, { title: '📥 MediaFire', body: 'resolve' })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ MediaFire resolve failed: ${e?.message || 'unknown'}`);
    }
  },
};
