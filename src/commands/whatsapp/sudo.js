import { resolveTarget, lidToPhone } from '../../services/groups.js';
import { store } from '../../core/store.js';

function toNumber(input, sock) {
  if (!input) return null;
  const raw = String(input).trim();
  if (raw.includes('@')) return lidToPhone(raw, sock);
  return raw.replace(/[^0-9]/g, '') || null;
}

export default {
  name: 'sudo',
  aliases: ['addsudo', 'rmsudo', 'delsudo'],
  category: 'owner',
  description: 'Grant sudo access (bypasses private mode and unlocks owner commands).',
  usage: '.sudo 234xxx | .sudo remove 234xxx | .sudo list',
  ownerOnly: true,
  async execute(ctx) {
    const sock = ctx.sock;
    const settings = store.settingsFor(ctx.sessionId);
    const sudo = Array.isArray(settings.sudo) ? [...settings.sudo] : [];

    const args = ctx.args || [];
    const sub = (args[0] || '').toLowerCase();

    if (sub === 'list') {
      if (!sudo.length) {
        await ctx.reply('sudo list is empty.');
        return;
      }
      await ctx.reply(`sudo users:\n${sudo.map((n) => `@${n}`).join('\n')}`);
      return;
    }

    let remove = false;
    let targetArg = args[0];
    if (sub === 'remove' || sub === 'del' || sub === 'delete' || sub === 'rm') {
      remove = true;
      targetArg = args[1];
    }

    let target = resolveTarget(ctx);
    let number = null;
    if (target) number = lidToPhone(target, sock);
    else if (targetArg) number = toNumber(targetArg, sock);

    if (!number) throw new Error('Usage: .sudo 234xxx (or reply/tag a user).');

    if (remove) {
      const next = sudo.filter((n) => n !== number);
      store.updateSession(ctx.sessionId, { sudo: next });
      await ctx.reply(`removed ${number} from sudo.`);
      return;
    }

    if (sudo.includes(number)) {
      await ctx.reply(`${number} is already sudo.`);
      return;
    }
    sudo.push(number);
    store.updateSession(ctx.sessionId, { sudo });
    await ctx.reply(`added ${number} to sudo.`);
  },
};
