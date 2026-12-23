import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { isFunded, displayIdea, hasAttemptGraph, attemptTimeline } from '../../services/reportUtils';
import { timelineChartSvg } from '../../services/chartSvg';
import Icon from '../../components/common/Icon';
import { usePptFiles } from '../../components/common/PptPanel';
import {
  fmtDate, stageLabel, stagePct, stageIndex, STAGES,
  resolveStudentApplication, notificationVisibleToStudent, studentDisplayName, meetLinksForStudent
} from '../../services/utils';
import { getRoundAttempts } from '../../services/dbStore';

// Plain-language "what happens next" for each stage
const NEXT_STEP = {
  registration: 'You have registered. Complete your details and upload your pitch deck — CED will then invite you for Round 1 pitching.',
  ced_evaluation: 'Pitch to the panel. Your marks for every attempt will appear below.',
  data_collection: 'CED is collecting your details. Keep your pitch deck up to date.',
  ced_final: 'CED is doing the final evaluation. Nothing to do right now.',
  edi_evaluation: 'Your proposal is under grant review. Nothing to do right now.',
  approval: 'Your funding is being approved. Nothing to do right now.',
  grant_phase1: 'Phase 1 of your grant is being released.',
  grant_phase2: 'Phase 2 of your grant is being released.',
  grant_phase3: 'Phase 3 of your grant is being released.',
  completed: 'Congratulations! Your grant journey is complete.'
};

const OUTCOME = {
  selected: { text: 'Selected', color: 'var(--success)', bg: 'var(--success-bg)' },
  rejected: { text: 'Not selected', color: 'var(--danger)', bg: '#fee2e2' },
  hold: { text: 'On hold', color: '#b45309', bg: '#fef3c7' },
  pending: { text: 'Pending', color: 'var(--slate-600)', bg: 'var(--slate-100)' }
};
const outcomeOf = (o) => OUTCOME[String(o || 'pending').toLowerCase()] || { text: String(o), color: 'var(--slate-600)', bg: 'var(--slate-100)' };

const ordinal = (n) => ['First', 'Second', 'Third', 'Fourth', 'Fifth'][n - 1] || `#${n}`;

