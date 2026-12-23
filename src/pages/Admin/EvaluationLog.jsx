import React, { useMemo, useState } from 'react';
import * as XLSX from 'xlsx';
import { getRoundAttempts } from '../../services/dbStore';
import { fmtDate } from '../../services/utils';
import { displayIdea } from '../../services/reportUtils';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

const monthKeyOf = (date) => {
  const m = String(date || '').match(/^(\d{4})-(\d{2})/);
  return m ? `${m[1]}-${m[2]}` : '';
};
const monthLabel = (key) => {
  if (!key) return 'Undated';
  const [y, m] = key.split('-');
  return `${MONTHS[Number(m) - 1] || m} ${y}`;
};

const selectStyle = { padding: '6px 10px', borderRadius: '6px', border: '1px solid var(--slate-300)', fontSize: '12.5px', background: '#fff' };
const labelStyle = { fontSize: '11.5px', color: 'var(--slate-500)', fontWeight: 700, display: 'flex', flexDirection: 'column', gap: '3px' };

const outcomeBadge = (o) => {
  const v = String(o || 'pending').toLowerCase();
  const map = { selected: ['#dcfce7', '#166534'], rejected: ['#fee2e2', '#991b1b'], hold: ['#fef3c7', '#92400e'], pending: ['#f1f5f9', '#475569'] };
  const [bg, fg] = map[v] || map.pending;
  return <span style={{ background: bg, color: fg, padding: '2px 8px', borderRadius: '99px', fontSize: '11.5px', fontWeight: 700, textTransform: 'capitalize' }}>{v}</span>;
};

