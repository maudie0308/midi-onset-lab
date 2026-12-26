// This view is made only from the comparator's numerical output.
export function plot(report) {
  const end = Math.max(report.end.a.ms, report.end.b.ms, 0.0001);
  const x = ms => (108 + 824 * ms / end).toFixed(2);
  const rows = report.rows.length <= 200 ? report.rows : report.rows
    .filter(row => row.index === report.peak || row.index === report.first ||
      (row.index - 1) % Math.ceil(report.rows.length / 196) === 0);
  const digits = end < 10 ? 3 : 2;
  const s = [
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 980 274" role="img" aria-label="Two rows of note attacks. A is above B. Lines connect matching hits.">',
    '<rect width="980" height="274" rx="16" fill="#152934"/>',
    '<g font-family="ui-monospace,monospace" font-size="16" fill="#a6bfce">',
    '<text x="30" y="36" font-size="14" letter-spacing="2">ATTACK TIME</text>',
    '<text x="932" y="36" font-size="14" text-anchor="end">B − A   /   ' + report.sampleRate + ' Hz</text>'
  ];
  for (let i = 0; i <= 8; i++) {
    const pos = x(end * i / 8);
    const stamp = (end * i / 8 / (end < 1000 ? 1 : 1000)).toFixed(digits) + (end < 1000 ? 'ms' : 's');
    s.push('<line x1="' + pos + '" x2="' + pos + '" y1="55" y2="220" stroke="#35505e" stroke-dasharray="3 5"/>');
    if (!(i % 2)) s.push('<text x="' + pos + '" y="250" text-anchor="middle">' + stamp + '</text>');
  }
  for (const [label, y, color] of [['A',88,'#86e2c5'], ['B',188,'#ff9f6a']]) {
    s.push('<text x="31" y="' + (y + 7) + '" font-size="24" font-weight="700" fill="' + color + '">' + label + '</text>',
      '<path d="M75 ' + y + ' H938" stroke="#65828b"/>');
  }
  for (const row of rows) {
    const l = x(row.a.ms), r = x(row.b.ms);
    s.push('<path d="M' + l + ' 88 L' + r + ' 188" stroke="' +
      (row.matches ? '#566c78' : '#ffba8c') + '" stroke-width="' + (row.index === report.peak ? 4 : 1.5) + '"/>');
  }
  for (const row of rows) {
    for (const [ms, y, color] of [[row.a.ms, 88, '#86e2c5'], [row.b.ms, 188, '#ff9f6a']]) {
      const pos = x(ms);
      s.push('<path d="M' + pos + ' ' + (y - 15) + ' v30" stroke-linecap="round" stroke-width="' +
        (rows.length < 40 ? 9 : 3) + '" stroke="' + color + '"><title>Attack ' + row.index +
        ' at ' + ms + ' ms</title></path>');
    }
    if (row.index === report.peak) {
      const xPos = Math.max(130, Math.min(885, (Number(x(row.a.ms)) + Number(x(row.b.ms))) / 2));
      const delta = (row.deltaMs > 0 ? '+' : '') + Number(row.deltaMs.toPrecision(5));
      s.push('<rect x="' + (xPos - 78) + '" y="121" width="156" height="34" rx="7" fill="#ffe7cb"/>',
        '<text x="' + xPos + '" y="143" font-weight="700" fill="#142933" text-anchor="middle">' + delta + ' ms</text>');
    }
  }
  if (rows.length < report.rows.length) s.push('<text x="490" y="36" text-anchor="middle">Sampled view</text>');
  return s.concat('</g></svg>').join('\n');
}
