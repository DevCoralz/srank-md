import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/Stalk/Tk2';

function fmt(n) {
  if (n === undefined || n === null) return '-';
  return Number(n).toLocaleString();
}

function joinedDate(ts) {
  if (!ts) return null;
  try {
    return new Date(Number(ts) * 1000).toISOString().slice(0, 10);
  } catch {
    return null;
  }
}

export default {
  name: 'ttstalk',
  aliases: ['tiktokstalk', 'tiktokinfo'],
  category: 'tools',
  description: 'TikTok profile info with picture.',
  usage: '.ttstalk <username>',
  async execute(ctx) {
    const raw = (ctx.args[0] || '').trim();
    if (!raw) return ctx.reply(`Usage: ${ctx.settings.prefix}ttstalk <username>`);
    const username = raw.replace(/^@/, '');
    await ctx.reply(`📱 Fetching TikTok profile for *${username}*...`);
    try {
      const res = await fetch(`${API}?action=info&username=${encodeURIComponent(username)}`);
      const data = await res.json();
      if (!data?.success) {
        return ctx.reply(`❌ ${data?.error || 'profile not found'}`);
      }
      const u = data?.data?.user || {};
      const s = data?.data?.stats || {};
      const pfp = u.avatarLarger || u.avatarMedium || u.avatarThumb;
      const name = u.nickname || u.uniqueId || username;
      const bio = u.signature || '';
      const verified = u.verified ? '✅ Verified' : '';
      const joined = joinedDate(u.createTime);
      const lines = [
        `📱 *${name}*${u.uniqueId ? ' (@' + u.uniqueId + ')' : ''}`,
        verified || null,
        bio ? `📝 ${bio}` : null,
        joined ? `📅 Joined: ${joined}` : null,
        `🎥 Videos: ${fmt(s.videoCount)}`,
        `❤️ Likes: ${fmt(s.heartCount)}`,
        `👥 Followers: ${fmt(s.followerCount)}`,
        `➡️ Following: ${fmt(s.followingCount)}`,
      ].filter(Boolean).join('\n');

      if (pfp) {
        try {
          await ctx.sock.sendMessage(ctx.chatId, { image: { url: pfp }, caption: lines }, { quoted: ctx.message });
          return;
        } catch (e) {
          // fall through to text
        }
      }
      if (await sendThumbnailCard(ctx, lines, { title: '📱 TikTok', body: username })) return;
      await ctx.reply(lines);
    } catch (e) {
      await ctx.reply(`❌ TikTok stalk failed: ${e?.message || 'unknown'}`);
    }
  },
};
