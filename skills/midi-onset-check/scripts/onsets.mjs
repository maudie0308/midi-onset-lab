// A read-only subset of Standard MIDI Files, shared by the CLI and the offline page.
// Track text, lyrics and other free-form payloads are never decoded or copied.
export const MAX_BYTES = 4 * 1024 * 1024;
const MAX_EVENTS = 100000;
const MAX_NOTES = 20000;
export class Review extends Error {}
function need(ok, why) {
  if (!ok) throw new Review(why);
}

class Cursor {
  constructor(bytes) {
    this.data = bytes;
    this.pos = 0;
    this.end = bytes.length;
  }
  byte() {
    need(this.pos < this.end, 'Truncated event or chunk.');
    return this.data[this.pos++];
  }
  uint(n) {
    let value = 0;
    for (let i = 0; i < n; i++) value = value * 256 + this.byte();
    return value;
  }
  tag(name) {
    for (const c of name) need(this.byte() === c.charCodeAt(0), 'Expected ' + name + '.');
  }
  vlq() {
    let value = 0;
    for (let i = 0; i < 4; i++) {
      const b = this.byte();
      value = value * 128 + (b & 127);
      if (b < 128) return value;
    }
    throw new Review('Delta or length exceeds four MIDI bytes.');
  }
  skip(n) {
    need(n <= this.end - this.pos, 'Payload runs beyond its track.');
    this.pos += n;
  }
}

function byTime(a, b) {
  return a.tick - b.tick || a.channel - b.channel || a.pitch - b.pitch;
}

// Once events are sorted, a single sweep integrates each interval exactly once.
// elapsed / ppq is time in microseconds, regardless of the magnitude of elapsed.
function applyClock(notes, endTick, changes) {
  let tempo = 500000n, elapsed = 0n, last = 0, next = 0;
  function clockAt(tick) {
    while (next < changes.length && changes[next].tick <= tick) {
      const change = changes[next++];
      elapsed += BigInt(change.tick - last) * tempo;
      last = change.tick;
      tempo = BigInt(change.tempo);
    }
    return elapsed + BigInt(tick - last) * tempo;
  }
  for (const event of notes) event.elapsed = clockAt(event.tick);
  return clockAt(endTick);
}

export function readMidi(bytes) {
  need(bytes instanceof Uint8Array && bytes.length <= MAX_BYTES, 'Expected at most 4 MiB of MIDI bytes.');
  const r = new Cursor(bytes);
  r.tag('MThd');
  need(r.uint(4) === 6, 'Use a standard six-byte header.');
  const format = r.uint(2), tracks = r.uint(2), ppq = r.uint(2);
  need(format < 2, 'Asynchronous songs need a separate time origin.');
  need(tracks > 0 && tracks <= 256 && (format === 1 || tracks === 1), 'Unexpected track count.');
  need(ppq > 0 && ppq < 32768, 'Expected PPQ timing. Check SMPTE files separately.');
  const changes = [], notes = [];
  let events = 0, endTick = 0;
  for (let track = 0; track < tracks; track++) {
    r.tag('MTrk');
    const size = r.uint(4);
    need(size <= bytes.length - r.pos, 'Truncated track.');
    r.end = r.pos + size;
    let tick = 0, running = 0, ended = false;
    while (r.pos < r.end) {
      need(++events <= MAX_EVENTS, 'More than 100000 events. Compare smaller clips.');
      tick += r.vlq(); // Max tick < 100000 * (2^28 - 1), safely within Number.
      let status = r.byte();
      if (status < 128) {
        need(running, 'Data byte without running status.');
        status = running;
        r.pos--;
      }
      running = status < 240 ? status : 0;
      if (status === 255) {
        const kind = r.byte(), length = r.vlq();
        need(kind < 128, 'Invalid meta event type.');
        if (kind === 47) {
          need(length === 0 && r.pos === r.end, 'End of track must be empty and last.');
          ended = true;
        } else if (kind === 81) {
          need(track === 0 && length === 3, 'Expect a three-byte tempo on track zero.');
          const tempo = r.uint(3);
          need(tempo > 0, 'Tempo cannot be zero.');
          const prev = changes.at(-1);
          need(prev?.tick !== tick || prev.tempo === tempo, 'Conflicting tempos at one tick.');
          changes.push({tick, tempo});
        } else {
          need(![33, 84].includes(kind), 'MIDI port or SMPTE offset needs a routing or sync decision.');
          r.skip(length);
        }
        continue;
      }
      need(status < 240, 'System or SysEx event needs device-specific review.');
      const command = status >> 4;
      const data1 = r.byte(), data2 = command === 12 || command === 13 ? 0 : r.byte();
      need(data1 < 128 && data2 < 128, 'Expected seven-bit channel data.');
      if (command === 9 && data2 !== 0) {
        need(notes.length < MAX_NOTES, 'More than 20000 attacks. Compare smaller clips.');
        notes.push({tick, channel: (status & 15) + 1, pitch: data1, track});
      }
    }
    need(ended, 'Missing end of track.');
    endTick = Math.max(endTick, tick);
    r.end = bytes.length;
  }
  need(r.pos === bytes.length, 'Extra bytes after the last track.');
  need(notes.length, 'No nonzero Note On attacks found.');
  notes.sort(byTime);
  const counts = new Map();
  for (let i = 0; i < notes.length; i++) {
    const n = notes[i];
    need(!i || byTime(notes[i - 1], n) !== 0, 'Simultaneous repeated pitch on one channel. Isolate voices.');
    const key = n.channel * 128 + n.pitch;
    n.occurrence = (counts.get(key) || 0) + 1;
    counts.set(key, n.occurrence);
  }
  const end = applyClock(notes, endTick, changes);
  return {format, tracks, ppq, changes, notes, endTick, end};
}