const RoundResults = ({ title, reviewer, round }) => {
  const attempts = getRoundAttempts(round);
  return (
    <div style={{ marginBottom: '18px' }}>
      <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--navy-900)' }}>
        {title} <span style={{ fontWeight: 500, color: 'var(--slate-500)' }}>· Reviewer: {reviewer}</span>
      </div>
      {attempts.length === 0 ? (
        <div style={{ marginTop: '8px', padding: '12px 14px', background: 'var(--slate-50)', borderRadius: '8px', fontSize: '13px', color: 'var(--slate-600)' }}>
          Not evaluated yet.
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '10px', marginTop: '8px' }}>
          {attempts.map((att, i) => {
            const o = outcomeOf(att.outcome);
            const isLatest = i === attempts.length - 1;
            return (
              <div key={att.attemptNumber || i} style={{ border: isLatest ? '1.5px solid var(--cyan-600)' : '1px solid var(--slate-200)', borderRadius: '10px', padding: '12px 14px', background: '#fff' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                  <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
                    {ordinal(att.attemptNumber || i + 1)} attempt
                    {att.date && att.date !== '—' ? <span style={{ fontWeight: 500, color: 'var(--slate-500)' }}> · {fmtDate(att.date)}</span> : null}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span style={{ fontSize: '20px', fontWeight: 800, color: 'var(--navy-900)' }}>
                      {att.scoreOutOf10 ?? 0}<span style={{ fontSize: '12px', color: 'var(--slate-500)' }}>/10</span>
                    </span>
                    <span style={{ padding: '3px 10px', borderRadius: '999px', fontSize: '12px', fontWeight: 700, color: o.color, background: o.bg }}>{o.text}</span>
                  </div>
                </div>
                {att.remarks ? (
                  <div style={{ marginTop: '8px', fontSize: '13px', color: 'var(--slate-700)' }}>
                    <b>Feedback:</b> {att.remarks}
                  </div>
                ) : null}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const MyDashboard = () => {
  const { db, currentUser, navigate, markNotificationRead } = useAuth();
  const app = resolveStudentApplication(db.applications || [], currentUser, db.members || []);
  const deck = usePptFiles(app);

  if (!app) {
    return (
      <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
        <h3>No application found</h3>
        <p style={{ color: 'var(--slate-500)', marginTop: '8px' }}>Fill in your details to get started.</p>
        <button className="btn btn-primary" style={{ marginTop: '14px' }} onClick={() => navigate('myApplication')}>Fill my details</button>
      </div>
    );
  }

  const idx = stageIndex(app.stage);
  const pct = stagePct(app.stage);
  const stage = STAGES[idx] || STAGES[0];

  const unread = (db.notifications || [])
    .filter(n => notificationVisibleToStudent(n, app, currentUser))
    .filter(n => !(Array.isArray(n.readBy) ? n.readBy : []).includes(currentUser?.username));

  // Simple to-do list: only what is actually missing
  const todo = [];
  if (!app.email || app.email === '-') todo.push({ text: 'Add your email address', page: 'myApplication' });
  if (!app.college) todo.push({ text: 'Add your college name', page: 'myApplication' });
  if (!app.department || !app.rollNumber) todo.push({ text: 'Add your department and roll number', page: 'myApplication' });
  if (!displayIdea(app)) todo.push({ text: 'Add your startup / idea name', page: 'myApplication' });
  if (!app.pitchLink && !deck.loading && !deck.files.length) todo.push({ text: 'Upload your pitch deck', page: 'myDocuments' });

  const meets = meetLinksForStudent(db.meta, app);
  const funded = isFunded(app);
  const phases = [['phase1', 'Phase 1'], ['phase2', 'Phase 2'], ['phase3', 'Phase 3']];

  return (
    <div style={{ maxWidth: '900px' }}>
      <div className="page-head">
        <div>
          <h1>Hello, {studentDisplayName(app, currentUser)}</h1>
          <div className="desc">{displayIdea(app) ? displayIdea(app) + ' · ' : ''}{app.applicationId}</div>
        </div>
      </div>

      {unread.length > 0 && (
        <div className="callout" style={{ marginBottom: '16px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap', background: '#ecfeff', border: '1px solid var(--cyan-600)', borderRadius: '10px', padding: '12px 16px' }}>
          <div style={{ fontSize: '13.5px' }}>
            <b>New notice{unread.length > 1 ? 's' : ''} ({unread.length}):</b> {unread[0].text}
          </div>
          <button className="btn btn-primary btn-xs" onClick={() => { markNotificationRead(unread[0].notifId); navigate('myNotifications'); }}>
            Read
          </button>
        </div>
      )}

      {meets.map(m => (
        <div key={m.round} className="card" style={{ padding: '16px 20px', marginBottom: '16px', border: '2px solid var(--success, #15803d)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: '12px', textTransform: 'uppercase', fontWeight: 800, color: 'var(--success, #15803d)' }}>Pitching session</div>
            <div style={{ fontSize: '16px', fontWeight: 800, color: 'var(--navy-900)' }}>{m.label} with {m.reviewer}</div>
            <div style={{ fontSize: '13px', color: 'var(--slate-600)' }}>
              {m.date ? fmtDate(m.date) : 'Date will be announced'}{m.time ? ' at ' + m.time : ''}
              {m.note ? ' · ' + m.note : ''}
            </div>
          </div>
          <a className="btn btn-primary" href={m.url} target="_blank" rel="noopener noreferrer" style={{ fontWeight: 800 }}>
            <Icon name="externalLink" size={15} /> Join pitching (Google Meet)
          </a>
        </div>
      ))}

      {/* 1. Where am I */}
      <div className="card" style={{ padding: '22px 24px', marginBottom: '18px' }}>
        <div style={{ fontSize: '12px', textTransform: 'uppercase', fontWeight: 800, color: 'var(--slate-500)' }}>You are here</div>
        <div style={{ fontSize: '22px', fontWeight: 800, color: 'var(--navy-900)', margin: '4px 0 10px' }}>{stageLabel(app.stage)}</div>
        <div style={{ height: '10px', background: 'var(--slate-100)', borderRadius: '999px', overflow: 'hidden' }}>
          <div style={{ width: pct + '%', height: '100%', background: 'var(--cyan-600)' }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: 'var(--slate-500)', marginTop: '6px' }}>
          <span>Step {idx + 1} of {STAGES.length}</span><span>{pct}% complete</span>
        </div>
        <div style={{ marginTop: '14px', padding: '12px 14px', background: 'var(--slate-50)', borderRadius: '8px', fontSize: '13.5px' }}>
          <b>What to do next:</b> {NEXT_STEP[stage.key] || 'Wait for CED to update your status.'}
        </div>
      </div>

      {/* 2. To-do */}
      <div className="card" style={{ padding: '20px 24px', marginBottom: '18px' }}>
        <h3 style={{ margin: '0 0 10px', fontSize: '16px', color: 'var(--navy-900)' }}>My to-do list</h3>
        {todo.length === 0 ? (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: 'var(--success)', fontWeight: 600, fontSize: '14px' }}>
            <Icon name="check" size={16} /> All done — your profile is complete.
          </div>
        ) : (
          <div style={{ display: 'grid', gap: '8px' }}>
            {todo.map(t => (
              <div key={t.text} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', padding: '10px 12px', border: '1px solid var(--slate-200)', borderRadius: '8px', fontSize: '13.5px' }}>
                <span>{t.text}</span>
                <button className="btn btn-secondary btn-xs" onClick={() => navigate(t.page)}>Do it</button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 3. Pitching results, attempt by attempt */}
      <div className="card" style={{ padding: '20px 24px', marginBottom: '18px' }}>
        <h3 style={{ margin: '0 0 4px', fontSize: '16px', color: 'var(--navy-900)' }}>My pitching results</h3>
        <div style={{ fontSize: '12.5px', color: 'var(--slate-500)', marginBottom: '14px' }}>
          If you pitched more than once, every attempt is shown with its own marks.
        </div>
        {hasAttemptGraph(app) && (
          <div style={{ marginBottom: '14px', maxWidth: '620px' }} dangerouslySetInnerHTML={{ __html: timelineChartSvg(attemptTimeline(app)) }} />
        )}
        <RoundResults title="Round 1 — Pitching" reviewer="Arun Kumar R" round={app.rounds?.r1} />
        <RoundResults title="Round 2 — Final panel" reviewer="Sakthivel S" round={app.rounds?.r2} />
      </div>

      {/* 4. Grant */}
      {funded && (
        <div className="card" style={{ padding: '20px 24px' }}>
          <h3 style={{ margin: '0 0 4px', fontSize: '16px', color: 'var(--navy-900)' }}>My funding</h3>
          <div style={{ fontSize: '20px', fontWeight: 800, color: 'var(--success)', margin: '4px 0 12px' }}>Funding approved</div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            {phases.map(([k, label]) => {
              const p = app.grant?.[k] || {};
              const released = p.status === 'released' || p.status === 'completed';
              return (
                <div key={k} style={{ flex: 1, minWidth: 'min(150px, 100%)', border: '1px solid var(--slate-200)', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ fontSize: '12px', color: 'var(--slate-500)', fontWeight: 700 }}>{label}</div>
                  <div style={{ fontSize: '12px', color: released ? 'var(--success)' : 'var(--slate-500)', fontWeight: 600 }}>{released ? 'Released' : 'Not yet released'}</div>
                </div>
              );
            })}
          </div>
          <button className="btn btn-secondary btn-sm" style={{ marginTop: '12px' }} onClick={() => navigate('myGrant')}>See funding status</button>
        </div>
      )}
    </div>
  );
};

export default MyDashboard;
