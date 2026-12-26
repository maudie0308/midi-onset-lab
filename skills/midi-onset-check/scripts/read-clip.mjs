import {open} from 'node:fs/promises';
import {MAX_BYTES, Review} from './onsets.mjs';

export async function readClip(path) {
  const file = await open(path, 'r');
  try {
    const stat = await file.stat();
    if (!stat.isFile() || stat.size > MAX_BYTES) throw new Review('Use a regular MIDI file of at most 4 MiB.');
    const bytes = new Uint8Array(stat.size);
    const {bytesRead} = await file.read(bytes);
    if (bytesRead !== bytes.length || (await file.stat()).size !== bytes.length)
      throw new Review('Incomplete file read. Retry with a stable local copy.');
    return bytes;
  } finally {
    await file.close();
  }
}
