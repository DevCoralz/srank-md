import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/iptrack';

export default {
  name: 'ip',
  aliases: ['iptrack', 'ipinfo'],
  category: 'tools',
  description: 'Geolocation & network info for an IP address.',
  usage: '.ip <ip address>',
  async execute(ctx) {
    const ip = (ctx.args[0] || '').trim();
    if (!ip) return ctx.reply(`Usage: ${ctx.settings.prefix}ip <ip>`);
    try {
      const res = await fetch(`${API}?ip=${encodeURIComponent(ip)}`);
      const data = await res.json();
      const d = data?.data || data;
      const text = [
        `🌐 *${d?.ip || ip}*`,
        d?.country ? `🏳️ Country: ${d.country}` : null,
        d?.region ? `📍 Region: ${d.region}` : null,
        d?.city ? `🏙️ City: ${d.city}` : null,
        d?.isp ? `🏢 ISP: ${d.isp}` : null,
        d?.org ? `🏛️ Org: ${d.org}` : null,
        d?.timezone ? `🕐 TZ: ${d.timezone}` : null,
        d?.lat && d?.lon ? `📌 ${d.lat}, ${d.lon}` : null,
      ].filter(Boolean).join('\n');
      if (await sendThumbnailCard(ctx, text, { title: '🌐 IP Info', body: ip })) return;
      await ctx.reply(text || '❌ No data.');
    } catch (e) {
      await ctx.reply(`❌ IP lookup failed: ${e?.message || 'unknown'}`);
    }
  },
};
