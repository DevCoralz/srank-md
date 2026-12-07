import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/igstalk';

export default {
  name: 'igstalk',
  aliases: ['instagramstalk', 'iginfo'],
  category: 'tools',
  description: 'Instagram profile info.',
  usage: '.igstalk <username>',
  async execute(ctx) {
    const user = (ctx.args[0] || '').trim();
    if (!user) return ctx.reply(`Usage: ${ctx.settings.prefix}igstalk <username>`);
    await ctx.reply(`📸 Fetching Instagram profile for *${user}*...`);
    try {
      const res = await fetch(`${API}?username=${encodeURIComponent(user)}`);
      const data = await res.json();
      const d = data?.data || data;
      const text = [
        `📸 *${d?.full_name || d?.name || user}*`,
        d?.username ? `@${d.username}` : null,
        d?.followers !== undefined ? `👥 Followers: ${d.followers}` : null,
        d?.following !== undefined ? `➡️ Following: ${d.following}` : null,
        d?.posts !== undefined ? `📷 Posts: ${d.posts}` : null,
        d?.bio ? `📝 ${d.bio}` : null,
      ].filter(Boolean).join('\n');
      if (await sendThumbnailCard(ctx, text, { title: '📸 Instagram', body: user })) return;
      await ctx.reply(text || '❌ No data.');
    } catch (e) {
      await ctx.reply(`❌ Instagram stalk failed: ${e?.message || 'unknown'}`);
    }
  },
};
