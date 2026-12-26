// The MCP transport gets only fixed questions. Never pass a MIDI file or its name.
import {Client} from '@modelcontextprotocol/client';
import {StdioClientTransport} from '@modelcontextprotocol/client/stdio';
import {readFileSync, writeFileSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {join, resolve} from 'node:path';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';

export const json = p => JSON.parse(readFileSync(p, 'utf8'));
export const save = (p, o) => writeFileSync(p, JSON.stringify(o, null, 2) + '\n');
export const digest = p => createHash('sha256').update(readFileSync(p)).digest('hex');
export const cli = (tool, ...args) => execFileSync(process.execPath,
  [resolve('node_modules/@knolo/' + tool + '/bin/knolo' + (tool === 'cli' ? '' : '-' + tool) + '.mjs'), ...args],
  {encoding: 'utf8', timeout: 20000});
export const image = resolve('pack/midi-onsets.v5');
export const pin = () => json('pack/pin.json');
export const questions = {
  cancellation: ['Can the drummer drift in the middle?', '01-cancellation.md'],
  clock: ['Integrating a tempo map', '02-tempo.md'],
  repair: ['Retiming', '03-retiming.md'],
  frames: ['Same sample frame', '04-frames.md'],
  voices: ['Pairing attacks', '05-identity.md'],
  evidence: ['Retrieval evidence', '06-evidence.md']
};
export function topicFor(report) {
  if (report.moved && !report.framesChanged) return 'frames';
  if (report.moved && report.end.matches) return 'cancellation';
  if (!report.end.matches) return 'clock';
  return 'evidence';
}

export async function withPack(dir, use) {
  const config = join(dir, 'mcp.json');
  const expected = pin();
  assert.equal(digest(image), expected.sha256, 'Image differs from the published pin');
  save(config, {
    agentId: 'box', sessionId: 'midi-onset-lab', auditDir: join(dir, 'audit'),
    mounts: [{id: 'files', path: image, sha256: expected.sha256, stateRoot: expected.stateRoot,
      policyPath: resolve('pack/policy.json'), agents: ['box'], principal: 'box:reader'}]
  });
  const client = new Client({name: 'midi-onset-lab', version: '1.0.0'});
  const transport = new StdioClientTransport({command: process.execPath,
    args: [resolve('node_modules/@knolo/mcp/bin/knolo-mcp.mjs'), '--config', config]});
  async function call(name, args = {}) {
    const out = await client.callTool({name, arguments: args});
    if (out.isError) throw Error(out.content[0].text);
    return out.structuredContent ?? JSON.parse(out.content[0].text);
  }
  async function consult(key) {
    const [query, filename] = questions[key];
    const {hits, receipts} = await call('knolo_search', {query, imageIds: ['files'], limit: 1});
    assert.equal(hits.length, 1, query);
    assert.equal(receipts.length, 1);
    const {imageId, objectId, stateRoot, receiptId} = hits[0];
    assert.equal(stateRoot, expected.stateRoot);
    assert.equal(receiptId, receipts[0].receiptId);
    const item = await call('knolo_get', {imageId, objectId, stateRoot});
    assert.equal(item.objectId, objectId);
    assert.equal(item.stateRoot, stateRoot);
    const card = readFileSync(join('cards', filename), 'utf8').trim();
    assert.ok(item.content.startsWith('source: cards/' + filename + '\n'));
    assert.equal(item.content.split('\n\n').slice(1).join('\n\n').trim(), card);
    return {query, filename, objectId, stateRoot, receiptId, card};
  }
  try {
    await client.connect(transport);
    const {mounts} = await call('knolo_status');
    assert.equal(mounts.length, 1);
    assert.equal(mounts[0].stateRoot, expected.stateRoot);
    assert.equal(mounts[0].status, 'ready');
    const {results} = await call('knolo_verify');
    assert.equal(results[0].valid, true);
    assert.equal(results[0].byteSha256, expected.sha256);
    return await use(consult, config);
  } finally {
    await client.close();
  }
}

export function verify(bundle) {
  const raw = cli('cli', 'receipt', 'verify', bundle, '--pack', image);
  const verified = JSON.parse(raw);
  assert.equal(verified.ok, true);
  assert.equal(verified.integrity, 'record-and-replay');
  assert.equal(verified.decision, 'allow');
  assert.equal(verified.byteSha256, pin().sha256);
  assert.equal(verified.stateRoot, pin().stateRoot);
  const cited = cli('cli', 'receipt', 'cite', bundle, '--pack', image);
  const citation = JSON.parse(cited);
  assert.equal(citation.version, 'knolo-verified-answer-v1');
  assert.equal(citation.bundleSha256, 'sha256-' + digest(bundle));
  assert.equal(citation.pack.stateRoot, verified.stateRoot);
  assert.equal(citation.pack.byteSha256, verified.byteSha256);
  return {raw, cited, verified, citation};
}

export function prove(hit, config, bundle) {
  const {ok} = JSON.parse(cli('cli', 'receipt', 'export', hit.receiptId,
    '--config', config, '--out', bundle));
  assert.equal(ok, true);
  const result = verify(bundle);
  assert.equal(result.verified.receiptId, hit.receiptId);
  const r = json(bundle).receipt;
  assert.equal(r.query, hit.query);
  assert.deepEqual(r.queryResult.hits.map(x => x.objectId), [hit.objectId]);
  return result;
}
