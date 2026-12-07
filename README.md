# SRank MD

A personal multi-session **WhatsApp bot** controlled from a **Telegram bot**. Link any number with an 8-digit pairing code, then use a small command set in chat or on the bot account itself.

Lean, from-scratch project. No database server, no web dashboard. The UI follows the Azula-mini card style: small-caps text, `┌───⭓ title ⭓───` / `└───⭓` frames, one brand image everywhere, and inline category buttons on Telegram.

## How it works

```
Telegram bot  ──/connect 23480…──►  Baileys session  ──►  WhatsApp
     │                                   │
     └── stores creds in data/sessions/  └── commands run inside WhatsApp
```

- Each WhatsApp number is an isolated session with its own credentials, prefix and mode.
- Sessions are restored automatically on boot (until you `/disconnect` them).
- The Telegram bot is the control plane: pair, inspect and unlink sessions.
- Commands are plain modules — add a file, restart, done.

## Requirements

- Node.js 18+ (20 or 22 recommended)
- A Telegram bot token from [@BotFather](https://t.me/BotFather)
- A phone with WhatsApp (for the account you link)
- ~1 GB disk: `sharp` and the bundled `ffmpeg` binary ship with `npm install`; `yt-dlp` is downloaded to `bin/` on first download command.

## Quick start

```bash
git clone https://github.com/DevCoralz/srank-md.git
cd srank-md
npm install
cp .env.example .env      # fill TELEGRAM_BOT_TOKEN
npm start
```

1. Open your bot in Telegram and claim it: set `TELEGRAM_OWNER_IDS` to your numeric id, **or** set a secret `TELEGRAM_CLAIM_CODE` and send `/start <code>` once. Without one of those, nobody can control the bot.
2. Send `/connect 2348012345678` — country code, digits only.
3. Open WhatsApp on that phone → **Linked devices** → **Link with phone number** → enter the code.
4. Check `/sessions` until it shows 🟢 linked, then send `.menu` to the bot account.

## Ownership and security

Nobody can take over the control bot:

- `TELEGRAM_OWNER_IDS` pins the allowed ids. Highest priority.
- With no owner id set, a secret `TELEGRAM_CLAIM_CODE` is required once: send `/start <code>`. The claim is stored in `data/store.json`.
- With neither configured, every control command is refused.
- Strangers get a single “This is a private bot.” message per 15 s, and their button presses are ignored.
- Use a long, random claim code, and keep it in `.env` only.

## Commands

### WhatsApp (prefix `.` by default)

| Command | What it does |
|---|---|
| `.menu` | Branded menu with category index |
| `.downloads` `.media` `.admin` `.tools` `.general` `.categories` | One category's commands |
| `.help <cmd>` | Usage and details for one command |
| `.alive` | Sign-of-life card |
| `.ping` | Round-trip check |
| `.id` | Chat / sender / session identifiers |
| `.uptime` | Process and session uptime |
| `.owner` | Owner contact card with the brand photo + owner commands + vCard |
| `.ai <question>` | Ask the configured AI model (optional) |
| `.prefix <char>` | Change this session's prefix (owner) |
| `.mode self\|public` | Restrict or open up commands (owner) |
| `.stats` | Sessions, counters, memory (owner) |
| `.restart` | Exit so pm2 / the panel restarts it (owner) |

**Media**

| Command | What it does |
|---|---|
| `.sticker` | Reply to an image or ≤6 s video → sticker |
| `.toimg` | Reply to a sticker → PNG |
| `.tomp3` | Reply to a voice note / audio / video → mp3 |

**Downloads** (`yt-dlp` + bundled ffmpeg)

| Command | What it does |
|---|---|
| `.ytmp3 <url>` | YouTube (or any yt-dlp site) audio → mp3 |
| `.ytmp4 <url>` | Video up to 720p → mp4 |
| `.tiktok <url>` | TikTok video |
| `.ig <url>` | Public Instagram reel / video |

**Group admin** (group only, admin required, bot must be admin)

| Command | What it does |
|---|---|
| `.kick @user` | Remove a member |
| `.promote @user` / `.demote @user` | Grant / revoke admin |
| `.mute` / `.unmute` | Close / reopen the group |
| `.antilink on\|off` | Delete links from non-admins |

`self` mode (default) answers only the linked account and owner numbers. `public` lets anyone in a chat use non-owner commands.

### Telegram

| Command | What it does |
|---|---|
| `/start` | Welcome card with quick buttons |
| `/menu` | Photo menu with category buttons |
| `/categories` `/general` `/session` `/tools` | One category's commands |
| `/owner` | Owner contact card with message buttons |
| `/help <cmd>` | Usage details |
| `/connect <number>` | Pair a WhatsApp number, returns a code |
| `/sessions` | List sessions and their state |
| `/disconnect <number>` | Unlink and delete local credentials |
| `/ping`, `/stats` | Health and counters |

## Menu and UI

- `assets/brand.jpg` is the single brand image: `/start`, `/menu`, `.menu`, `.owner` and `/owner` all send it, on both platforms. Swap the file (or point `MENU_IMAGE` elsewhere) to change it. SVG still works — `sharp` renders vectors to PNG at runtime.
- Text uses Unicode small caps (`tinyCaps`) and the Azula card frame (`┌───⭓ title ⭓───`, bold `│` gutter, `└───⭓`). Handles such as `@devcoralz` are left verbatim so they stay tappable; the `POWERED_BY` credit is printed as typed.
- Telegram sends the card as a photo caption with inline category buttons; WhatsApp sends the same card as an ad-reply thumbnail.
- `.menu` only prints the home card: header, the category index (label + count) and the footer. Each category is opened by its own command (`.downloads`, `.media`, `.admin`, `.tools`, `.general`); `.categories` lists them all and `.owner` doubles as the owner-category view.
- WhatsApp category cards also carry two tappable reply buttons (🏠 Menu, 📂 Categories), built with the same `buttonsMessage` payload as Azula's `.topup` Confirm/Cancel message. Tapping a button sends its id, so the ids are plain commands.

## Configuration

All settings are environment variables; see `.env.example`:

| Variable | Default | Purpose |
|---|---|---|
| `TELEGRAM_BOT_TOKEN` | — | control bot token (required) |
| `TELEGRAM_OWNER_IDS` | — | comma-separated numeric ids allowed to control |
| `TELEGRAM_CLAIM_CODE` | — | secret used once with `/start <code>` when no owner id is set |
| `WHATSAPP_OWNER_NUMBERS` | linked account | extra numbers treated as owner |
| `COMMAND_PREFIX` | `.` | default prefix for new sessions |
| `DEFAULT_MODE` | `self` | `self` or `public` |
| `MAX_SESSIONS` | `5` | max simultaneously linked numbers |
| `MENU_IMAGE` | `./assets/brand.jpg` | photo used by menu, start and owner (SVG is rendered at runtime) |
| `OWNER_NAME` | `S. Dev` | name printed on owner cards |
| `OWNER_TELEGRAM` | `@devcoralz` | Telegram handle shown and linked on owner cards |
| `POWERED_BY` | `S. Rank Devs` | credit line under every menu, start and owner card |
| `DATA_DIR` | `./data` | store + session credentials |
| `OPENAI_API_KEY` | — | enables `.ai`; any OpenAI-compatible endpoint |
| `OPENAI_BASE_URL` | `https://api.openai.com/v1` | provider base URL |
| `OPENAI_MODEL` | `gpt-4o-mini` | model name |

## Deploying

### VPS with pm2

```bash
npm install -g pm2
npm install
npm run pm2:start
pm2 save && pm2 startup
```

Logs: `npm run pm2:logs`. Update: `git pull && npm install && pm2 restart srank-md`.

### Pterodactyl / panel

- Egg: generic **Node.js**.
- Startup command: `node index.js`
- Keep the `SERVER_PORT` allocation unused — this bot has no HTTP listener and needs no port.
- Make sure the panel's file volume holds `data/` (sessions) and `bin/` (yt-dlp) so they survive restarts.

Both WhatsApp and Telegram need outbound internet; the host must not block TCP 443.

## Project layout

```
index.js                 boot, signals, graceful shutdown
assets/brand.jpg         the one brand image used by every card
src/config/              env parsing and defaults
src/core/
  whatsapp.js            Baileys socket, pairing code, reconnect
  sessionManager.js      restore / create / remove sessions
  telegram.js            Telegram polling bot
  store.js               atomic JSON persistence (settings, groups, counters)
  plugins.js             src/plugins loader + hooks
src/handlers/
  whatsappHandler.js     message → context → antilink → dispatcher
  telegramHandler.js     ownership gate, slash commands, button callbacks
  dispatcher.js          registry, owner/group gate, rate limit, execution
src/commands/whatsapp/   26 commands, one file each
src/commands/telegram/   10 commands, one file each
src/services/            menu UI, menu image, media, convert, ytdlp, groups, antilink, AI
src/utils/               tinycaps/box UI, formatting, phone validation
scripts/                 check (syntax) + smoke (offline test)
```

## Adding a command

```js
// src/commands/whatsapp/hello.js
export default {
  name: 'hello',
  aliases: ['hi'],
  category: 'general',
  description: 'Say hello.',
  usage: '.hello',
  ownerOnly: false,
  groupOnly: false,
  async execute(ctx) {
    await ctx.reply(`Hello ${ctx.senderName}!`);
  },
};
```

Same shape in `src/commands/telegram/`. Categories come from `src/services/menu.js` (`CATEGORIES`); unknown categories fall back to General. A category's command name is its category key, so a new category is reachable as `.<category>` as soon as its commands exist.

Plugins live in `src/plugins/*.js` and receive every WhatsApp text message before command dispatch; see `src/plugins/example.js`.

## Testing

```bash
npm run check   # node --check on every file
npm run smoke   # boots store, loads commands/plugins, runs ping/menu/connect and the owner gate offline
```

The smoke test needs no credentials and touches no network. WhatsApp linking, media conversion and Telegram delivery can only be verified on a running instance.

## Notes and limits

- Pairing codes are printed in the Telegram chat; the linked device gets no notification from this bot.
- A logged-out device removes its own session automatically. `/disconnect` deletes credentials on purpose.
- Downloads are capped at 64 MB and yt-dlp can break when a site changes; keep it updated (`rm bin/yt-dlp` to re-download).
- `.sticker` on video needs the bundled ffmpeg; group admin commands need the bot to be a group admin.
- WhatsApp automation can get a number banned. Use an account you can afford to lose.
