import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareMidi} from '../skills/midi-onset-check/scripts/onsets.mjs';
import {smf, track, tempo} from '../tools/songs.mjs';

test('128 seeded conductor maps agree with an independent tick-at-a-time clock', () => {
  let state = 777;
  function roll(n) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state % n;
  }
  for (let run = 0; run < 128; run++) {
    const ppq = 1 + roll(32767), rate = [44100,48000,96000,192000][run % 4];
    const conductor = [], attacks = [], expected = [];
    let num = 0, cost = 500000;
    for (let tick = 0; tick < 420; tick++) {
      if (roll(17) === 0) {
        cost = 80000 + roll(1400000);
        conductor.push([tick, ...tempo(cost)]);
      }
      if (tick % 6 === 0) {
        attacks.push([tick, 144, 60 + roll(8), 100]);
        expected.push(num);
      }
      num += cost;
    }
    const song = smf(ppq, [track(conductor,420),track(attacks,420)]);
    const result = compareMidi(song, song, rate);
    assert.equal(result.end.a.microseconds, num + '/' + ppq);
    for (const [i, r] of result.rows.entries()) {
      assert.equal(r.a.microseconds, expected[i] + '/' + ppq);
      assert.equal(r.a.frame, Math.round(expected[i] * rate / (1000000 * ppq)));
    }
  }
});
