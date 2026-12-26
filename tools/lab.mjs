import {readFileSync, writeFileSync} from 'node:fs';
import {compareMidi} from '../skills/midi-onset-check/scripts/onsets.mjs';
import {plot} from './chart.mjs';
import {clips} from './songs.mjs';

const read = file => readFileSync(file, 'utf8');
const inline = file => read(file).replace(/^export /gm, '');
const binary = Object.fromEntries(Object.entries(clips).map(([key, bytes]) => [key, [...bytes]]));
const script = [
  'const clips = ' + JSON.stringify(binary) + ';',
  'const receipt = ' + read('proof/cite.json').trim() + ';',
  inline('skills/midi-onset-check/scripts/onsets.mjs'),
  inline('tools/chart.mjs'),
  read('tools/player.js')
].join('\n');
if (/<\/script/i.test(script)) throw new Error('Use inline-safe source.');
const html = read('tools/template.html').replace('/* BUNDLE */', () => script);
const picture = plot(compareMidi(clips.straight, clips.bend)) + '\n';
for (const [path, content] of [['lab/index.html', html], ['lab/timing.svg', picture]]) {
  if (process.argv.includes('--check')) {
    if (read(path) !== content) throw new Error('Regenerate ' + path + ' with npm run lab');
  } else writeFileSync(path, content);
}
