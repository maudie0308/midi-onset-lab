import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {clips} from '../tools/songs.mjs';
import {compareMidi} from '../skills/midi-onset-check/scripts/onsets.mjs';
import {topicFor} from '../tools/mount.mjs';

test('select a rule by the measurement, even for sub-frame movement', () => {
  assert.equal(topicFor(compareMidi(clips.straight, clips.bend)), 'cancellation');
  assert.equal(topicFor(compareMidi(clips.straight, clips.corrected)), 'evidence');
  assert.equal(topicFor(compareMidi(clips['frame-a'], clips['frame-b'])), 'frames');
  assert.equal(topicFor({moved: 0, end: {matches: false}}), 'clock');
});
test('explanations use a real, verified, local MCP lookup for different outcomes', () => {
  for (const [a, b, card] of [['straight','bend','01-cancellation'],
    ['straight','corrected','06-evidence'], ['frame-a','frame-b','04-frames']]) {
    const result = spawnSync(process.execPath, ['tools/explain.mjs',
      'fixtures/' + a + '.mid', 'fixtures/' + b + '.mid'], {encoding:'utf8', timeout:30000});
    assert.equal(result.status, 0, result.stderr);
    assert.ok(result.stdout.includes('cards/' + card + '.md'));
    assert.match(result.stdout, /knolo-verified-answer-v1/);
    assert.doesNotMatch(result.stdout, /fixtures\//);
  }
});
test('no citation on an input error', () => {
  const result = spawnSync(process.execPath, ['tools/explain.mjs', 'fixtures/straight.mid', 'fixtures/frame-a.mid'],
    {encoding:'utf8', timeout:10000});
  assert.equal(result.status, 2);
  assert.equal(result.stdout, '');
  assert.match(result.stderr, /Attack counts differ/);
});
