import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/random/quotes';

export default {
  name: 'quote',
  aliases: ['quotes', 'randomquote'],
  category: 'general',
  description: 'Random inspirational quote.',
  usage: '.quote',
  async execute(ctx) {
    try {
      const res = await fetch(API);
      const data = await res.json();
      const d = data?.data || data;
      const text = d?.quote ? `💭 "${d.quote}"\n— ${d.author || 'Unknown'}` : (data?.quote ? `💭 "${data.quote}"\n— ${data.author || 'Unknown'}` : '❌ No quote.');
      if (await sendThumbnailCard(ctx, text, { title: '💭 Quote', body: 'random' })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Quote failed: ${e?.message || 'unknown'}`);
    }
  },
};
