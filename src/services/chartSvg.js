// One line chart for pitching attempts: x-axis = attempt number, y-axis = marks out of 10,
// one line per round. Returned as an SVG string so the Reports page and the PDF share it.

const COLORS = { r1: '#0B6E8A', r2: '#7c3aed' };

export function attemptsChartSvg(series, { width = 640, height = 280 } = {}) {
  const { attempts = [], r1 = [], r2 = [] } = series || {};
  const pad = { l: 52, r: 20, t: 34, b: 50 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Marks by attempt" style="font-family:Segoe UI,Arial,sans-serif;font-size:11px">`;

  if (!attempts.length) {
    return `${open}<text x="${width / 2}" y="${height / 2}" text-anchor="middle" fill="#64748b" font-size="13">No attempts yet</text></svg>`;
  }

  const x = (i) => pad.l + (attempts.length === 1 ? w / 2 : (i * w) / (attempts.length - 1));
  const y = (v) => pad.t + h - (v / 10) * h;
  const parts = [open];

  // Grid + y labels
  for (let v = 0; v <= 10; v += 2) {
    parts.push(`<line x1="${pad.l}" x2="${pad.l + w}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/>`);
    parts.push(`<text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end" fill="#64748b">${v}</text>`);
  }
  parts.push(`<text transform="translate(14 ${pad.t + h / 2}) rotate(-90)" text-anchor="middle" fill="#334155" font-weight="700">Marks (out of 10)</text>`);

  // X labels
  attempts.forEach((n, i) => {
    parts.push(`<text x="${x(i)}" y="${pad.t + h + 18}" text-anchor="middle" fill="#334155">Attempt ${n}</text>`);
  });
  parts.push(`<line x1="${pad.l}" x2="${pad.l + w}" y1="${pad.t + h}" y2="${pad.t + h}" stroke="#94a3b8"/>`);

  // Lines
  [['r1', r1, 'Round 1'], ['r2', r2, 'Round 2']].forEach(([key, vals], li) => {
    const color = COLORS[key];
    let d = '';
    vals.forEach((v, i) => {
      if (v === null || v === undefined) return;
      d += `${d ? 'L' : 'M'}${x(i)},${y(v)} `;
    });
    if (d) parts.push(`<path d="${d.trim()}" fill="none" stroke="${color}" stroke-width="2.5"/>`);
    vals.forEach((v, i) => {
      if (v === null || v === undefined) return;
      parts.push(`<circle cx="${x(i)}" cy="${y(v)}" r="4.5" fill="${color}"/>`);
      parts.push(`<text x="${x(i)}" y="${y(v) - 9}" text-anchor="middle" fill="${color}" font-weight="700">${v}</text>`);
    });
  });

  // Legend
  [['r1', 'Round 1'], ['r2', 'Round 2']].forEach(([key, label], i) => {
    const lx = pad.l + i * 110;
    parts.push(`<rect x="${lx}" y="10" width="14" height="4" fill="${COLORS[key]}"/>`);
    parts.push(`<text x="${lx + 20}" y="15" fill="#334155" font-weight="600">${label}</text>`);
  });

  parts.push(`<text x="${pad.l + w / 2}" y="${height - 8}" text-anchor="middle" fill="#334155" font-weight="700">Attempt number</text>`);
  parts.push('</svg>');
  return parts.join('');
}

// One startup's marks across all its attempts (R1 · A1, R1 · A2, R2 · A1 …), one line.
export function timelineChartSvg(timeline, { width = 560, height = 240 } = {}) {
  const pts = (timeline || []).filter(p => p && p.score !== null && p.score !== undefined);
  const pad = { l: 46, r: 20, t: 30, b: 44 };
  const w = width - pad.l - pad.r;
  const h = height - pad.t - pad.b;
  const open = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="100%" role="img" aria-label="Marks across attempts" style="font-family:Segoe UI,Arial,sans-serif;font-size:11px">`;
  if (!pts.length) {
    return `${open}<text x="${width / 2}" y="${height / 2}" text-anchor="middle" fill="#64748b" font-size="13">No marks yet</text></svg>`;
  }
  const x = (i) => pad.l + (pts.length === 1 ? w / 2 : (i * w) / (pts.length - 1));
  const y = (v) => pad.t + h - (Math.max(0, Math.min(10, v)) / 10) * h;
  const parts = [open];
  for (let v = 0; v <= 10; v += 2) {
    parts.push(`<line x1="${pad.l}" x2="${pad.l + w}" y1="${y(v)}" y2="${y(v)}" stroke="#e2e8f0"/>`);
    parts.push(`<text x="${pad.l - 8}" y="${y(v) + 4}" text-anchor="end" fill="#64748b">${v}</text>`);
  }
  parts.push(`<text transform="translate(12 ${pad.t + h / 2}) rotate(-90)" text-anchor="middle" fill="#334155" font-weight="700">Marks / 10</text>`);
  parts.push(`<line x1="${pad.l}" x2="${pad.l + w}" y1="${pad.t + h}" y2="${pad.t + h}" stroke="#94a3b8"/>`);
  parts.push(`<path d="${pts.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.score)}`).join(' ')}" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/>`);
  pts.forEach((p, i) => {
    const color = COLORS[p.round === 2 ? 'r2' : 'r1'];
    parts.push(`<text x="${x(i)}" y="${pad.t + h + 18}" text-anchor="middle" fill="#334155">${p.label}</text>`);
    parts.push(`<circle cx="${x(i)}" cy="${y(p.score)}" r="5" fill="${color}"/>`);
    parts.push(`<text x="${x(i)}" y="${y(p.score) - 10}" text-anchor="middle" fill="${color}" font-weight="700">${p.score}</text>`);
  });
  [['r1', 'Round 1'], ['r2', 'Round 2']].forEach(([key, label], i) => {
    const lx = pad.l + i * 100;
    parts.push(`<rect x="${lx}" y="9" width="10" height="10" rx="5" fill="${COLORS[key]}"/>`);
    parts.push(`<text x="${lx + 16}" y="18" fill="#334155" font-weight="600">${label}</text>`);
  });
  parts.push('</svg>');
  return parts.join('');
}
