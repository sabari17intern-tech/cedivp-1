import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import AttemptsChart from '../../components/common/AttemptsChart';
import { exportReportExcel, reportWorkbookBase64 } from '../../services/excelService';
import { printSummaryReport, printOnePageReports, printStudentEvaluationReport, printStudentReport } from '../../services/pdfService';
import { stageLabel, fmtDate, todayISO } from '../../services/utils';
import { EVALUATORS, appAttempts, isEvaluated, isFunded, displayIdea, filterByEvaluator, attemptSeries, hasAttemptGraph } from '../../services/reportUtils';
import { uploadToDrive, isDriveUrl, DRIVE_FOLDER_URL } from '../../services/driveService';
import EvaluationLog from './EvaluationLog';

const monthOf = (d) => String(d || '').slice(0, 7);
const dayOf = (d) => String(d || '').slice(0, 10);

const LEVELS = { summary: 'Summary', onepage: 'OnePage', detailed: 'Detailed' };

const ReportsView = () => {
  const { db, showToast, navigate } = useAuth();
  const applications = db.applications || [];
  const driveUrl = db.meta?.driveUploadUrl || '';

  const [scope, setScope] = useState('all');          // all | day | month | startup
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [monthBasis, setMonthBasis] = useState('any'); // any | reg | eval
  const [startupId, setStartupId] = useState('');
  const [startupQuery, setStartupQuery] = useState('');
  const [evaluator, setEvaluator] = useState('all');  // all | evaluator name
  const [funding, setFunding] = useState('all');      // all | funded | not_funded
  const [level, setLevel] = useState('summary');
  const [showLog, setShowLog] = useState(false);
  const [savingDrive, setSavingDrive] = useState(false);

  const evalDates = (a) => appAttempts(a).map(x => x.date).filter(Boolean);

  const availableMonths = useMemo(() => {
    const set = new Set();
    applications.forEach(a => {
      if (a.createdDate) set.add(monthOf(a.createdDate));
      evalDates(a).forEach(d => set.add(monthOf(d)));
    });
    return Array.from(set).filter(m => /^\d{4}-\d{2}$/.test(m)).sort().reverse();
  }, [applications]);

  const availableDays = useMemo(() => {
    const set = new Set();
    applications.forEach(a => {
      if (a.createdDate) set.add(dayOf(a.createdDate));
      evalDates(a).forEach(d => set.add(dayOf(d)));
    });
    return Array.from(set).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).sort().reverse();
  }, [applications]);

  const matchesPeriod = (a, cut, value) => {
    if (!value) return true;
    const reg = cut(a.createdDate) === value;
    const ev = evalDates(a).some(d => cut(d) === value);
    if (monthBasis === 'reg') return reg;
    if (monthBasis === 'eval') return ev;
    return reg || ev || cut(a.lastUpdated) === value || (a.history || []).some(h => cut(h.date) === value);
  };

  const startupMatches = useMemo(() => {
    const q = startupQuery.trim().toLowerCase();
    const list = q
      ? applications.filter(a => [a.applicantName, displayIdea(a), a.applicationId, a.phone, a.college].some(v => String(v || '').toLowerCase().includes(q)))
      : applications;
    // Evaluated founders first; the rest stay visible but cannot be picked.
    return [...list].sort((x, y) => Number(isEvaluated(y)) - Number(isEvaluated(x))).slice(0, 50);
  }, [applications, startupQuery]);

  // Startups in the chosen period / startup and funding, before the evaluator filter.
  const scopedAllEvaluators = useMemo(() => {
    let list = applications;
    if (scope === 'startup') list = applications.filter(a => a.applicationId === startupId);
    if (scope === 'month') list = applications.filter(a => matchesPeriod(a, monthOf, month));
    if (scope === 'day') list = applications.filter(a => matchesPeriod(a, dayOf, day));
    if (funding === 'funded') list = list.filter(isFunded);
    if (funding === 'not_funded') list = list.filter(a => !isFunded(a));
    return list;
  }, [applications, scope, month, day, monthBasis, startupId, funding]);
  const scoped = useMemo(() => filterByEvaluator(scopedAllEvaluators, evaluator), [scopedAllEvaluators, evaluator]);

  // Only evaluated startups can be reported / downloaded.
  const selectedApps = useMemo(() => scoped.filter(isEvaluated), [scoped]);
  const skipped = scoped.length - selectedApps.length;
  const fundedApps = selectedApps.filter(isFunded);
  const notFundedApps = selectedApps.filter(a => !isFunded(a));
  // Only startups with 2 or more marks get a graph; a single mark has nothing to compare.
  const graphApps = useMemo(() => selectedApps.filter(hasAttemptGraph), [selectedApps]);
  const series = useMemo(() => attemptSeries(graphApps, evaluator), [graphApps, evaluator]);

  const stats = useMemo(() => ({
    total: applications.length,
    evaluated: applications.filter(isEvaluated).length,
    funded: applications.filter(isFunded).length,
    notFunded: applications.filter(a => !isFunded(a)).length
  }), [applications]);

  // Who evaluated what: per evaluator, in the chosen period / funding (ignores the evaluator filter).
  const byEvaluator = useMemo(() => EVALUATORS.map(e => {
    const base = scopedAllEvaluators;
    const atts = [];
    base.forEach(a => appAttempts(a).forEach(x => { if (x.by === e.name) atts.push(x); }));
    const startups = new Set();
    base.forEach(a => { if (appAttempts(a).some(x => x.by === e.name)) startups.add(a.applicationId); });
    const scored = atts.filter(x => x.score !== null);
    const avg = scored.length ? Math.round((scored.reduce((s, x) => s + x.score, 0) / scored.length) * 10) / 10 : null;
    return { ...e, startups: startups.size, attempts: atts.length, avg };
  }), [scopedAllEvaluators]);

  const evaluatorLabel = evaluator === 'all' ? '' : ` · ${evaluator}`;
  const fundingLabel = funding === 'funded' ? ' · Funded' : funding === 'not_funded' ? ' · Not funded' : '';
  const scopeLabel = (scope === 'startup'
    ? (selectedApps[0] ? `${selectedApps[0].applicantName} (${selectedApps[0].applicationId})` : 'Startup')
    : scope === 'month' ? `Month ${month || '—'}` : scope === 'day' ? `Day ${day ? fmtDate(day) : '—'}` : 'All Startups') + evaluatorLabel + fundingLabel;

  const fileStem = () => {
    const base = scope === 'startup' ? (selectedApps[0]?.applicationId || 'startup') : scope === 'month' ? `Month-${month}` : scope === 'day' ? `Day-${day}` : 'All';
    const ev = evaluator === 'all' ? '' : '-' + evaluator.replace(/\W+/g, '');
    const fu = funding === 'all' ? '' : '-' + (funding === 'funded' ? 'Funded' : 'NotFunded');
    return `CED-${LEVELS[level]}-Report-${base}${ev}${fu}`;
  };

  const guard = () => {
    if (scope === 'month' && !month) { showToast('Pick a month first.', 'warning'); return false; }
    if (scope === 'day' && !day) { showToast('Pick a day first.', 'warning'); return false; }
    if (scope === 'startup' && !startupId) { showToast('Choose an evaluated startup first.', 'warning'); return false; }
    if (!selectedApps.length) { showToast('No evaluated startups match this selection.', 'warning'); return false; }
    return true;
  };

  const downloadExcel = () => {
    if (!guard()) return;
    const ok = exportReportExcel(selectedApps, `${fileStem()}.xlsx`, { level, evaluator });
    showToast(ok ? `Excel downloaded (${selectedApps.length} record${selectedApps.length > 1 ? 's' : ''}).` : 'Could not create the Excel file.', ok ? 'success' : 'error');
  };

  const downloadPdf = () => {
    if (!guard()) return;
    const title = `${level === 'detailed' ? 'Detailed' : level === 'onepage' ? 'One-Page' : 'Summary'} Report — ${scopeLabel}`;
    let ok;
    if (level === 'summary') ok = printSummaryReport(selectedApps, title, { evaluator });
    else if (level === 'onepage') ok = printOnePageReports(selectedApps, title);
    else if (scope === 'startup') { printStudentReport(selectedApps[0]); ok = true; }
    else ok = printStudentEvaluationReport(selectedApps, title);
    if (!ok) showToast('Could not open the print window. Please allow pop-ups for this site.', 'error');
    else showToast('Report opened — choose “Save as PDF” in the print dialog.', 'success');
  };

  const saveToDrive = async () => {
    if (!guard()) return;
    if (!isDriveUrl(driveUrl)) {
      showToast('Drive is not connected yet. Add the Drive upload link in Settings → Google Drive.', 'warning');
      return;
    }
    setSavingDrive(true);
    try {
      const out = await uploadToDrive(driveUrl, {
        name: `${fileStem()}-${todayISO()}.xlsx`,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        base64: reportWorkbookBase64(selectedApps, { level, evaluator })
      });
      showToast('Saved to the CED Drive folder.', 'success');
      if (out.url) window.open(out.url, '_blank', 'noopener');
    } catch (e) {
      showToast(e.message || 'Could not save to Drive.', 'error');
    } finally {
      setSavingDrive(false);
    }
  };

  const choice = (active) => ({
    flex: 1, minWidth: 'min(150px, 100%)', padding: '12px 14px', borderRadius: '10px', cursor: 'pointer', textAlign: 'left',
    border: active ? '2px solid var(--cyan-700)' : '1.5px solid var(--slate-200)',
    background: active ? 'var(--cyan-50, #ecfeff)' : '#fff', color: 'var(--navy-900)'
  });
  const chip = (active) => ({
    padding: '7px 14px', borderRadius: '999px', cursor: 'pointer', fontSize: '13px', fontWeight: active ? 800 : 600,
    border: active ? '2px solid var(--cyan-700)' : '1.5px solid var(--slate-200)',
    background: active ? 'var(--cyan-50, #ecfeff)' : '#fff', color: 'var(--navy-900)'
  });
  const stepTitle = { fontWeight: 800, fontSize: '13px', color: 'var(--navy-900)', margin: '0 0 10px' };
  const muted = { fontSize: '12px', color: 'var(--slate-500)' };

  const attemptsText = (a, round) => {
    const list = appAttempts(a).filter(x => x.round === round && (evaluator === 'all' || x.by === evaluator));
    return list.length ? list.map(x => `A${x.attemptNumber}: ${x.score === null ? (x.outcome || 'evaluated') : x.score + '/10'}`).join(' · ') : '—';
  };

  const previewTable = (title, list, tone) => (
    <div className="card" style={{ marginTop: '18px', overflow: 'hidden' }}>
      <div style={{ padding: '14px 20px', fontWeight: 800, fontSize: '14px', color: 'var(--navy-900)', borderBottom: '1px solid var(--slate-200)', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span style={{ width: 10, height: 10, borderRadius: 10, background: tone, display: 'inline-block' }} />
        {title} <span style={{ ...muted, fontWeight: 600 }}>({list.length}{list.length > 15 ? ', first 15 shown' : ''})</span>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table className="rv-table" style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
          <thead>
            <tr style={{ background: 'var(--slate-50)', textAlign: 'left' }}>
              {['Grant ID', 'Founder', 'Startup', 'Stage', 'Round 1', 'Round 2', 'Status'].map(h => (
                <th key={h} style={{ padding: '9px 12px', fontSize: '11.5px', color: 'var(--slate-600)' }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {list.slice(0, 15).map(a => (
              <tr key={a.applicationId} style={{ borderTop: '1px solid var(--slate-100)' }}>
                <td style={{ padding: '8px 12px', fontFamily: 'var(--font-mono)' }}>{a.applicationId}</td>
                <td style={{ padding: '8px 12px', fontWeight: 600 }}>{a.applicantName}</td>
                <td style={{ padding: '8px 12px' }}>{displayIdea(a) || '—'}</td>
                <td style={{ padding: '8px 12px' }}>{stageLabel(a.stage)}</td>
                <td style={{ padding: '8px 12px' }}>{attemptsText(a, 1)}</td>
                <td style={{ padding: '8px 12px' }}>{attemptsText(a, 2)}</td>
                <td style={{ padding: '8px 12px' }}>{String(a.status || '').toUpperCase()}</td>
              </tr>
            ))}
            {list.length === 0 && (
              <tr><td colSpan={7} style={{ padding: '16px', textAlign: 'center', color: 'var(--slate-500)' }}>None in this selection.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Reports</h1>
          <div className="desc">Choose startups, filter by evaluator and funding, then download. Only evaluated startups are included.</div>
        </div>
      </div>

      <div className="reports-stats-grid">
        {[
          ['Total applications', stats.total],
          ['Evaluated', stats.evaluated],
          ['Funded', stats.funded],
          ['Not funded', stats.notFunded]
        ].map(([label, value]) => (
          <div key={label} className="card" style={{ padding: '14px 18px' }}>
            <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--slate-500)', fontWeight: 700 }}>{label}</div>
            <div style={{ fontSize: 'clamp(16px, 4.6vw, 22px)', fontWeight: 800, color: 'var(--navy-900)', marginTop: '4px' }}>{value}</div>
          </div>
        ))}
      </div>

      <div className="card" style={{ padding: '22px 24px', marginTop: '18px' }}>
        {/* Step 1 */}
        <div style={{ marginBottom: '22px' }}>
          <h3 style={stepTitle}>1. Which startups?</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" style={choice(scope === 'all')} onClick={() => setScope('all')}>
              <b>All startups</b><div style={muted}>Everyone evaluated so far</div>
            </button>
            <button type="button" style={choice(scope === 'day')} onClick={() => setScope('day')}>
              <b>One day</b><div style={muted}>Everything on a particular date</div>
            </button>
            <button type="button" style={choice(scope === 'month')} onClick={() => setScope('month')}>
              <b>One month</b><div style={muted}>Only a particular month</div>
            </button>
            <button type="button" style={choice(scope === 'startup')} onClick={() => setScope('startup')}>
              <b>One founder</b><div style={muted}>A single evaluated founder</div>
            </button>
          </div>

          {scope === 'day' && (
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '12px' }}>
              <input type="date" value={day} onChange={e => setDay(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1.5px solid var(--slate-300)', fontSize: '13.5px' }} />
              <select value={monthBasis} onChange={e => setMonthBasis(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1.5px solid var(--slate-300)', fontSize: '13px' }}>
                <option value="any">Any activity that day</option>
                <option value="reg">Registered that day</option>
                <option value="eval">Pitched / evaluated that day</option>
              </select>
              <button type="button" className="btn btn-secondary btn-xs" onClick={() => setDay(todayISO())}>Today</button>
              {availableDays.slice(0, 5).map(d => (
                <button key={d} type="button" className="btn btn-secondary btn-xs" onClick={() => setDay(d)}
                  style={{ fontWeight: day === d ? 800 : 600 }}>{fmtDate(d)}</button>
              ))}
            </div>
          )}

          {scope === 'month' && (
            <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center', marginTop: '12px' }}>
              <input type="month" value={month} onChange={e => setMonth(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1.5px solid var(--slate-300)', fontSize: '13.5px' }} />
              <select value={monthBasis} onChange={e => setMonthBasis(e.target.value)}
                style={{ padding: '8px 12px', borderRadius: '8px', border: '1.5px solid var(--slate-300)', fontSize: '13px' }}>
                <option value="any">Any activity in the month</option>
                <option value="reg">Registered in the month</option>
                <option value="eval">Evaluated in the month</option>
              </select>
              {availableMonths.slice(0, 6).map(m => (
                <button key={m} type="button" className="btn btn-secondary btn-xs" onClick={() => setMonth(m)}
                  style={{ fontWeight: month === m ? 800 : 600 }}>{m}</button>
              ))}
            </div>
          )}

          {scope === 'startup' && (
            <div style={{ marginTop: '12px' }}>
              <input type="text" placeholder="Search by founder name, phone or Grant ID…" value={startupQuery}
                onChange={e => setStartupQuery(e.target.value)}
                style={{ width: '100%', maxWidth: '420px', padding: '9px 12px', borderRadius: '8px', border: '1.5px solid var(--slate-300)', fontSize: '13.5px' }} />
              <div style={{ maxHeight: '190px', overflowY: 'auto', marginTop: '8px', border: '1px solid var(--slate-200)', borderRadius: '8px', maxWidth: '520px' }}>
                {startupMatches.length === 0 && <div style={{ padding: '12px', color: 'var(--slate-500)', fontSize: '13px' }}>No founder found.</div>}
                {startupMatches.map(a => {
                  const ok = isEvaluated(a);
                  const active = startupId === a.applicationId;
                  return (
                    <div key={a.applicationId}
                      onClick={() => ok && setStartupId(a.applicationId)}
                      title={ok ? '' : 'Not evaluated yet — no report available'}
                      style={{ padding: '8px 12px', cursor: ok ? 'pointer' : 'not-allowed', fontSize: '13px', borderBottom: '1px solid var(--slate-100)',
                        opacity: ok ? 1 : 0.45, background: active ? 'var(--cyan-50, #ecfeff)' : '#fff', fontWeight: active ? 700 : 500 }}>
                      {a.applicantName} <span style={{ color: 'var(--slate-500)' }}>· {a.applicationId}{ok ? '' : ' · not evaluated yet'}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Step 2 */}
        <div style={{ marginBottom: '22px' }}>
          <h3 style={stepTitle}>2. Evaluated by</h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button type="button" style={chip(evaluator === 'all')} onClick={() => setEvaluator('all')}>Everyone</button>
            {EVALUATORS.map(e => (
              <button key={e.name} type="button" style={chip(evaluator === e.name)} onClick={() => setEvaluator(e.name)}>
                {e.name} <span style={{ ...muted, fontWeight: 600 }}>· Round {e.round}</span>
              </button>
            ))}
          </div>
          <h3 style={{ ...stepTitle, marginTop: '16px' }}>Funding</h3>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            {[['all', 'Funded + Not funded'], ['funded', 'Funded only'], ['not_funded', 'Not funded only']].map(([k, label]) => (
              <button key={k} type="button" style={chip(funding === k)} onClick={() => setFunding(k)}>{label}</button>
            ))}
          </div>
        </div>

        {/* Step 3 */}
        <div style={{ marginBottom: '22px' }}>
          <h3 style={stepTitle}>3. How much detail?</h3>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button type="button" style={choice(level === 'summary')} onClick={() => setLevel('summary')}>
              <b>Main / Summary</b><div style={muted}>One line per founder, funded and not funded listed separately, with the graph</div>
            </button>
            <button type="button" style={choice(level === 'onepage')} onClick={() => setLevel('onepage')}>
              <b>One page per founder</b><div style={muted}>A single A4 page with all attempts, marks and graph (PDF)</div>
            </button>
            <button type="button" style={choice(level === 'detailed')} onClick={() => setLevel('detailed')}>
              <b>Detailed</b><div style={muted}>Every criterion mark for every attempt, remarks, evaluator</div>
            </button>
          </div>
        </div>

        {/* Step 4 */}
        <div>
          <h3 style={stepTitle}>4. Download</h3>
          <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
            <button type="button" className="btn btn-primary" onClick={downloadExcel} disabled={!selectedApps.length}><Icon name="download" /> Download Excel</button>
            <button type="button" className="btn btn-secondary" onClick={downloadPdf} disabled={!selectedApps.length}><Icon name="reports" /> Download PDF</button>
            <button type="button" className="btn btn-secondary" onClick={saveToDrive} disabled={!selectedApps.length || savingDrive}>
              <Icon name="upload" /> {savingDrive ? 'Saving…' : 'Save Excel to Drive'}
            </button>
            <span style={{ fontSize: '13px', color: 'var(--slate-600)' }}>
              <b>{selectedApps.length}</b> evaluated founder{selectedApps.length === 1 ? '' : 's'} · {scopeLabel} · {LEVELS[level]}
            </span>
          </div>
          {skipped > 0 && (
            <div style={{ ...muted, marginTop: '8px' }}>
              {skipped} startup{skipped === 1 ? '' : 's'} in this selection {skipped === 1 ? 'is' : 'are'} not evaluated yet and {skipped === 1 ? 'is' : 'are'} left out of the report.
            </div>
          )}
          <div style={{ ...muted, marginTop: '6px' }}>
            {isDriveUrl(driveUrl)
              ? <>Drive saves go to the <a href={DRIVE_FOLDER_URL} target="_blank" rel="noopener noreferrer">CED shared folder</a>.</>
              : <>Drive is not connected. <a href="#" onClick={(e) => { e.preventDefault(); navigate('settings'); }}>Set it up in Settings</a>.</>}
          </div>
        </div>
      </div>

      {/* Graph */}
      <div className="card" style={{ marginTop: '18px', padding: '18px 22px' }}>
        <h3 style={{ margin: '0 0 2px', fontSize: '15px', color: 'var(--navy-900)' }}>Marks by attempt</h3>
        <div style={{ ...muted, marginBottom: '10px' }}>
          Average marks (out of 10) for each attempt — Round 1 and Round 2 on the same graph · {graphApps.length} startup{graphApps.length === 1 ? '' : 's'} with 2 or more marks · {scopeLabel}
        </div>
        {graphApps.length ? (
          <AttemptsChart series={series} />
        ) : (
          <div style={{ padding: '28px', textAlign: 'center', color: 'var(--slate-500)', background: 'var(--slate-50)', borderRadius: '8px' }}>
            No graph — every startup in this selection has only one mark so far. A graph appears once a startup has 2 or more marks.
          </div>
        )}
      </div>

      {/* Who evaluated */}
      <div className="card" style={{ marginTop: '18px', padding: '18px 22px' }}>
        <h3 style={{ margin: '0 0 12px', fontSize: '15px', color: 'var(--navy-900)' }}>By evaluator</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '12px' }}>
          {byEvaluator.map(e => (
            <button key={e.name} type="button" onClick={() => setEvaluator(evaluator === e.name ? 'all' : e.name)}
              style={{ ...choice(evaluator === e.name), flex: 'unset' }}>
              <b>{e.name}</b> <span style={muted}>· Round {e.round}</span>
              <div style={{ display: 'flex', gap: '18px', marginTop: '8px', fontSize: '13px' }}>
                <div><div style={{ fontSize: '18px', fontWeight: 800 }}>{e.startups}</div><div style={muted}>founders</div></div>
                <div><div style={{ fontSize: '18px', fontWeight: 800 }}>{e.attempts}</div><div style={muted}>attempts</div></div>
                <div><div style={{ fontSize: '18px', fontWeight: 800 }}>{e.avg ?? '—'}</div><div style={muted}>avg /10</div></div>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* Preview, split by funding */}
      {funding !== 'not_funded' && previewTable('Funded', fundedApps, 'var(--success)')}
      {funding !== 'funded' && previewTable('Not funded', notFundedApps, 'var(--slate-400)')}

      <div style={{ marginTop: '18px' }}>
        <button type="button" className="btn btn-secondary btn-sm" onClick={() => setShowLog(v => !v)}>
          {showLog ? 'Hide' : 'Show'} evaluation activity log
        </button>
        {showLog && <div style={{ marginTop: '12px' }}><EvaluationLog applications={applications} /></div>}
      </div>
    </div>
  );
};

export default ReportsView;
