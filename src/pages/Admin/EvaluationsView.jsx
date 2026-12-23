import React, { useState, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { REVIEWERS, getRoundAttempts } from '../../services/dbStore';
import { stageLabel, fmtDate, cleanAppId } from '../../services/utils';
import PitchingMeetCard from './PitchingMeetCard';
import { displayIdea } from '../../services/reportUtils';

const EvaluationsView = () => {
  const { db, openModal, openDrawer } = useAuth();
  const applications = db.applications || [];

  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'multi_attempt' | 'r1_done' | 'r2_done' | 'pending'
  const [expandedId, setExpandedId] = useState(null);

  const evalApps = useMemo(() => {
    return applications.filter(a => a.stage === 'ced_evaluation' || (a.rounds && (a.rounds.r1 || a.rounds.r2)));
  }, [applications]);

  // Attempts metrics
  const metrics = useMemo(() => {
    let r1TotalAttempts = 0;
    let r2TotalAttempts = 0;
    let r1EvaluatedCount = 0;
    let r2EvaluatedCount = 0;
    let multiAttemptCount = 0;
    let selectedCount = 0;

    evalApps.forEach(a => {
      const r1Att = getRoundAttempts(a.rounds?.r1);
      const r2Att = getRoundAttempts(a.rounds?.r2);

      if (r1Att.length > 0) {
        r1EvaluatedCount++;
        r1TotalAttempts += r1Att.length;
      }
      if (r2Att.length > 0) {
        r2EvaluatedCount++;
        r2TotalAttempts += r2Att.length;
      }
      if (r1Att.length > 1 || r2Att.length > 1) {
        multiAttemptCount++;
      }
      if (a.rounds?.r2?.status === 'selected' || a.rounds?.r1?.status === 'selected' || a.status === 'selected') {
        selectedCount++;
      }
    });

    return {
      total: evalApps.length,
      r1EvaluatedCount,
      r1TotalAttempts,
      r2EvaluatedCount,
      r2TotalAttempts,
      multiAttemptCount,
      selectedCount
    };
  }, [evalApps]);

  // Filtered applications
  const filteredApps = useMemo(() => {
    return evalApps.filter(app => {
      const r1Att = getRoundAttempts(app.rounds?.r1);
      const r2Att = getRoundAttempts(app.rounds?.r2);

      if (search.trim()) {
        const q = search.trim().toLowerCase();
        const match =
          (app.applicationId && app.applicationId.toLowerCase().includes(q)) ||
          (app.applicantName && app.applicantName.toLowerCase().includes(q)) ||
          (app.ideaName && app.ideaName.toLowerCase().includes(q)) ||
          (app.college && app.college.toLowerCase().includes(q));
        if (!match) return false;
      }

      if (filter === 'multi_attempt') {
        return r1Att.length > 1 || r2Att.length > 1;
      }
      if (filter === 'r1_done') {
        return r1Att.length > 0;
      }
      if (filter === 'r2_done') {
        return r2Att.length > 0;
      }
      if (filter === 'pending') {
        return r1Att.length === 0 || r2Att.length === 0;
      }

      return true;
    });
  }, [evalApps, search, filter]);

  const toggleExpand = (appId) => {
    setExpandedId(prev => (prev === appId ? null : appId));
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Evaluations Engine & Reviewers</h1>
          <div className="desc">
            Two-round structured scoring system with student attempt tracking & evaluation history
          </div>
        </div>
      </div>

      <PitchingMeetCard />

      {/* ── KPI Stat Cards for Attempts ── */}
      <div className="stat-grid" style={{ marginBottom: '22px' }}>
        <div className="stat-card" style={{ borderLeft: '4px solid var(--navy-900)' }}>
          <div className="icn" style={{ background: 'var(--slate-100)', color: 'var(--navy-900)' }}>
            <Icon name="evaluations" />
          </div>
          <div className="val">{metrics.total}</div>
          <div className="lbl">Candidates for Evaluation</div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid var(--cyan-600)' }}>
          <div className="icn" style={{ background: 'var(--cyan-50)', color: 'var(--cyan-700)' }}>
            <Icon name="check" />
          </div>
          <div className="val">
            {metrics.r1EvaluatedCount}{' '}
            <span style={{ fontSize: '13px', fontWeight: 600, color: 'var(--cyan-700)' }}>
              ({metrics.r1TotalAttempts} attempts)
            </span>
          </div>
          <div className="lbl">Round 1 Evaluated (Arun Kumar R)</div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid #6366f1' }}>
          <div className="icn" style={{ background: '#e0e7ff', color: '#6366f1' }}>
            <Icon name="check" />
          </div>
          <div className="val">
            {metrics.r2EvaluatedCount}{' '}
            <span style={{ fontSize: '13px', fontWeight: 600, color: '#6366f1' }}>
              ({metrics.r2TotalAttempts} attempts)
            </span>
          </div>
          <div className="lbl">Round 2 Evaluated (Sakthivel S)</div>
        </div>

        <div className="stat-card" style={{ borderLeft: '4px solid var(--warning)' }}>
          <div className="icn" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <Icon name="clock" />
          </div>
          <div className="val">{metrics.multiAttemptCount}</div>
          <div className="lbl">Multiple / Re-attempted Candidates</div>
        </div>
      </div>

      {/* ── Reviewers Panel ── */}
      <div className="eval-reviewers-grid">
        {REVIEWERS.map(rev => (
          <div key={rev.key} className="card" style={{ padding: '20px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div className="avatar" style={{ width: '42px', height: '42px', fontSize: '15px' }}>
                {rev.name[0]}
              </div>
              <div>
                <h3 style={{ fontSize: '16px' }}>{rev.name}</h3>
                <div style={{ fontSize: '12.5px', color: 'var(--cyan-700)', fontWeight: 600 }}>
                  {rev.role} &middot; Round {rev.round} ({rev.mode})
                </div>
              </div>
            </div>
            <div style={{ marginTop: '14px', fontSize: '12.5px', color: 'var(--slate-600)' }}>
              Assigned to evaluate {rev.round === 1 ? 'Problem significance, innovation & technical feasibility' : 'Market potential, prototype readiness & business model'}.
            </div>
          </div>
        ))}
      </div>

      {/* ── Applications Evaluation & Attempts Table Card ── */}
      <div className="table-card" style={{ marginTop: '22px' }}>
        <div className="table-toolbar" style={{ flexWrap: 'wrap', gap: '12px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Applications for CED Evaluation ({filteredApps.length})</h3>
            <div style={{ fontSize: '12px', color: 'var(--slate-500)', marginTop: '2px' }}>
              Shows Round 1 & Round 2 attempt counts, detailed score breakdowns, and re-attempt controls.
            </div>
          </div>

          {/* Search & Filter Controls */}
          <div style={{ display: 'flex', gap: '10px', alignItems: 'center', flexWrap: 'wrap' }}>
            <div className="topbar-search" style={{ maxWidth: '280px' }}>
              <Icon name="search" size={14} />
              <input
                type="text"
                placeholder="Search candidates or ideas..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: `All (${evalApps.length})` },
                { id: 'multi_attempt', label: `Multi-Attempt (${metrics.multiAttemptCount})` },
                { id: 'r1_done', label: `R1 Done (${metrics.r1EvaluatedCount})` },
                { id: 'r2_done', label: `R2 Done (${metrics.r2EvaluatedCount})` },
                { id: 'pending', label: 'Pending' }
              ].map(tab => (
                <button
                  key={tab.id}
                  onClick={() => setFilter(tab.id)}
                  style={{
                    padding: '5px 11px',
                    borderRadius: '6px',
                    border: filter === tab.id ? '1px solid var(--navy-900)' : '1px solid var(--slate-200)',
                    background: filter === tab.id ? 'var(--navy-900)' : '#fff',
                    color: filter === tab.id ? '#fff' : 'var(--slate-700)',
                    fontSize: '11.5px',
                    fontWeight: 600,
                    cursor: 'pointer'
                  }}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="tbl-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}></th>
                <th>Grant ID</th>
                <th>Applicant Name</th>
                <th>Idea / Startup</th>
                <th style={{ minWidth: '170px' }}>Round 1 Evaluation & Attempts</th>
                <th style={{ minWidth: '170px' }}>Round 2 Evaluation & Attempts</th>
                <th>Stage</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredApps.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '32px', textAlign: 'center', color: 'var(--slate-400)' }}>
                    No applications match the search or filter.
                  </td>
                </tr>
              ) : (
                filteredApps.map(app => {
                  const r1 = app.rounds && app.rounds.r1;
                  const r2 = app.rounds && app.rounds.r2;

                  const r1Attempts = getRoundAttempts(r1);
                  const r2Attempts = getRoundAttempts(r2);

                  const isExpanded = expandedId === app.applicationId;
                  const hasMultipleAttempts = r1Attempts.length > 1 || r2Attempts.length > 1;

                  return (
                    <React.Fragment key={app.applicationId}>
                      <tr style={{ background: isExpanded ? '#f8fafc' : 'transparent' }}>
                        {/* Expand Toggle */}
                        <td style={{ textAlign: 'center' }}>
                          <button
                            type="button"
                            className="btn btn-ghost btn-xs"
                            onClick={() => toggleExpand(app.applicationId)}
                            title="Toggle attempt breakdown"
                            style={{ padding: '4px', color: 'var(--cyan-700)' }}
                          >
                            <Icon name={isExpanded ? 'chevronUp' : 'chevronDown'} size={14} />
                          </button>
                        </td>

                        {/* Grant ID */}
                        <td className="cell-id">
                          <span style={{ fontWeight: 700, color: 'var(--cyan-700)' }}>{cleanAppId(app.applicationId)}</span>
                          {app.batch && <div style={{ fontSize: '11px', color: 'var(--slate-400)' }}>{app.batch}</div>}
                        </td>

                        {/* Applicant Name */}
                        <td className="cell-strong">
                          <div>{app.applicantName}</div>
                          <div style={{ fontSize: '11px', color: 'var(--slate-500)', fontWeight: 400 }}>{app.college || '—'}</div>
                        </td>

                        {/* Idea / Startup */}
                        <td>
                          <div style={{ fontWeight: 600 }}>{displayIdea(app) || '—'}</div>
                          <div style={{ fontSize: '11px', color: 'var(--cyan-700)' }}>{app.sector || 'General'}</div>
                        </td>

                        {/* Round 1 Score & Attempts */}
                        <td>
                          {r1Attempts.length > 0 ? (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 800, fontSize: '13px', color: 'var(--navy-900)' }}>
                                  {r1?.scoreOutOf10 || r1Attempts[r1Attempts.length - 1].scoreOutOf10 || 0} / 10
                                </span>
                                <span
                                  className="badge"
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    background: r1Attempts.length > 1 ? '#eff6ff' : '#f1f5f9',
                                    color: r1Attempts.length > 1 ? '#1d4ed8' : '#475569',
                                    border: r1Attempts.length > 1 ? '1px solid #bfdbfe' : '1px solid #e2e8f0'
                                  }}
                                >
                                  {r1Attempts.length} {r1Attempts.length === 1 ? 'Attempt' : 'Attempts'}
                                </span>
                              </div>

                              {/* Progress of attempts if multiple */}
                              {r1Attempts.length > 1 && (
                                <div style={{ fontSize: '11px', color: 'var(--slate-500)', marginTop: '2px' }}>
                                  {r1Attempts.map(a => `Att #${a.attemptNumber}: ${a.scoreOutOf10}/10`).join(' → ')}
                                </div>
                              )}

                              <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                                <button
                                  className="btn btn-secondary btn-xs"
                                  onClick={() => openModal('scoreSheet', { app, round: 1, mode: 'new_attempt' })}
                                  title="Record a new attempt evaluation for Round 1"
                                  style={{ padding: '2px 7px', fontSize: '11px' }}
                                >
                                  + Attempt #{r1Attempts.length + 1}
                                </button>
                                <button
                                  className="btn btn-ghost btn-xs"
                                  onClick={() => openModal('scoreSheet', { app, round: 1, mode: 'edit_last' })}
                                  title="Edit last attempt evaluation"
                                  style={{ padding: '2px 6px', fontSize: '11px', color: 'var(--slate-600)' }}
                                >
                                  <Icon name="edit" size={11} /> Edit
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <span style={{ fontSize: '11px', color: 'var(--slate-400)', display: 'block', marginBottom: '4px' }}>
                                0 Attempts (Not Scored)
                              </span>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => openModal('scoreSheet', { app, round: 1, mode: 'new_attempt' })}
                              >
                                <Icon name="edit" size={12} /> Score R1 (Attempt 1)
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Round 2 Score & Attempts */}
                        <td>
                          {r2Attempts.length > 0 ? (
                            <div>
                              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                                <span style={{ fontWeight: 800, fontSize: '13px', color: 'var(--violet)' }}>
                                  {r2?.scoreOutOf10 || r2Attempts[r2Attempts.length - 1].scoreOutOf10 || 0} / 10
                                </span>
                                <span
                                  className="badge"
                                  style={{
                                    fontSize: '11px',
                                    fontWeight: 700,
                                    background: r2Attempts.length > 1 ? '#f5f3ff' : '#f1f5f9',
                                    color: r2Attempts.length > 1 ? '#6d28d9' : '#475569',
                                    border: r2Attempts.length > 1 ? '1px solid #ddd6fe' : '1px solid #e2e8f0'
                                  }}
                                >
                                  {r2Attempts.length} {r2Attempts.length === 1 ? 'Attempt' : 'Attempts'}
                                </span>
                              </div>

                              {/* Progress of attempts if multiple */}
                              {r2Attempts.length > 1 && (
                                <div style={{ fontSize: '11px', color: 'var(--slate-500)', marginTop: '2px' }}>
                                  {r2Attempts.map(a => `Att #${a.attemptNumber}: ${a.scoreOutOf10}/10`).join(' → ')}
                                </div>
                              )}

                              <div style={{ display: 'flex', gap: '6px', marginTop: '6px' }}>
                                <button
                                  className="btn btn-secondary btn-xs"
                                  onClick={() => openModal('scoreSheet', { app, round: 2, mode: 'new_attempt' })}
                                  title="Record a new attempt evaluation for Round 2"
                                  style={{ padding: '2px 7px', fontSize: '11px' }}
                                >
                                  + Attempt #{r2Attempts.length + 1}
                                </button>
                                <button
                                  className="btn btn-ghost btn-xs"
                                  onClick={() => openModal('scoreSheet', { app, round: 2, mode: 'edit_last' })}
                                  title="Edit last attempt evaluation"
                                  style={{ padding: '2px 6px', fontSize: '11px', color: 'var(--slate-600)' }}
                                >
                                  <Icon name="edit" size={11} /> Edit
                                </button>
                              </div>
                            </div>
                          ) : (
                            <div>
                              <span style={{ fontSize: '11px', color: 'var(--slate-400)', display: 'block', marginBottom: '4px' }}>
                                0 Attempts (Not Scored)
                              </span>
                              <button
                                className="btn btn-secondary btn-sm"
                                onClick={() => openModal('scoreSheet', { app, round: 2, mode: 'new_attempt' })}
                              >
                                <Icon name="edit" size={12} /> Score R2 (Attempt 1)
                              </button>
                            </div>
                          )}
                        </td>

                        {/* Stage */}
                        <td><span className="badge badge-info">{stageLabel(app.stage)}</span></td>

                        {/* Actions */}
                        <td>
                          <div style={{ display: 'flex', gap: '4px' }}>
                            <button
                              className="btn btn-ghost btn-sm"
                              onClick={() => toggleExpand(app.applicationId)}
                              title="View detailed attempt history"
                              style={{ padding: '4px 8px', fontSize: '11.5px', color: 'var(--cyan-700)' }}
                            >
                              <Icon name="evaluations" size={13} /> {isExpanded ? 'Hide' : 'Attempts'}
                            </button>
                            <button className="btn btn-ghost btn-sm" onClick={() => openDrawer(app.applicationId)}>
                              <Icon name="eye" size={13} /> Drawer
                            </button>
                          </div>
                        </td>
                      </tr>

                      {/* ── EXPANDED ATTEMPTS BREAKDOWN SUBROW ── */}
                      {isExpanded && (
                        <tr style={{ background: '#f8fafc' }}>
                          <td colSpan={8} style={{ padding: '16px 20px', borderTop: 'none' }}>
                            <div style={{ background: '#fff', border: '1.5px solid var(--cyan-600)', borderRadius: '10px', padding: '16px' }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', borderBottom: '1px solid var(--slate-200)', paddingBottom: '10px' }}>
                                <div>
                                  <h4 style={{ margin: 0, fontSize: '14px', color: 'var(--navy-900)' }}>
                                    Comprehensive Attempt History &mdash; {app.applicantName} (#{cleanAppId(app.applicationId)})
                                  </h4>
                                  <div style={{ fontSize: '12px', color: 'var(--slate-500)', marginTop: '2px' }}>
                                    Idea: <strong>{displayIdea(app) || '—'}</strong> &middot; Round 1: <strong>{r1Attempts.length} attempt{r1Attempts.length === 1 ? '' : 's'}</strong> &middot; Round 2: <strong>{r2Attempts.length} attempt{r2Attempts.length === 1 ? '' : 's'}</strong>
                                  </div>
                                </div>
                                <div style={{ display: 'flex', gap: '8px' }}>
                                  <button
                                    className="btn btn-secondary btn-xs"
                                    onClick={() => openModal('scoreSheet', { app, round: 1, mode: 'new_attempt' })}
                                  >
                                    + Add R1 Attempt
                                  </button>
                                  <button
                                    className="btn btn-secondary btn-xs"
                                    onClick={() => openModal('scoreSheet', { app, round: 2, mode: 'new_attempt' })}
                                  >
                                    + Add R2 Attempt
                                  </button>
                                </div>
                              </div>

                              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(240px, 100%), 1fr))', gap: '16px' }}>
                                {/* Round 1 Detailed Attempts Box */}
                                <div style={{ border: '1px solid var(--slate-200)', borderRadius: '8px', padding: '12px', background: '#fafafa' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <strong style={{ fontSize: '12.5px', color: 'var(--navy-900)' }}>
                                      Round 1: Screening &amp; Technical ({r1Attempts.length} Attempt{r1Attempts.length === 1 ? '' : 's'})
                                    </strong>
                                    <span style={{ fontSize: '11px', color: 'var(--slate-500)' }}>Evaluator: Arun Kumar R</span>
                                  </div>

                                  {r1Attempts.length === 0 ? (
                                    <div style={{ fontSize: '12px', color: 'var(--slate-400)', padding: '10px 0' }}>
                                      No attempts recorded for Round 1 yet.
                                    </div>
                                  ) : (
                                    <table style={{ width: '100%', fontSize: '11.5px', borderCollapse: 'collapse', background: '#fff', borderRadius: '6px', overflow: 'hidden' }}>
                                      <thead>
                                        <tr style={{ background: '#f1f5f9', textAlign: 'left', color: 'var(--slate-600)' }}>
                                          <th style={{ padding: '6px 8px' }}>Attempt</th>
                                          <th style={{ padding: '6px 8px' }}>Date</th>
                                          <th style={{ padding: '6px 8px' }}>Score</th>
                                          <th style={{ padding: '6px 8px' }}>Decision</th>
                                          <th style={{ padding: '6px 8px' }}>Remarks</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {r1Attempts.map((att, idx) => (
                                          <tr key={idx} style={{ borderBottom: '1px solid var(--slate-200)' }}>
                                            <td style={{ padding: '6px 8px', fontWeight: 700, color: 'var(--navy-900)' }}>
                                              Attempt #{att.attemptNumber || (idx + 1)}
                                            </td>
                                            <td style={{ padding: '6px 8px' }}>{fmtDate(att.date)}</td>
                                            <td style={{ padding: '6px 8px', fontWeight: 800, color: 'var(--cyan-700)' }}>
                                              {att.scoreOutOf10}/10 <span style={{ fontSize: '11px', color: 'var(--slate-400)' }}>({att.total || 0} pts)</span>
                                            </td>
                                            <td style={{ padding: '6px 8px' }}>
                                              <span className={`badge ${att.outcome === 'selected' ? 'badge-success' : att.outcome === 'rejected' ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '11px' }}>
                                                {att.outcome || 'Pending'}
                                              </span>
                                            </td>
                                            <td style={{ padding: '6px 8px', color: 'var(--slate-600)' }}>
                                              {att.remarks || '—'}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  )}
                                </div>

                                {/* Round 2 Detailed Attempts Box */}
                                <div style={{ border: '1px solid var(--slate-200)', borderRadius: '8px', padding: '12px', background: '#fafafa' }}>
                                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                                    <strong style={{ fontSize: '12.5px', color: 'var(--navy-900)' }}>
                                      Round 2: Commercial &amp; Prototype ({r2Attempts.length} Attempt{r2Attempts.length === 1 ? '' : 's'})
                                    </strong>
                                    <span style={{ fontSize: '11px', color: 'var(--slate-500)' }}>Evaluator: Sakthivel S</span>
                                  </div>

                                  {r2Attempts.length === 0 ? (
                                    <div style={{ fontSize: '12px', color: 'var(--slate-400)', padding: '10px 0' }}>
                                      No attempts recorded for Round 2 yet.
                                    </div>
                                  ) : (
                                    <table style={{ width: '100%', fontSize: '11.5px', borderCollapse: 'collapse', background: '#fff', borderRadius: '6px', overflow: 'hidden' }}>
                                      <thead>
                                        <tr style={{ background: '#f1f5f9', textAlign: 'left', color: 'var(--slate-600)' }}>
                                          <th style={{ padding: '6px 8px' }}>Attempt</th>
                                          <th style={{ padding: '6px 8px' }}>Date</th>
                                          <th style={{ padding: '6px 8px' }}>Score</th>
                                          <th style={{ padding: '6px 8px' }}>Decision</th>
                                          <th style={{ padding: '6px 8px' }}>Remarks</th>
                                        </tr>
                                      </thead>
                                      <tbody>
                                        {r2Attempts.map((att, idx) => (
                                          <tr key={idx} style={{ borderBottom: '1px solid var(--slate-200)' }}>
                                            <td style={{ padding: '6px 8px', fontWeight: 700, color: 'var(--navy-900)' }}>
                                              Attempt #{att.attemptNumber || (idx + 1)}
                                            </td>
                                            <td style={{ padding: '6px 8px' }}>{fmtDate(att.date)}</td>
                                            <td style={{ padding: '6px 8px', fontWeight: 800, color: 'var(--violet)' }}>
                                              {att.scoreOutOf10}/10 <span style={{ fontSize: '11px', color: 'var(--slate-400)' }}>({att.total || 0} pts)</span>
                                            </td>
                                            <td style={{ padding: '6px 8px' }}>
                                              <span className={`badge ${att.outcome === 'selected' ? 'badge-success' : att.outcome === 'rejected' ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '11px' }}>
                                                {att.outcome || 'Pending'}
                                              </span>
                                            </td>
                                            <td style={{ padding: '6px 8px', color: 'var(--slate-600)' }}>
                                              {att.remarks || '—'}
                                            </td>
                                          </tr>
                                        ))}
                                      </tbody>
                                    </table>
                                  )}
                                </div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default EvaluationsView;
