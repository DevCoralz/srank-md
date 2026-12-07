import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/Search/tiktok';

export default {
  name: 'ttstalk',
  aliases: ['tiktokstalk', 'tiktokinfo'],
  category: 'tools',
  description: 'TikTok profile info.',
  usage: '.ttstalk <username>',
  async execute(ctx) {
    const user = (ctx.args[0] || '').trim();
    if (!user) return ctx.reply(`Usage: ${ctx.settings.prefix}ttstalk <username>`);
    await ctx.reply(`📱 Fetching TikTok profile for *${user}*...`);
    try {
      const res = await fetch(`${API}?action=fetch&input=${encodeURIComponent(user)}&mode=profile`);
      const data = await res.json();
      const d = data?.data || data;
      const text = [
        `📱 *${d?.nickname || d?.name || user}*`,
        d?.username ? `@${d.username}` : null,
        d?.followers !== undefined ? `👥 Followers: ${d.followers}` : null,
        d?.following !== undefined ? `➡️ Following: ${d.following}` : null,
        d?.hearts !== undefined ? `❤️ Hearts: ${d.hearts}` : null,
        d?.videos !== undefined ? `🎥 Videos: ${d.videos}` : null,
        d?.bio ? `📝 ${d.bio}` : null,
      ].filter(Boolean).join('\n');
      if (await sendThumbnailCard(ctx, text, { title: '📱 TikTok', body: user })) return;
      await ctx.reply(text || '❌ No data.');
    } catch (e) {
      await ctx.reply(`❌ TikTok stalk failed: ${e?.message || 'unknown'}`);
    }
  },
};
