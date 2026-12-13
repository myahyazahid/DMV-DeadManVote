// FNV-1a over the exact subtitle. Only the speaker and clip ID go over the wire.
export function voiceFile(who: string, text: string) {
  let hash = 2166136261;
  for (const c of text) hash = Math.imul(hash ^ c.charCodeAt(0), 16777619);
  return who + "-" + (hash >>> 0).toString(36) + ".mp3";
}
