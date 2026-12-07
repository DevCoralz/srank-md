import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/Stalk/Instagram';

export default {
  name: 'igstalk',
  aliases: ['instagramstalk', 'iginfo'],
  category: 'tools',
  description: 'Instagram profile info.',
  usage: '.igstalk <username>',
  async execute(ctx) {
    const user = (ctx.args[0] || '').trim().replace(/^@/, '');
    if (!user) return ctx.reply(`Usage: ${ctx.settings.prefix}igstalk <username>`);
    await ctx.reply(`📸 Fetching Instagram profile for *${user}*...`);
    try {
      const res = await fetch(`${API}?action=info&username=${encodeURIComponent(user)}`);
      const data = await res.json();
      if (!data?.success) {
        return ctx.reply(`❌ ${data?.error || 'profile not found / service unavailable'}`);
      }
      const d = data?.data || {};
      const lines = [
        `📸 *${d.full_name || d.username || user}*${d.username ? ' (@' + d.username + ')' : ''}`,
        d.is_verified ? '✅ Verified' : null,
        d.biography ? `📝 ${d.biography}` : null,
        d.followers !== undefined ? `👥 Followers: ${Number(d.followers).toLocaleString()}` : null,
        d.following !== undefined ? `➡️ Following: ${Number(d.following).toLocaleString()}` : null,
        d.posts !== undefined ? `📷 Posts: ${Number(d.posts).toLocaleString()}` : null,
      ].filter(Boolean).join('\n');
      const pic = d.profile_pic_url || d.profile_pic_url_hd;
      if (pic) {
        try {
          await ctx.sock.sendMessage(ctx.chatId, { image: { url: pic }, caption: lines }, { quoted: ctx.message });
          return;
        } catch (e) {
          // fall through
        }
      }
      if (await sendThumbnailCard(ctx, lines, { title: '📸 Instagram', body: user })) return;
      await ctx.reply(lines || '❌ No data.');
    } catch (e) {
      await ctx.reply(`❌ Instagram stalk failed: ${e?.message || 'unknown'}`);
    }
  },
};
