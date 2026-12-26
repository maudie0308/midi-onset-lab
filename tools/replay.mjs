import {copyFileSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync, lstatSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
import {cli, digest, image, json, pin, prove, questions, save, verify, withPack} from './mount.mjs';

const issue = process.argv[2] === '--issue';
const dir = mkdtempSync(join(tmpdir(), 'onset-lab-'));
const cfg = join(dir, 'box.json');
const build = join(dir, 'built');
const out = join(dir, 'export');
const paths = {bundle: 'proof/search.json', verify: 'proof/verify.json', cite: 'proof/cite.json'};

try {
  const names = Object.values(questions).map(q => q[1]).sort();
  assert.deepEqual(readdirSync('cards').sort(), names, 'Use only the six public cards.');
  assert.ok(lstatSync('cards').isDirectory());
  for (const name of names) assert.ok(lstatSync(join('cards', name)).isFile());
  const empty = {roots: []};
  save(cfg, {
    output: build, grokHome: join(dir, 'empty'), agents: ['box'],
    scopes: {skills: empty, memory: empty, transcripts: empty, files: {roots: [resolve('cards')]}}
  });
  cli('box', 'build', '--config', cfg);
  const report = JSON.parse(cli('box', 'export', '--config', cfg, '--out', out, '--license', 'Apache-2.0'));
  assert.equal(report.ok, true);
  assert.deepEqual(report.overrides, []);
  assert.deepEqual(report.findings, []);
  assert.equal(report.images.length, 1);
  const {scope, sha256, stateRoot, chunks} = report.images[0];
  assert.equal(scope, 'files');
  assert.equal(chunks, names.length);
  assert.equal(digest(join(out, 'files.v5')), sha256);
  const manifest = {license: report.license, scope, sha256, stateRoot, chunks};
  if (issue) {
    copyFileSync(join(out, 'files.v5'), image);
    copyFileSync(join(build, 'policy.json'), 'pack/policy.json');
    save('pack/pin.json', manifest);
  }
  assert.deepEqual(pin(), manifest);
  assert.equal(digest(image), sha256);
  assert.deepEqual(json('pack/policy.json'), json(join(build, 'policy.json')));
  console.log('Rebuilt six public cards. Identical image and policy. Zero export findings.');

  await withPack(dir, async (consult, config) => {
    const hit = await consult('cancellation');
    for (const key of Object.keys(questions).slice(1)) await consult(key);
    console.log('Mounted locally. All six searches and full object reads match source.');
    const fresh = join(dir, 'receipt.json');
    const check = prove(hit, config, fresh);
    if (issue) {
      copyFileSync(fresh, paths.bundle);
      writeFileSync(paths.verify, check.raw);
      writeFileSync(paths.cite, check.cited);
    }
    const checked = verify(paths.bundle);
    assert.equal(checked.raw.trim(), readFileSync(paths.verify, 'utf8').trim());
    assert.equal(checked.cited.trim(), readFileSync(paths.cite, 'utf8').trim());
    const issued = json(paths.bundle).receipt;
    assert.equal(issued.query, hit.query);
    assert.equal(issued.receiptId, checked.verified.receiptId);
    assert.equal(issued.queryResult.planRoot, json(fresh).receipt.queryResult.planRoot);
    assert.equal(issued.queryResult.resultRoot, json(fresh).receipt.queryResult.resultRoot);
    assert.deepEqual(issued.queryResult.hits.map(x => x.objectId), [hit.objectId]);
    console.log('Fresh and published receipts verified, cited and matched by plan and result.');
  });

  const damaged = readFileSync(image);
  damaged[damaged.length - 1] ^= 1;
  const bad = join(dir, 'damaged.v5');
  writeFileSync(bad, damaged);
  for (const op of ['verify', 'cite']) {
    const result = spawnSync(process.execPath, [resolve('node_modules/@knolo/cli/bin/knolo.mjs'),
      'receipt', op, paths.bundle, '--pack', bad], {timeout: 20000, encoding: 'utf8'});
    assert.ifError(result.error);
    assert.ok(result.status > 0, 'Damaged image was accepted');
    if (op === 'cite') assert.equal(result.stdout.trim(), '', 'A failed citation must emit no answer');
  }
  console.log('Damaged copy rejected. No citation emitted.');
} finally {
  rmSync(dir, {recursive: true, force: true});
}
