export async function installChatThemeCodec() {
  try {
    const protoMod = await import('baileys-theme');
    const upstreamProto = protoMod.proto;
    if (!upstreamProto?.Message) return;

    const forkProto = upstreamProto;
    if (upstreamProto.Message.ChatThemeSetting && forkProto.Message.ChatThemeSetting) {
      upstreamProto.Message.ChatThemeSetting = forkProto.Message.ChatThemeSetting;
    }
    if (upstreamProto.Message.ProtocolMessage && forkProto.Message.ProtocolMessage) {
      upstreamProto.Message.ProtocolMessage = forkProto.Message.ProtocolMessage;
    }

    const cls = upstreamProto.Message.ChatSolidColorWallpaper;
    if (cls) {
      cls.encode = function encode(m, w) {
        if (!w) return w;
        if (m?.backgroundLightArgb != null) {
          w.uint32(13).fixed32((m.backgroundLightArgb >>> 0));
        }
        if (m?.backgroundDarkArgb != null) {
          w.uint32(21).fixed32((m.backgroundDarkArgb >>> 0));
        }
        if (m?.isDoodleEnabled != null && Object.prototype.hasOwnProperty.call(m, 'isDoodleEnabled')) {
          w.uint32(24).bool(!!m.isDoodleEnabled);
        }
        return w;
      };
    }
  } catch (e) {
  }
}
