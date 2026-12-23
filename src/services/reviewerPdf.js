// Reviewer Activity → PDF: every evaluation one reviewer did, with all attempts, marks, outcome and remarks.
// Opens a print window; the browser's "Save as PDF" makes the file (same as the other app reports).
import { displayIdea } from './reportUtils.js';
import { stageLabel } from './utils.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const attemptsOf = (app, roundKey) => {
  const rd = app?.rounds?.[roundKey];
  if (!rd) return [];
  return Array.isArray(rd.attempts) && rd.attempts.length ? rd.attempts : [rd];
};

const fmt = (d) => {
  const s = String(d || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return '—';
  const [y, m, day] = s.split('-');
  return `${day} ${['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][Number(m) - 1]} ${y}`;
};

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const monthOf = (d) => { const m = String(d || '').slice(0, 7); return /^\d{4}-\d{2}$/.test(m) ? m : ''; };

export const monthLabel = (m) => {
  if (!m || m === 'all') return 'All months';
  const [y, mm] = m.split('-');
  return `${MONTHS[Number(mm) - 1]} ${y}`;
};

// Months ('YYYY-MM') in which any listed evaluation attempt happened, newest first.
export function evalMonths(rows) {
  const set = new Set();
  (rows || []).forEach(r => attemptsOf(r.app, r.roundKey).forEach(t => { const m = monthOf(t.date); if (m) set.add(m); }));
  return [...set].sort().reverse();
}

// Startups that had at least one attempt in the month ('all' keeps everything).
export function filterRowsByMonth(rows, month) {
  if (!month || month === 'all') return rows || [];
  return (rows || []).filter(r => attemptsOf(r.app, r.roundKey).some(t => monthOf(t.date) === month));
}

const score = (t) => (t.scoreOutOf10 ?? (t.total != null ? Math.round(Number(t.total)) / 10 : null));

export function reviewerActivityHtml(reviewerName, rows, { filterLabel = 'All outcomes', title = 'Reviewer Activity', month = 'all' } = {}) {
  const list = rows || [];
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const count = (o) => list.filter(r => r.outcome === o).length;

  const body = list.map((r, i) => {
    const atts = attemptsOf(r.app, r.roundKey).filter(t => month === 'all' || monthOf(t.date) === month);
    const marks = atts.map((t, k) => {
      const s = score(t);
      return `<div>A${t.attemptNumber || k + 1}: ${s == null ? '–' : esc(s)}/10 · ${esc(t.outcome || t.status || 'pending')} · ${fmt(t.date)}</div>`;
    }).join('');
    const remarks = atts.filter(t => t.remarks).map((t, k) => `<div><b>A${t.attemptNumber || k + 1}:</b> ${esc(t.remarks)}</div>`).join('') || '<span class="mut">—</span>';
    return `<tr>
      <td>${i + 1}</td>
      <td class="nw">${esc(r.app.applicationId)}</td>
      <td><b>${esc(r.app.applicantName)}</b>${displayIdea(r.app) ? `<br><span class="mut">${esc(displayIdea(r.app))}</span>` : ''}</td>
      <td class="nw">${esc(r.roundLabel || '')}</td>
      <td class="nw">${marks || '—'}</td>
      <td>${esc(String(r.outcome || 'pending').toUpperCase())}</td>
      <td>${esc(stageLabel(r.app.stage))}</td>
      <td>${remarks}</td>
    </tr>`;
  }).join('');

  return `<!DOCTYPE html><html><head><meta charset="utf-8" />
    <title>${esc(title)} — ${esc(reviewerName)}${month !== 'all' ? ' — ' + esc(monthLabel(month)) : ''} - CED Anna University</title>
    <style>
      @page { size: A4 landscape; margin: 12mm; }
      body { font-family: "Segoe UI", Arial, sans-serif; margin: 0; color: #0f172a; font-size: 11px; }
      .head { border-bottom: 2.5px solid #0A2240; padding-bottom: 8px; margin-bottom: 12px; }
      .org { font-size: 15px; font-weight: 800; color: #0A2240; text-transform: uppercase; }
      h1 { font-size: 15px; margin: 6px 0 2px; } .mut { color: #64748b; font-size: 10px; }
      .kpis { display: flex; gap: 10px; margin-bottom: 12px; flex-wrap: wrap; }
      .kpi { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 6px; padding: 6px 12px; }
      .kpi b { display: block; font-size: 15px; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #0A2240; color: #fff; text-align: left; padding: 6px 7px; font-size: 10px; }
      td { border-bottom: 1px solid #e2e8f0; padding: 6px 7px; vertical-align: top; }
      tr { page-break-inside: avoid; } .nw { white-space: nowrap; }
    </style></head><body>
    <div class="head"><div class="org">Centre for Entrepreneurship Development · Anna University</div>
      <h1>${esc(title)} — ${esc(reviewerName)}${month !== 'all' ? ' — ' + esc(monthLabel(month)) : ''}</h1>
      <div class="mut">Generated on ${today} · ${esc(monthLabel(month))} · ${esc(filterLabel)}</div></div>
    <div class="kpis">
      <div class="kpi"><b>${list.length}</b> Startups</div>
      <div class="kpi"><b>${count('selected')}</b> Selected</div>
      <div class="kpi"><b>${list.filter(r => !['selected', 'rejected'].includes(r.outcome)).length}</b> Pending / re-attempt</div>
      <div class="kpi"><b>${count('rejected')}</b> Rejected</div>
    </div>
    ${list.length ? `<table><thead><tr><th>#</th><th>Grant ID</th><th>Founder</th><th>Round</th><th>Marks by attempt</th><th>Outcome</th><th>Stage</th><th>Remarks</th></tr></thead>
    <tbody>${body}</tbody></table>` : '<p class="mut">No evaluations to show.</p>'}
    <script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };</script>
    </body></html>`;
}

export function printReviewerActivity(reviewerName, rows, opts) {
  const win = window.open('', '_blank');
  if (!win) return false;
  win.document.open();
  win.document.write(reviewerActivityHtml(reviewerName, rows, opts));
  win.document.close();
  return true;
}
