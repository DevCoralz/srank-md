/**
 * Example plugin.
 *
 * Drop a .js file in src/plugins that default-exports an object with
 * `name` and an async `onMessage(ctx)`. It runs for every text message the
 * WhatsApp handler receives, before command dispatch, so it can react to
 * non-command chatter too.
 *
 * ctx gives you: platform, sessionId, chatId, userId, senderName, isGroup,
 * isOwner, text, args, settings, sock, message, reply(), send().
 */

export default {
  name: 'example',

  async onMessage(ctx) {
    if (ctx.platform !== 'whatsapp') return;
    if (!ctx.text.toLowerCase().includes('srank')) return;
    // Keep it quiet in groups; reply only in the linked account's own chat.
    if (!ctx.isSelf) return;
    await ctx.reply(`SRank MD v1.0.0 — ${ctx.isOwner ? 'owner' : 'guest'} mode active.`);
  },
};
