export default {
  name: 'restart',
  category: 'owner',
  description: 'Exit the process so pm2 / the panel restarts it.',
  usage: '.restart',
  ownerOnly: true,
  async execute(ctx) {
    await ctx.reply('♻️ Restarting. This only works when a supervisor (pm2, the panel) is running the bot.');
    setTimeout(() => process.exit(0), 600);
  },
};
