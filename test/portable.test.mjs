import {test} from 'node:test';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {mkdtempSync, readFileSync, rmSync, readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {digest, json, verify} from '../tools/mount.mjs';

test('take away a fresh proof without a file path or a note list, never overwrite it', () => {
  const root = mkdtempSync(join(tmpdir(), 'portable-'));
  try {
    const out = join(root, 'my proof');
    const explain = () => spawnSync(process.execPath, ['tools/explain.mjs', 'fixtures/frame-a.mid',
      'fixtures/frame-b.mid', '48000', '--proof', out], {encoding: 'utf8', timeout: 30000});
    const first = explain();
    assert.equal(first.status, 0, first.stderr);
    assert.deepEqual(readdirSync(out).sort(), ['cite.json','search.json','verify.json']);
    const search = join(out, 'search.json');
    const before = digest(search);
    assert.equal(json(search).receipt.query, 'Same sample frame');
    assert.doesNotMatch(readFileSync(search,'utf8'), /frame-[ab]\.mid|fixtures|pitch|deltaMs|"rows"/);
    assert.deepEqual(verify(search).citation, json(join(out, 'cite.json')));
    assert.notEqual(explain().status, 0);
    assert.equal(digest(search), before);
  } finally {
    rmSync(root, {recursive: true, force: true});
  }
});