function stamp(n, ppq, sampleRate) {
  const d = BigInt(ppq);
  const unit = d * 1000000n;
  const frame = (n * BigInt(sampleRate) + unit / 2n) / unit;
  need(frame <= BigInt(Number.MAX_SAFE_INTEGER), 'Frame index too large to display safely.');
  return {microseconds: n + '/' + d, ms: Number(n) / (ppq * 1000), frame: Number(frame)};
}
function span(x, y, a, b, rate) {
  const left = stamp(x, a.ppq, rate), right = stamp(y, b.ppq, rate);
  const num = y * BigInt(a.ppq) - x * BigInt(b.ppq);
  const den = a.ppq * b.ppq;
  return {a: left, b: right, matches: num === 0n,
    deltaUs: num + '/' + den, deltaMs: Number(num) / (1000 * den),
    deltaFrames: right.frame - left.frame};
}
function identity(n) {
  return [n.channel, n.pitch, n.occurrence].join('/');
}
function profile(song) {
  return {format: song.format, ppq: song.ppq, tracks: song.tracks, endTick: song.endTick,
    tempoEvents: song.changes.length};
}

export function compareMidi(reference, candidate, rate = 48000) {
  need(Number.isInteger(rate) && rate >= 8000 && rate <= 384000, 'Choose an integer rate from 8000 to 384000 Hz.');
  const a = readMidi(reference), b = readMidi(candidate);
  need(a.notes.length === b.notes.length, 'Attack counts differ. Inspect missing or extra hits first.');
  const others = new Map(b.notes.map(n => [identity(n), n]));
  const rows = a.notes.map((n, index) => {
    const mate = others.get(identity(n));
    need(mate, 'Channel, pitch or occurrence differs. Inspect routing and edits first.');
    return {index: index + 1, channel: n.channel, pitch: n.pitch, occurrence: n.occurrence,
      tickA: n.tick, tickB: mate.tick, trackA: n.track, trackB: mate.track,
      ...span(n.elapsed, mate.elapsed, a, b, rate)};
  });
  const changed = rows.filter(r => !r.matches);
  // All differences share the same denominator. Avoid floating-point peak ties.
  function magnitude(row) {
    const n = BigInt(row.deltaUs.split('/')[0]);
    return n < 0n ? -n : n;
  }
  const peak = changed.reduce((p, r) => !p || magnitude(r) > magnitude(p) ? r : p, null);
  return {status: changed.length ? 'moved' : 'aligned', sampleRate: rate,
    reference: profile(a), candidate: profile(b),
    end: span(a.end, b.end, a, b, rate), attacks: rows.length,
    moved: changed.length, framesChanged: rows.filter(r => r.deltaFrames !== 0).length,
    first: changed[0]?.index ?? null, peak: peak?.index ?? null, rows};
}
