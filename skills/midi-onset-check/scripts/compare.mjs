import {readClip} from './read-clip.mjs';
import {compareMidi, Review} from './onsets.mjs';

const args = process.argv.slice(2);
if (args.length !== 2 && args.length !== 3) {
  console.error('Usage: node compare.mjs reference.mid candidate.mid [sample-rate-Hz]');
  process.exitCode = 64;
} else {
  try {
    const report = compareMidi(await readClip(args[0]), await readClip(args[1]), Number(args[2] ?? '48000'));
    console.log(JSON.stringify(report, null, 2));
    process.exitCode = report.status === 'aligned' ? 0 : 1;
  } catch (error) {
    const reason = error instanceof Review ? error.message : 'File or runtime error. Check local inputs.';
    console.log(JSON.stringify({status: 'review', reason}));
    process.exitCode = 2;
  }
}
