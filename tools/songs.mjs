// Small, original examples. Delta encoding is separate from the reader under test.
import {writeFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
export function vlq(n) {
  if (!Number.isSafeInteger(n) || n < 0 || n > 0x0fffffff) throw Error('MIDI integer out of range');
  const bytes = [n & 127];
  while ((n = Math.floor(n / 128))) bytes.unshift(0x80 | (n & 127));
  return bytes;
}
const u16 = n => [n >> 8 & 255, n & 255];
const u24 = n => [n >> 16 & 255, ...u16(n)];
const u32 = n => [n >>> 24, ...u24(n)];
export const tempo = n => [255, 81, 3, ...u24(n)];
export const eot = [255, 47, 0];

export function track(events, end) {
  let at = 0;
  const bytes = [];
  for (const [tick, ...payload] of [...events, [end, ...eot]]) {
    bytes.push(...vlq(tick - at), ...payload);
    at = tick;
  }
  return bytes;
}
export function smf(ppq, parts, format = parts.length === 1 ? 0 : 1) {
  const chunks = parts.map(part => [77, 84, 114, 107, ...u32(part.length), ...part]);
  return Uint8Array.from([77, 84, 104, 100, 0, 0, 0, 6, ...u16(format),
    ...u16(parts.length), ...u16(ppq), ...chunks.flat()]);
}

function groove(name) {
  const plain = name === 'straight';
  const ppq = plain ? 480 : 960;
  const end = 8 * ppq;
  const notes = [36, 42, 38, 42, 36, 42, 38, 46];
  const retimed = [0, 960, 1920, 3120, 4160, 4960, 5760, 6720];
  const playing = notes.flatMap((pitch, i) => {
    const tick = name === 'corrected' ? retimed[i] : i * ppq;
    return [[tick, 0x99, pitch, i % 2 ? 66 : 92], [tick + ppq / 4, pitch, 0]];
  });
  if (plain) return smf(ppq, [track(playing, end)]);
  const conductor = [500000, 400000, 600000, 500000].map((t, i) => [2 * ppq * i, ...tempo(t)]);
  return smf(ppq, [track(conductor, end), track(playing, end)]);
}
const half = tick => smf(32767, [track([[tick, 144, 72, 80], [80, 128, 72, 32]], 120)]);
export const clips = {
  straight: groove('straight'),
  bend: groove('bend'),
  corrected: groove('corrected'),
  'frame-a': half(1),
  'frame-b': half(2)
};
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const [name, data] of Object.entries(clips)) writeFileSync('fixtures/' + name + '.mid', data);
}
