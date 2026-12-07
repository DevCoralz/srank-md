import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/tempmail';

export default {
  name: 'tempmail',
  aliases: ['tempemail', 'disposablemail'],
  category: 'tools',
  description: 'Generate a disposable email address.',
  usage: '.tempmail',
  async execute(ctx) {
    try {
      const res = await fetch(`${API}?action=generate`);
      const data = await res.json();
      const d = data?.data || data;
      const email = d?.email || d?.address || d?.mail;
      const text = email ? `📧 *Temp Email:*\n${email}\n\nCheck inbox: ${ctx.settings.prefix}tempmail inbox ${email}` : '❌ Could not generate email.';
      if (await sendThumbnailCard(ctx, text, { title: '📧 Temp Mail', body: 'disposable' })) return;
      await ctx.reply(text);
    } catch (e) {
      await ctx.reply(`❌ Temp mail failed: ${e?.message || 'unknown'}`);
    }
  },
};
