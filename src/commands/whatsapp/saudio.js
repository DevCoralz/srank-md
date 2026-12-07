import { downloadQuoted, downloadCurrent } from '../../services/media.js';
import {
  imageToWebp,
  videoToWebp,
  buildVoiceNote,
  sendAudioSticker,
} from '../../services/audioSticker.js';

export default {
  name: 'saudio',
  category: 'media',
  description: 'Sticker with sound.',
  usage: '.saudio (reply to a sticker with an audio/video)',
  async execute(ctx) {
    const quoted = await downloadQuoted(ctx.message);
    const current = await downloadCurrent(ctx.message);

    if (current && current.kind === 'video' && !quoted) {
      await ctx.reply('⏳ Building audio sticker…');
      try {
        const sticker = await videoToWebp(current.buffer);
        const audio = await buildVoiceNote(ctx.sock, current.buffer, 'mp4', 5);
        await sendAudioSticker(ctx.sock, ctx.chatId, sticker, true, audio);
      } catch (error) {
        await ctx.reply(`⚠️ ${error?.message || error}`);
      }
      return;
    }

    if (quoted && (quoted.kind === 'sticker' || quoted.kind === 'image') && current && (current.kind === 'audio' || current.kind === 'video')) {
      await ctx.reply('⏳ Building audio sticker…');
      try {
        const sticker =
          quoted.kind === 'sticker'
            ? quoted.buffer
            : await imageToWebp(quoted.buffer);
        const animated = Boolean(quoted.node?.isAnimated);
        const audio = await buildVoiceNote(
          ctx.sock,
          current.buffer,
          current.kind === 'video' ? 'mp4' : 'ogg',
          5,
        );
        await sendAudioSticker(ctx.sock, ctx.chatId, sticker, animated, audio);
      } catch (error) {
        await ctx.reply(`⚠️ ${error?.message || error}`);
      }
      return;
    }

    if (current && current.kind === 'audio' && !quoted) {
      await ctx.reply('Reply to a sticker (or image) with an audio/video and .saudio.');
      return;
    }

    await ctx.reply(
      'Usage: reply to a sticker with an audio/video file captioned .saudio, or send a video captioned .saudio.',
    );
  },
};
