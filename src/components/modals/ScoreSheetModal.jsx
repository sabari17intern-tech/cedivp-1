import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../common/Icon';
import { ROUND_CRITERIA, ROUND2_CRITERIA, scoreTotalFor, scoreOutOf10For, getRoundAttempts } from '../../services/dbStore';
import { todayISO, stageLabel, stageIndex } from '../../services/utils';
import { displayIdea } from '../../services/reportUtils';

const ScoreSheetModal = () => {
  const { db, updateDb, modalParams, closeModal, showToast } = useAuth();
  const app = modalParams ? modalParams.app : null;
  const round = modalParams ? modalParams.round || 1 : 1;

  const criteria = round === 1 ? ROUND_CRITERIA : ROUND2_CRITERIA;
  const existingR = app && app.rounds ? (round === 1 ? app.rounds.r1 : app.rounds.r2) : null;
  const existingAttempts = getRoundAttempts(existingR);
  const hasExisting = existingAttempts.length > 0;

  // Mode: 'new_attempt' to log another evaluation attempt, or 'edit_last' to revise existing attempt
  const [attemptMode, setAttemptMode] = useState(
    modalParams && modalParams.mode ? modalParams.mode : (hasExisting ? 'new_attempt' : 'new_attempt')
  );

  const [marks, setMarks] = useState(() => {
    if (existingAttempts.length > 0) {
      return { ...existingAttempts[existingAttempts.length - 1].marks };
    }
    const initial = {};
    criteria.forEach(c => {
      c.sub.forEach(q => {
        initial[q.key] = q.options[0] ? q.options[0].value : 0;
      });
    });
    return initial;
  });

  const [remarks, setRemarks] = useState(existingAttempts.length ? existingAttempts[existingAttempts.length - 1].remarks || '' : '');
  const [outcome, setOutcome] = useState(existingR ? existingR.status || 'selected' : 'selected');
  const [showHistory, setShowHistory] = useState(hasExisting);

  if (!app) return null;

  const totalScore = scoreTotalFor(marks, criteria);
  const score10 = scoreOutOf10For(marks, criteria);

  const handleOptionSelect = (qKey, val) => {
    setMarks(prev => ({ ...prev, [qKey]: Number(val) }));
  };

  const currentAttemptNumber = attemptMode === 'new_attempt'
    ? existingAttempts.length + 1
    : (existingAttempts[existingAttempts.length - 1]?.attemptNumber || existingAttempts.length || 1);

  const handleSaveScore = () => {
    const attempt = {
      attemptNumber: currentAttemptNumber,
      date: todayISO(),
      marks,
      total: totalScore,
      scoreOutOf10: score10,
      outcome,
      remarks: remarks.trim(),
      by: round === 1 ? 'Arun Kumar R' : 'Sakthivel S'
    };

    let updatedAttempts;
    if (attemptMode === 'new_attempt' || !hasExisting) {
      updatedAttempts = [...existingAttempts, attempt];
    } else {
      updatedAttempts = [...existingAttempts.slice(0, -1), attempt];
    }

    const updatedApps = db.applications.map(a => {
      if (a.applicationId === app.applicationId) {
        const rounds = { ...(a.rounds || {}) };
        const roundKey = round === 1 ? 'r1' : 'r2';
        rounds[roundKey] = {
          ...(rounds[roundKey] || {}),
          attempts: updatedAttempts,
          status: outcome,
          scoreOutOf10: score10,
          total: totalScore,
          date: attempt.date,
          by: attempt.by,
          remarks: attempt.remarks,
          outcome
        };

        let newStage = a.stage;
        let newStatus = a.status;

        if (outcome === 'selected') {
          if (round === 1 && stageIndex(a.stage) < stageIndex('ced_evaluation')) {
            newStage = 'ced_evaluation';
          } else if (round === 2) {
            newStage = 'data_collection';
          }
          newStatus = 'selected';
        } else if (outcome === 'rejected') {
          newStatus = 'rejected';
        }

        const history = [
          ...(a.history || []),
          {
            date: todayISO(),
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            user: attempt.by,
            action: `Round ${round} (Attempt ${attempt.attemptNumber}) Scored: ${score10}/10`,
            from: stageLabel(a.stage),
            to: stageLabel(newStage),
            remarks: attempt.remarks || `Decision: ${outcome} (Attempt ${attempt.attemptNumber})`
          }
        ];

        return { ...a, rounds, stage: newStage, status: newStatus, history, lastUpdated: todayISO() };
      }
      return a;
    });

    const savedApp = updatedApps.find(a => a.applicationId === app.applicationId);
    updateDb({ ...db, applications: updatedApps }, { syncApp: savedApp, immediate: true });
    showToast(`Round ${round} (Attempt #${attempt.attemptNumber}) score saved (${score10}/10)`, 'success');
    closeModal();
  };

  return (
    <div>
      <div className="modal-head">
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          <h3 style={{ margin: 0 }}>CED Evaluation Voucher &mdash; Round {round}</h3>
          <span className="badge badge-info" style={{ fontSize: '11px' }}>
            Attempt #{currentAttemptNumber}
          </span>
        </div>
        <button className="x" onClick={closeModal}><Icon name="x" /></button>
      </div>

      <div className="modal-body" style={{ maxHeight: '75vh', overflowY: 'auto' }}>
        {/* Student & Score Banner */}
        <div style={{ background: 'var(--navy-900)', color: '#fff', padding: '14px', borderRadius: '8px', marginBottom: '16px', display: 'flex', justify: 'space-between', alignItems: 'center' }}>
          <div>
            <div style={{ fontSize: '15px', fontWeight: 700 }}>{app.applicantName}</div>
            <div style={{ fontSize: '12px', color: 'var(--cyan-300)' }}>{app.applicationId} {displayIdea(app) ? <> &middot; {displayIdea(app)}</> : null}</div>
            <div style={{ fontSize: '11.5px', color: '#94a3b8', marginTop: '2px' }}>
              Round {round} Total Attempts: <strong>{existingAttempts.length}</strong> {hasExisting && `(Current: Attempt #${currentAttemptNumber})`}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: '24px', fontWeight: 800, color: 'var(--cyan-400)' }}>{score10} <span style={{ fontSize: '14px', color: '#fff' }}>/ 10</span></div>
            <div style={{ fontSize: '11px', opacity: 0.8 }}>Total Marks: {totalScore}</div>
          </div>
        </div>

        {/* Attempt Mode Switcher & Existing Attempts History */}
        {hasExisting && (
          <div className="card" style={{ padding: '14px', marginBottom: '16px', background: '#f8fafc', border: '1.5px solid var(--cyan-600)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--navy-900)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <Icon name="evaluations" size={15} />
                Attempt Tracker &mdash; {existingAttempts.length} Attempt{existingAttempts.length > 1 ? 's' : ''} on Record
              </div>
              <button
                type="button"
                className="btn btn-ghost btn-xs"
                onClick={() => setShowHistory(prev => !prev)}
                style={{ fontSize: '11px', color: 'var(--cyan-700)', fontWeight: 700 }}
              >
                {showHistory ? 'Hide Attempt History ▲' : 'View Attempt History ▼'}
              </button>
            </div>

            {/* Mode Selector */}
            <div style={{ display: 'flex', gap: '10px', marginBottom: showHistory ? '12px' : '0' }}>
              <button
                type="button"
                onClick={() => setAttemptMode('new_attempt')}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: attemptMode === 'new_attempt' ? '2px solid var(--cyan-600)' : '1px solid var(--slate-300)',
                  background: attemptMode === 'new_attempt' ? 'var(--cyan-50)' : '#fff',
                  color: attemptMode === 'new_attempt' ? 'var(--cyan-800)' : 'var(--slate-700)',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                + Record New Attempt (Attempt #{existingAttempts.length + 1})
              </button>
              <button
                type="button"
                onClick={() => setAttemptMode('edit_last')}
                style={{
                  flex: 1,
                  padding: '8px 12px',
                  borderRadius: '6px',
                  border: attemptMode === 'edit_last' ? '2px solid var(--cyan-600)' : '1px solid var(--slate-300)',
                  background: attemptMode === 'edit_last' ? 'var(--cyan-50)' : '#fff',
                  color: attemptMode === 'edit_last' ? 'var(--cyan-800)' : 'var(--slate-700)',
                  fontWeight: 700,
                  fontSize: '12px',
                  cursor: 'pointer'
                }}
              >
                ✎ Update Current Attempt (Attempt #{existingAttempts[existingAttempts.length - 1]?.attemptNumber || existingAttempts.length})
              </button>
            </div>

            {/* Previous Attempts History List */}
            {showHistory && (
              <div style={{ marginTop: '10px', borderTop: '1px solid var(--slate-200)', paddingTop: '10px' }}>
                <div style={{ fontSize: '11px', textTransform: 'uppercase', fontWeight: 700, color: 'var(--slate-500)', marginBottom: '6px' }}>
                  Previous Attempt History:
                </div>
                <table style={{ width: '100%', fontSize: '11.5px', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ background: 'var(--slate-100)', color: 'var(--slate-600)', textAlign: 'left' }}>
                      <th style={{ padding: '4px 8px' }}>Attempt</th>
                      <th style={{ padding: '4px 8px' }}>Date</th>
                      <th style={{ padding: '4px 8px' }}>Evaluator</th>
                      <th style={{ padding: '4px 8px' }}>Score</th>
                      <th style={{ padding: '4px 8px' }}>Outcome</th>
                      <th style={{ padding: '4px 8px' }}>Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {existingAttempts.map((att, i) => (
                      <tr key={i} style={{ borderBottom: '1px solid var(--slate-200)' }}>
                        <td style={{ padding: '4px 8px', fontWeight: 700, color: 'var(--navy-900)' }}>Attempt #{att.attemptNumber || (i + 1)}</td>
                        <td style={{ padding: '4px 8px' }}>{att.date || '—'}</td>
                        <td style={{ padding: '4px 8px' }}>{att.by || '—'}</td>
                        <td style={{ padding: '4px 8px', fontWeight: 800, color: att.scoreOutOf10 >= 7 ? 'var(--success)' : att.scoreOutOf10 >= 4 ? 'var(--warning)' : 'var(--danger)' }}>
                          {att.scoreOutOf10} / 10
                        </td>
                        <td style={{ padding: '4px 8px' }}>
                          <span className={`badge ${att.outcome === 'selected' ? 'badge-success' : att.outcome === 'rejected' ? 'badge-danger' : 'badge-warning'}`} style={{ fontSize: '11px' }}>
                            {att.outcome || 'Pending'}
                          </span>
                        </td>
                        <td style={{ padding: '4px 8px', color: 'var(--slate-600)', maxWidth: '200px' }}>{att.remarks || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* Criteria Questions */}
        {criteria.map((c, idx) => (
          <div key={c.key} className="card" style={{ padding: '14px', marginBottom: '12px' }}>
            <div style={{ fontWeight: 700, fontSize: '13.5px', color: 'var(--navy-900)', marginBottom: '8px' }}>
              {idx + 1}. {c.label} (Max {c.weight} pts)
            </div>
            {c.sub.map(q => (
              <div key={q.key} style={{ marginTop: '8px' }}>
                <div style={{ fontSize: '12.5px', color: 'var(--slate-700)', marginBottom: '6px' }}>{q.label}</div>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {q.options.map(opt => {
                    const isSelected = marks[q.key] === opt.value;
                    return (
                      <button
                        key={opt.label}
                        type="button"
                        style={{
                          padding: '6px 12px',
                          borderRadius: '6px',
                          border: isSelected ? '2px solid var(--cyan-600)' : '1px solid var(--slate-300)',
                          background: isSelected ? 'var(--cyan-50)' : '#fff',
                          color: isSelected ? 'var(--cyan-700)' : 'var(--slate-700)',
                          fontWeight: isSelected ? 700 : 500,
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                        onClick={() => handleOptionSelect(q.key, opt.value)}
                      >
                        {opt.label} ({opt.value} pts)
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ))}

        <div className="card" style={{ padding: '14px', marginTop: '16px' }}>
          <div className="form-field" style={{ marginBottom: '12px' }}>
            <label>Decision / Outcome (Attempt #{currentAttemptNumber})</label>
            <select className="tbl-filter" value={outcome} onChange={(e) => setOutcome(e.target.value)}>
              <option value="selected">Selected / Advanced</option>
              <option value="pending">Waiting / Pending Re-attempt</option>
              <option value="rejected">Not Selected / Rejected</option>
            </select>
          </div>

          <div className="form-field">
            <label>Evaluator Remarks (Attempt #{currentAttemptNumber})</label>
            <textarea
              rows="2"
              placeholder="Enter feedback for student or CED records..."
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="modal-foot">
        <button className="btn btn-secondary" onClick={closeModal}>Cancel</button>
        <button className="btn btn-primary" onClick={handleSaveScore}>
          <Icon name="save" /> Save Attempt #{currentAttemptNumber} ({score10}/10)
        </button>
      </div>
    </div>
  );
};

export default ScoreSheetModal;