const EvaluationLog = ({ applications }) => {
  const [month, setMonth] = useState('all');
  const [evaluator, setEvaluator] = useState('all');
  const [round, setRound] = useState('all');
  const [attempt, setAttempt] = useState('all');
  const [outcome, setOutcome] = useState('all');

  // One row per attempt, for every student and both rounds
  const rows = useMemo(() => {
    const out = [];
    applications.forEach(app => {
      [['r1', 1], ['r2', 2]].forEach(([key, num]) => {
        const data = app.rounds?.[key];
        if (!data) return;
        const attempts = getRoundAttempts(data);
        attempts.forEach(att => {
          const date = String(att.date || '').slice(0, 10);
          out.push({
            appId: app.applicationId,
            name: app.applicantName || '—',
            college: app.college || '—',
            idea: displayIdea(app) || '—',
            round: num,
            attempt: att.attemptNumber,
            totalAttempts: attempts.length,
            date,
            monthKey: monthKeyOf(date),
            evaluator: att.by || 'Not recorded',
            score: Number(att.scoreOutOf10) || 0,
            total: Number(att.total) || 0,
            outcome: String(att.outcome || 'pending').toLowerCase(),
            remarks: att.remarks || ''
          });
        });
      });
    });
    return out.sort((a, b) => (b.date || '').localeCompare(a.date || '') || a.name.localeCompare(b.name));
  }, [applications]);

  const months = useMemo(() => Array.from(new Set(rows.map(r => r.monthKey))).sort().reverse(), [rows]);
  const evaluators = useMemo(() => Array.from(new Set(rows.map(r => r.evaluator))).sort(), [rows]);
  const maxAttempt = useMemo(() => rows.reduce((m, r) => Math.max(m, r.attempt), 1), [rows]);

  const filtered = useMemo(() => rows.filter(r =>
    (month === 'all' || r.monthKey === month) &&
    (evaluator === 'all' || r.evaluator === evaluator) &&
    (round === 'all' || String(r.round) === round) &&
    (attempt === 'all' || String(r.attempt) === attempt) &&
    (outcome === 'all' || r.outcome === outcome)
  ), [rows, month, evaluator, round, attempt, outcome]);

  // Month-wise and evaluator-wise summaries of what is currently filtered
  const summarise = (keyFn) => {
    const map = new Map();
    filtered.forEach(r => {
      const k = keyFn(r);
      const e = map.get(k) || { count: 0, sum: 0, first: 0, repeat: 0, selected: 0 };
      e.count++; e.sum += r.score;
      if (r.attempt === 1) e.first++; else e.repeat++;
      if (r.outcome === 'selected') e.selected++;
      map.set(k, e);
    });
    return Array.from(map.entries());
  };
  const byMonth = useMemo(() => summarise(r => r.monthKey).sort((a, b) => b[0].localeCompare(a[0])), [filtered]);
  const byEvaluator = useMemo(() => summarise(r => r.evaluator).sort((a, b) => b[1].count - a[1].count), [filtered]);

  const reset = () => { setMonth('all'); setEvaluator('all'); setRound('all'); setAttempt('all'); setOutcome('all'); };

  const exportExcel = () => {
    const data = filtered.map(r => ({
      'Month': monthLabel(r.monthKey),
      'Date': r.date || '',
      'Grant ID': r.appId,
      'Student': r.name,
      'College': r.college,
      'Project': r.idea,
      'Round': `Round ${r.round}`,
      'Attempt': `Attempt ${r.attempt} of ${r.totalAttempts}`,
      'Evaluator': r.evaluator,
      'Total Marks': r.total,
      'Score (/10)': r.score,
      'Outcome': r.outcome,
      'Remarks': r.remarks
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Evaluation Log');
    XLSX.writeFile(wb, 'ced-evaluation-log.xlsx');
  };

  const SummaryTable = ({ title, entries, keyLabel }) => (
    <div style={{ flex: 1, minWidth: 'min(300px, 100%)', border: '1px solid var(--slate-200)', borderRadius: '8px', overflow: 'hidden' }}>
      <div style={{ background: 'var(--slate-50)', padding: '8px 12px', fontWeight: 700, fontSize: '12.5px', color: 'var(--navy-900)' }}>{title}</div>
      <table className="data-table" style={{ margin: 0 }}>
        <thead><tr><th>{keyLabel}</th><th style={{ textAlign: 'center' }}>Evaluations</th><th style={{ textAlign: 'center' }}>Attempt 1</th><th style={{ textAlign: 'center' }}>Re-attempts</th><th style={{ textAlign: 'center' }}>Avg /10</th><th style={{ textAlign: 'center' }}>Selected</th></tr></thead>
        <tbody>
          {entries.length === 0 ? (
            <tr><td colSpan={6} style={{ textAlign: 'center', color: 'var(--slate-400)', padding: '14px' }}>No data</td></tr>
          ) : entries.map(([k, e]) => (
            <tr key={k}>
              <td style={{ fontWeight: 600 }}>{keyLabel === 'Month' ? monthLabel(k) : k}</td>
              <td style={{ textAlign: 'center' }}>{e.count}</td>
              <td style={{ textAlign: 'center' }}>{e.first}</td>
              <td style={{ textAlign: 'center' }}>{e.repeat}</td>
              <td style={{ textAlign: 'center' }}>{(e.sum / e.count).toFixed(1)}</td>
              <td style={{ textAlign: 'center' }}>{e.selected}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  return (
    <div className="table-card" style={{ marginBottom: '24px' }}>
      <div style={{ padding: '20px 22px 14px', borderBottom: '1px solid var(--slate-200)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start' }}>
          <div>
            <h3 style={{ fontSize: '17px', margin: '0 0 4px', color: 'var(--navy-900)' }}>Detailed Evaluation Log</h3>
            <div style={{ fontSize: '12.5px', color: 'var(--slate-500)' }}>
              Every evaluation attempt, by month, evaluator, round and attempt number ({filtered.length} of {rows.length} shown).
            </div>
          </div>
          <button className="btn btn-secondary btn-sm" onClick={exportExcel} disabled={!filtered.length}>Export this log (.xlsx)</button>
        </div>

        <div style={{ display: 'flex', gap: '14px', flexWrap: 'wrap', marginTop: '14px', alignItems: 'flex-end' }}>
          <label style={labelStyle}>Month
            <select style={selectStyle} value={month} onChange={e => setMonth(e.target.value)}>
              <option value="all">All months</option>
              {months.map(m => <option key={m || 'none'} value={m}>{monthLabel(m)}</option>)}
            </select>
          </label>
          <label style={labelStyle}>Evaluator
            <select style={selectStyle} value={evaluator} onChange={e => setEvaluator(e.target.value)}>
              <option value="all">All evaluators</option>
              {evaluators.map(ev => <option key={ev} value={ev}>{ev}</option>)}
            </select>
          </label>
          <label style={labelStyle}>Round
            <select style={selectStyle} value={round} onChange={e => setRound(e.target.value)}>
              <option value="all">Both rounds</option>
              <option value="1">Round 1</option>
              <option value="2">Round 2</option>
            </select>
          </label>
          <label style={labelStyle}>Attempt
            <select style={selectStyle} value={attempt} onChange={e => setAttempt(e.target.value)}>
              <option value="all">All attempts</option>
              {Array.from({ length: maxAttempt }, (_, i) => i + 1).map(n => <option key={n} value={n}>Attempt {n}</option>)}
            </select>
          </label>
          <label style={labelStyle}>Outcome
            <select style={selectStyle} value={outcome} onChange={e => setOutcome(e.target.value)}>
              <option value="all">All outcomes</option>
              <option value="selected">Selected</option>
              <option value="rejected">Rejected</option>
              <option value="hold">Hold</option>
              <option value="pending">Pending</option>
            </select>
          </label>
          <button className="btn btn-ghost btn-sm" onClick={reset}>Reset filters</button>
        </div>
      </div>

      <div style={{ display: 'flex', gap: '16px', flexWrap: 'wrap', padding: '16px 22px' }}>
        <SummaryTable title="Month-wise summary" entries={byMonth} keyLabel="Month" />
        <SummaryTable title="Evaluator-wise summary" entries={byEvaluator} keyLabel="Evaluator" />
      </div>

      <div className="tbl-scroll" style={{ maxHeight: '460px', overflowY: 'auto' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Month</th><th>Date</th><th>Grant ID</th><th>Student</th>
              <th style={{ textAlign: 'center' }}>Round</th><th style={{ textAlign: 'center' }}>Attempt</th>
              <th>Evaluator</th><th style={{ textAlign: 'center' }}>Score</th><th>Outcome</th><th>Remarks</th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr><td colSpan={10} style={{ padding: '30px', textAlign: 'center', color: 'var(--slate-400)' }}>No evaluations match these filters.</td></tr>
            ) : filtered.map((r, i) => (
              <tr key={`${r.appId}-${r.round}-${r.attempt}-${i}`}>
                <td style={{ fontWeight: 600 }}>{monthLabel(r.monthKey)}</td>
                <td>{r.date ? fmtDate(r.date) : '—'}</td>
                <td style={{ fontFamily: 'var(--font-mono)', fontSize: '12px' }}>{r.appId}</td>
                <td>
                  <div style={{ fontWeight: 600 }}>{r.name}</div>
                  <div style={{ fontSize: '11.5px', color: 'var(--slate-500)' }}>{r.college}</div>
                </td>
                <td style={{ textAlign: 'center' }}>R{r.round}</td>
                <td style={{ textAlign: 'center' }}>
                  <span style={{ fontWeight: 700 }}>#{r.attempt}</span>
                  <span style={{ color: 'var(--slate-400)', fontSize: '11.5px' }}> of {r.totalAttempts}</span>
                </td>
                <td>{r.evaluator}</td>
                <td style={{ textAlign: 'center', fontWeight: 700 }}>{r.score}/10</td>
                <td>{outcomeBadge(r.outcome)}</td>
                <td style={{ maxWidth: '260px', fontSize: '12px', color: 'var(--slate-600)' }}>{r.remarks || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default EvaluationLog;
