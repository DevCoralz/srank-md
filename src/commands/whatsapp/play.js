import { prepareWAMessageMedia } from 'baileys-theme';
import { config } from '../../config/index.js';

const SEARCH_API = 'https://api.omegatech.app/api/Search/Applemusic';
const STORE = new Map();
const STORE_TTL = 5 * 60 * 1000;
const ACTIVE_DOWNLOADS = new Set();

function tinyReply(ctx, text) {
  return ctx.reply(String(text));
}

async function fetchJson(url, timeout = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

async function fetchBuffer(url, timeout = 60000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeout);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return Buffer.from(await res.arrayBuffer());
  } finally {
    clearTimeout(timer);
  }
}

export default {
  name: 'play',
  aliases: ['apple', 'applemusic'],
  category: 'downloads',
  description: 'Search and download music from Apple Music.',
  usage: '.play <song title or artist>',
  async execute(ctx) {
    const query = ctx.args.join(' ').trim();
    if (!query) {
      return ctx.reply(`🎵 *Apple Music Player*\n\nPlease provide a song name or artist.\n\nExample: ${ctx.settings.prefix}play Alone`);
    }

    const parts = query.split(' ');
    const lastPart = parts[parts.length - 1];
    const isNumber = /^\d+$/.test(lastPart);

    if (isNumber) {
      const q = parts.slice(0, -1).join(' ').trim();
      const num = parseInt(lastPart, 10);
      return handleDownload(ctx, q || (STORE.get(ctx.userId)?.query || ''), num);
    }

    await ctx.reply(`🔍 Searching Apple Music for: *${query}*...`);

    try {
      const searchUrl = `${SEARCH_API}?action=search&query=${encodeURIComponent(query)}`;
      const searchData = await fetchJson(searchUrl, 30000);

      if (!searchData?.success || !searchData?.data?.results || !searchData.data.results.length) {
        return ctx.reply(`❌ No results found for *${query}* on Apple Music.`);
      }

      const results = searchData.data.results;
      const total = searchData.data.total || results.length;

      STORE.set(ctx.userId, { results, query, timestamp: Date.now() });

      // Text listing fallback.
      const lines = results.slice(0, 5).map((s, i) => `${i + 1}. *${s.title}* - ${s.artist} ${s.explicit ? '🔞' : '✅'}`);
      const caption = `📌 *Select a song to download:*\n\n${lines.join('\n')}\n\n${results.length > 5 ? `📌 Showing first 5 of ${total} results\n` : ''}Reply: ${ctx.settings.prefix}play ${query} <number>`;

      // Prepare cover image.
      let imageMessage = null;
      try {
        if (results[0]?.cover) {
          const buf = await fetchBuffer(results[0].cover, 20000);
          const media = await prepareWAMessageMedia({ image: buf }, { upload: ctx.sock.waUploadToServer });
          imageMessage = media.imageMessage;
        }
      } catch (e) {
        // ignore image errors
      }

      // Interactive native flow (tap to download).
      const buttons = results.slice(0, 5).map((song, index) => ({
        name: 'single_select',
        buttonParamsJson: JSON.stringify({
          title: `${song.title} - ${song.artist}`,
          sections: [{
            title: 'Select to Download',
            highlight_label: `${song.explicit ? '🔞 Explicit' : '✅ Clean'}`,
            rows: [{
              id: `${ctx.settings.prefix}play ${query} ${index + 1}`,
              title: `${song.title}`,
              description: `By: ${song.artist} ${song.explicit ? '🔞' : ''}`,
            }],
          }],
        }),
      }));

      buttons.push({
        name: 'cta_url',
        buttonParamsJson: JSON.stringify({
          display_text: '❌ Cancel',
          url: 'https://wa.me/23288461957',
          webview_interaction: true,
          icon: 'default',
        }),
      });

      const interactiveMsg = {
        interactiveMessage: {
          header: {
            title: `🎵 ${total} Results for "${query}"`,
            hasMediaAttachment: !!imageMessage,
          },
          body: { text: caption },
          footer: { text: `🔹 Powered by ${config.credit} • Apple Music` },
          contextInfo: {
            mentionedJid: [ctx.userId + '@s.whatsapp.net'],
            forwardingScore: 999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
              newsletterJid: config.newsletterJid,
              serverMessageId: 142,
              newsletterName: config.botName,
            },
          },
          nativeFlowMessage: { buttons },
        },
      };
      if (imageMessage) interactiveMsg.interactiveMessage.header.imageMessage = imageMessage;

      try {
        await ctx.sock.relayMessage(ctx.chatId, interactiveMsg, {
          additionalNodes: [
            {
              tag: 'biz',
              attrs: {},
              content: [
                {
                  tag: 'interactive',
                  attrs: { type: 'native_flow', v: '1' },
                  content: [{ tag: 'native_flow', attrs: { v: '9', name: 'mixed' } }],
                },
              ],
            },
          ],
        });
      } catch (e) {
        // Fallback to plain text listing.
        await ctx.reply(`🎵 ${total} Results for "${query}"\n\n${lines.join('\n')}\n\nReply: ${ctx.settings.prefix}play ${query} <number>`);
      }
    } catch (error) {
      console.error('Apple Music Error:', error);
      await ctx.reply(`❌ Error searching Apple Music. Please try again later.`);
    }
  },
};

