// Inlined with the shared comparison module by tools/lab.mjs.
const el = id => document.getElementById(id);
const cases = [...document.querySelectorAll('[data-case]')];
const player = ['play', 'left', 'right'].map(el);
const example = key => Uint8Array.from(clips[key]);
const nice = n => String(Number(n.toPrecision(6)));
const tell = (id, message) => { el(id).textContent = message; };
let report, pair, generation = 0, audio = null, timer;
let mode;
tell('cite', JSON.stringify(receipt, null, 2));

function halt() {
  clearTimeout(timer);
  if (audio) audio.close().catch(() => {});
  audio = null;
  el('stop').disabled = true;
  if (report && !player[0].disabled) tell('ear', 'A clicks low · B clicks high');
}
function reset() {
  halt();
  report = undefined;
  player.forEach(button => { button.disabled = true; });
  el('save').disabled = true;
  for (const id of ['plot','metrics','list','why']) el(id).replaceChildren();
}
function warn(reason) {
  reset();
  tell('title', 'Review needed');
  tell('desc', 'No alignment verdict was issued.');
  const p = document.createElement('p');
  p.textContent = reason;
  el('plot').append(p);
  tell('ear', 'Playback unavailable');
}
function metric(label, value) {
  const wrapper = document.createElement('div');
  const text = document.createElement('span'), strong = document.createElement('b');
  text.className = 'small';
  text.textContent = label;
  strong.textContent = value;
  wrapper.append(text, strong);
  el('metrics').append(wrapper);
}
function render() {
  reset();
  if (!pair) return;
  try {
    report = compareMidi(pair[0], pair[1], Number(el('rate').value));
  } catch (error) {
    warn(error instanceof Review ? error.message : 'Check that both files are supported.');
    return;
  }
  const r = report, hit = r.rows[r.peak - 1];
  const peak = hit ? nice(hit.deltaMs) + ' ms' : '0 ms';
  const same = r.end.matches;
  tell('title', r.moved ? same ? 'Same length, different timing' : 'Attacks and end time moved'
    : same ? 'Different files can land together' : 'Same attacks, different endings');
  const lead = mode === 'bend' ? 'Both loops last 4 seconds. The second accelerates, then gives the time back.' :
    mode === 'corrected' ? 'B keeps its tempo changes. Moving three notes to new ticks restores all eight attack times.' :
    mode === 'frame' ? 'One tick separates these attacks. Change the sample rate to see when their frame numbers split.' :
    'Compared ' + r.attacks + ' attacks using the reference and export clocks.';
  tell('desc', lead);
  tell('why', r.moved ? 'The first change is attack ' + r.first +
    '. The peak is attack ' + r.peak + ' on channel ' + hit.channel + ', pitch ' + hit.pitch +
    '. Its exact shift is ' + hit.deltaUs + ' microseconds. ' +
    (r.framesChanged === 0 ? 'Every moved attack still rounds to its original frame.' : '') :
    'All paired attacks share the same exact elapsed time. The reference has ' + r.reference.ppq +
    ' PPQ. The export has ' + r.candidate.ppq + ' PPQ.');
  el('plot').innerHTML = plot(r);
  metric('Moved attacks', r.moved + ' / ' + r.attacks);
  metric('Peak shift', peak);
  metric('Moved across frames', r.framesChanged + ' / ' + r.attacks);
  metric('End shift', nice(r.end.deltaMs) + ' ms');
  const allowed = Math.max(r.end.a.ms, r.end.b.ms) <= 20000 && r.attacks <= 96;
  player.forEach(button => { button.disabled = !allowed; });
  tell('ear', allowed ? 'A clicks low · B clicks high' : 'Click preview covers up to 20 s and 96 attacks.');
  el('save').disabled = false;
  const show = r.rows.slice(0, 200);
  for (const key of ['first', 'peak']) {
    if (r[key] > 200 && !show.includes(r.rows[r[key] - 1])) {
      show.splice(199 - (key === 'first' ? 1 : 0), 1, r.rows[r[key] - 1]);
    }
  }
  for (const row of show.sort((x,y) => x.index-y.index)) {
    const tr = document.createElement('tr');
    if (!row.matches) tr.className = 'shift';
    for (const item of [row.index, row.channel + ' / ' + row.pitch, row.tickA, row.tickB,
      nice(row.a.ms), nice(row.b.ms), nice(row.deltaMs), row.deltaFrames]) {
      const td = document.createElement('td');
      td.textContent = item;
      tr.append(td);
    }
    el('list').append(tr);
  }
}
function select(name) {
  generation++;
  mode = name;
  cases.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.case === name)));
  for (const key of ['a', 'b']) el(key).value = '';
  tell('la', 'Choose reference A');
  tell('lb', 'Choose export B');
  tell('inputStatus', '');
  pair = name === 'frame' ? [example('frame-a'), example('frame-b')] :
    [example('straight'), example(name)];
  render();
}
async function updateLocal() {
  const token = ++generation;
  mode = 'own';
  pair = null;
  reset();
  cases.forEach(b => b.setAttribute('aria-pressed', 'false'));
  const a = el('a').files[0], b = el('b').files[0];
  tell('la', a ? 'Replace reference A' : 'Choose reference A');
  tell('lb', b ? 'Replace export B' : 'Choose export B');
  const message = !a || !b ? 'Choose the other file to continue.' : 'Reading locally…';
  tell('title', 'Compare two exports');
  tell('desc', message);
  tell('inputStatus', message);
  tell('ear', 'Waiting for files');
  if (!a || !b) return;
  if (a.size > MAX_BYTES || b.size > MAX_BYTES) {
    tell('inputStatus', 'File too large.');
    warn('Choose files of at most 4 MiB each.');
    return;
  }
  try {
    const data = await Promise.all([a.arrayBuffer(), b.arrayBuffer()]);
    if (token !== generation) return;
    pair = data.map(bytes => new Uint8Array(bytes));
    render();
    tell('inputStatus', report ? 'Compared in this browser.' : 'See the review message above.');
  } catch {
    if (token !== generation) return;
    tell('inputStatus', 'Could not read files.');
    warn('Could not read local files.');
  }
}
async function play(which) {
  halt();
  if (!report) return;
  let ctx;
  try {
    ctx = new AudioContext();
    audio = ctx;
    el('stop').disabled = false;
    await ctx.resume();
    if (audio !== ctx) return;
    const start = ctx.currentTime + 0.09;
    const sides = which === 'play' ? ['a', 'b'] : which === 'left' ? ['a'] : ['b'];
    const bus = ctx.createGain(), limiter = ctx.createDynamicsCompressor();
    bus.gain.value = 0.075;
    bus.connect(limiter).connect(ctx.destination);
    for (const event of report.rows) {
      for (const side of sides) {
        const time = start + event[side].ms / 1000;
        const oscillator = ctx.createOscillator(), envelope = ctx.createGain();
        oscillator.frequency.value = side === 'a' ? 554 : 1108;
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(1, time + 0.002);
        envelope.gain.exponentialRampToValueAtTime(0.0001, time + 0.075);
        oscillator.connect(envelope).connect(bus);
        oscillator.start(time);
        oscillator.stop(time + 0.08);
      }
    }
    tell('ear', 'Playing ' + sides.join(' + ').toUpperCase() + ' · Clicks only');
    timer = setTimeout(halt, Math.max(report.end.a.ms, report.end.b.ms) + 250);
  } catch {
    if (!ctx || audio === ctx) {
      halt();
      tell('ear', 'Audio unavailable. Use the timing table.');
    }
  }
}
player.forEach(button => { button.onclick = () => play(button.id); });
el('stop').onclick = halt;
window.addEventListener('pagehide', halt);
cases.forEach(button => { button.onclick = () => select(button.dataset.case); });
el('rate').onchange = () => { if (pair) render(); };
for (const key of ['a', 'b']) el(key).onchange = updateLocal;
el('save').onclick = () => {
  if (!report) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([JSON.stringify(report, null, 2)], {type: 'application/json'}));
  link.download = 'onset-report.json';
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
};
select('bend');
