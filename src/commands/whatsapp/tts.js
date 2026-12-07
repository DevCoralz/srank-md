import { sendThumbnailCard } from '../../services/waCard.js';

const API = 'https://api.omegatech.app/api/tools/edge-tts';

export default {
  name: 'tts',
  aliases: ['speak', 'texttospeech'],
  category: 'media',
  description: 'Convert text to speech audio.',
  usage: '.tts <text>',
  async execute(ctx) {
    const text = ctx.args.join(' ').trim();
    if (!text) return ctx.reply(`Usage: ${ctx.settings.prefix}tts <text>`);
    await ctx.reply('🔊 Generating speech...');
    try {
      const res = await fetch(`${API}?text=${encodeURIComponent(text.slice(0, 500))}`);
      const data = await res.json();
      const d = data?.data || data;
      const url = d?.url || d?.audio || d?.link || (typeof d === 'string' ? d : null);
      if (url) {
        await ctx.sock.sendMessage(ctx.chatId, { audio: { url }, mimetype: 'audio/mpeg', ptt: true }, { quoted: ctx.message });
        return;
      }
      const msg = `❌ TTS failed: no audio URL.`;
      if (await sendThumbnailCard(ctx, msg, { title: '🔊 TTS', body: 'speech' })) return;
      await ctx.reply(msg);
    } catch (e) {
      await ctx.reply(`❌ TTS failed: ${e?.message || 'unknown'}`);
    }
  },
};