async function handleDownload(ctx, query, num) {
  const downloadKey = `${ctx.userId}_${query}_${num}`;
  if (ACTIVE_DOWNLOADS.has(downloadKey)) {
    return ctx.reply('⏳ Download already in progress...');
  }
  ACTIVE_DOWNLOADS.add(downloadKey);

  try {
    const appleMusicData = STORE.get(ctx.userId);
    let results = appleMusicData?.results || [];
    let searchQuery = appleMusicData?.query || query;

    if ((!appleMusicData || !results.length) && query) {
      try {
        const searchUrl = `${SEARCH_API}?action=search&query=${encodeURIComponent(query)}`;
        const searchData = await fetchJson(searchUrl, 30000);
        if (!searchData?.success || !searchData?.data?.results?.length) {
          return ctx.reply(`❌ No results found for *${query}* on Apple Music.`);
        }
        results = searchData.data.results;
        searchQuery = query;
        STORE.set(ctx.userId, { results, query, timestamp: Date.now() });
      } catch (e) {
        return ctx.reply(`❌ Error searching. Please try again.`);
      }
    }

    if (appleMusicData && Date.now() - appleMusicData.timestamp > STORE_TTL) {
      STORE.delete(ctx.userId);
      return ctx.reply('⏰ Search results expired. Please search again.');
    }

    const selectedSong = results[num - 1];
    if (!selectedSong) {
      return ctx.reply(`❌ Song #${num} not found. Please search again.`);
    }

    await ctx.reply(`⬇️ *Downloading:* ${selectedSong.title} - ${selectedSong.artist}...\n⏳ Please wait...`);

    const downloadUrl = `${SEARCH_API}?action=download&query=${encodeURIComponent(searchQuery)}&url=${encodeURIComponent(selectedSong.url)}`;
    const downloadData = await fetchJson(downloadUrl, 60000);

    if (!downloadData?.success) {
      throw new Error('Failed to get download URL');
    }

    let audioUrl = downloadData?.data?.downloadUrl || downloadData?.downloadUrl || downloadData?.data?.url || downloadData?.url;
    if (!audioUrl) throw new Error('No download URL found in response');

    const title = selectedSong.title || 'Unknown Title';
    const artist = selectedSong.artist || 'Unknown Artist';

    let audioBuffer = null;
    try {
      audioBuffer = await fetchBuffer(audioUrl, 120000);
    } catch (e) {
      // Fall back to URL-based send.
    }

    if (audioBuffer) {
      await ctx.sock.sendMessage(ctx.chatId, {
        audio: audioBuffer,
        mimetype: 'audio/mpeg',
        ptt: false,
        fileName: `${title}.mp3`,
      }, { quoted: ctx.message });
    } else {
      await ctx.sock.sendMessage(ctx.chatId, {
        audio: { url: audioUrl },
        mimetype: 'audio/mpeg',
        ptt: false,
        fileName: `${title}.mp3`,
      }, { quoted: ctx.message });
    }

    await ctx.reply(`✅ *Download Complete!*\n\n🎵 ${title} - ${artist}\n🔹 Enjoy your music! ♪(´▽｀)`);

    STORE.delete(ctx.userId);
  } catch (error) {
    console.error('Download error:', error);
    await ctx.reply(`❌ Failed to download song. Error: ${error?.message || 'Unknown error'}`);
  } finally {
    ACTIVE_DOWNLOADS.delete(downloadKey);
  }
}
