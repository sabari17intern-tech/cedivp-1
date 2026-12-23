// Pure helpers for the Reports page, graph and exports.
import { stageIndex } from './utils.js';

export const EVALUATORS = [
  { key: 'r1', round: 1, name: 'Arun Kumar R' },
  { key: 'r2', round: 2, name: 'Sakthivel S' }
];

const PLACEHOLDER_IDEA = /^\s*student grant proposal\s*$/i;

const num = (v) => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Number(v));

// "Sakthivel S (Reviewer)" → "Sakthivel S"; unknown names are kept as written.
const normalizeEvaluator = (by, fallback) => {
  const s = String(by || '').trim();
  if (!s) return fallback;
  const hit = EVALUATORS.find(e => s.toLowerCase().startsWith(e.name.toLowerCase()));
  return hit ? hit.name : s;
};

// Every real evaluation attempt of an application, Round 1 first.
// score is a number when marks were given, or null when only a decision was recorded
// (e.g. gate check passed). Pending placeholders with nothing filled in are left out.
export function appAttempts(app) {
  const out = [];
  EVALUATORS.forEach(({ key, round, name }) => {
    const rd = app?.rounds?.[key];
    if (!rd) return;
    const list = Array.isArray(rd.attempts) && rd.attempts.length ? rd.attempts : [rd];
    list.forEach((a, idx) => {
      const marks = a.marks && typeof a.marks === 'object' ? Object.values(a.marks) : [];
      const s10 = num(a.scoreOutOf10);
      const total = num(a.total);
      const anyMark = marks.some(v => Number(v) > 0) || (s10 || 0) > 0 || (total || 0) > 0;
      const outcome = String(a.outcome || a.status || '').toLowerCase();
      const decided = ['selected', 'rejected'].includes(outcome) || typeof a.passed === 'boolean';
      if (!anyMark && !decided) return;
      let score = null;
      if (anyMark) score = s10 ?? (total !== null ? total / 10 : null);
      else if (marks.length) score = 0; // marks entered, all zero, with a decision
      out.push({
        round,
        attemptNumber: a.attemptNumber || idx + 1,
        score,
        by: normalizeEvaluator(a.by || rd.by, name),
        date: String(a.date || rd.date || '').slice(0, 10),
        outcome: String(a.outcome || (typeof a.passed === 'boolean' ? (a.passed ? 'passed' : 'not passed') : ''))
      });
    });
  });
  return out;
}

export const isEvaluated = (app) => appAttempts(app).length > 0;

export function isFunded(app) {
  if (!app) return false;
  if (app.grant?.approved === true) return true;
  if (app.grant?.sanctionLetterNo) return true;
  if (Number(app.grant?.approvedAmount || 0) > 0) return true;
  return stageIndex(app.stage) >= stageIndex('approval');
}

// Attempts that carry marks (decision-only attempts have no point on a graph).
export const scoredAttempts = (app) => appAttempts(app).filter(x => x.score !== null);

// A graph is only worth drawing when there are at least two marks to compare.
export const hasAttemptGraph = (app) => scoredAttempts(app).length >= 2;

// One startup's marks in order: Round 1 attempts, then Round 2.
export const attemptTimeline = (app) =>
  scoredAttempts(app).map(x => ({ label: `R${x.round} · A${x.attemptNumber}`, round: x.round, score: x.score }));

export function displayIdea(app) {
  const n = String(app?.ideaName || '').trim();
  return n && !PLACEHOLDER_IDEA.test(n) ? n : '';
}

export function filterByEvaluator(apps, evaluator) {
  if (!evaluator || evaluator === 'all') return apps;
  return apps.filter(a => appAttempts(a).some(x => x.by === evaluator));
}

export function attemptSeries(apps, evaluator = 'all') {
  const sums = { 1: {}, 2: {} };
  let max = 0;
  apps.forEach(app => appAttempts(app).forEach(x => {
    if (x.score === null) return;
    if (evaluator !== 'all' && x.by !== evaluator) return;
    const bucket = sums[x.round][x.attemptNumber] || (sums[x.round][x.attemptNumber] = { s: 0, n: 0 });
    bucket.s += x.score; bucket.n += 1;
    max = Math.max(max, x.attemptNumber);
  }));
  const attempts = Array.from({ length: max }, (_, i) => i + 1);
  const avg = (r) => attempts.map(n => sums[r][n] ? Math.round((sums[r][n].s / sums[r][n].n) * 10) / 10 : null);
  return { attempts, r1: avg(1), r2: avg(2) };
}
