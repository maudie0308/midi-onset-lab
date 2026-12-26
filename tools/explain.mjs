import {mkdtempSync, rmSync, mkdirSync, copyFileSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {readClip} from '../skills/midi-onset-check/scripts/read-clip.mjs';
import {compareMidi, Review} from '../skills/midi-onset-check/scripts/onsets.mjs';
import {prove, topicFor, withPack} from './mount.mjs';

const args = process.argv.slice(2);
const saveTo = args.at(-2) === '--proof' ? args.splice(-2)[1] : undefined;
if (args.length < 2 || args.length > 3 || saveTo === '') {
  console.error('Usage: node tools/explain.mjs A.mid B.mid [sample-rate-Hz] [--proof new-directory]');
  process.exit(64);
}
let report;
try {
  report = compareMidi(await readClip(args[0]), await readClip(args[1]), Number(args[2] ?? 48000));
} catch (e) {
  console.error('Review required. ' + (e instanceof Review ? e.message : 'Check the two local inputs.'));
  process.exit(2);
}
const peak = report.rows[report.peak - 1];
const dir = mkdtempSync(join(tmpdir(), 'onset-explain-'));
try {
  await withPack(dir, async (consult, config) => {
    const hit = await consult(topicFor(report));
    const bundle = join(dir, 'query.json');
    const {citation, raw, cited} = prove(hit, config, bundle);
    if (saveTo !== undefined) {
      try {
        mkdirSync(saveTo, {mode: 0o700});
        copyFileSync(bundle, join(saveTo, 'search.json'));
        writeFileSync(join(saveTo, 'verify.json'), raw, {flag: 'wx'});
        writeFileSync(join(saveTo, 'cite.json'), cited, {flag: 'wx'});
      } catch {
        throw Error('Could not write proof. Choose a new directory in a writable location.');
      }
    }
    console.log('LOCAL COMPARISON   B minus A at ' + report.sampleRate + ' Hz');
    console.log(report.moved + '/' + report.attacks + ' moved. ' + report.framesChanged + ' crossed frames.');
    if (peak) {
      console.log('First change #' + report.first + '. Peak #' + peak.index + ' at channel ' +
        peak.channel + ', pitch ' + peak.pitch + ', occurrence ' + peak.occurrence + '.');
      console.log(peak.deltaMs + ' ms (' + peak.deltaUs + ' microseconds), ' + peak.deltaFrames + ' frames.');
    }
    console.log('End change ' + report.end.deltaMs + ' ms. Equal endpoints: ' + report.end.matches + '.');
    console.log('\nRETRIEVED GUIDE   cards/' + hit.filename + '\n\n' + hit.card);
    console.log('\nThe citation checks the guide search only. Reproduce the music measurement with the inputs.');
    console.log(JSON.stringify(citation, null, 2));
  });
} finally {
  rmSync(dir, {recursive: true, force: true});
}
