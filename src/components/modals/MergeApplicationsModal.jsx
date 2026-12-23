import React, { useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../common/Icon';
import { stageLabel, fmtDate, normalizePhone10 } from '../../services/utils';
import { getRoundAttempts } from '../../services/dbStore';
import { mergeApplications } from '../../services/mergeService';
import { displayIdea } from '../../services/reportUtils';

const attemptsCount = (a) => getRoundAttempts(a.rounds?.r1).length + getRoundAttempts(a.rounds?.r2).length;

const MergeApplicationsModal = () => {
  const { db, updateDb, modalParams, closeModal, showToast, currentUser } = useAuth();
  const ids = modalParams?.ids || [];
  const apps = useMemo(
    () => ids.map(id => (db.applications || []).find(a => a.applicationId === id)).filter(Boolean),
    [ids, db.applications]
  );

  // Suggest the application that is furthest along / has the most data as the one to keep
  const suggested = useMemo(() => {
    const score = (a) => (attemptsCount(a) * 10) + (a.stage && a.stage !== 'registration' ? 5 : 0) +
      (displayIdea(a) ? 3 : 0) + (a.problemStatement ? 1 : 0);
    return [...apps].sort((x, y) => score(y) - score(x))[0]?.applicationId || '';
  }, [apps]);
  const [mainId, setMainId] = useState(suggested);
  const [confirmText, setConfirmText] = useState('');

  if (apps.length < 2) {
    return (
      <div>
        <div className="modal-head">
          <h3>Merge Applications</h3>
          <button className="x" onClick={closeModal}><Icon name="x" /></button>
        </div>
        <div className="modal-body"><p>Select at least two applications to merge.</p></div>
        <div className="modal-foot"><button className="btn btn-secondary" onClick={closeModal}>Close</button></div>
      </div>
    );
  }

  const main = apps.find(a => a.applicationId === mainId) || apps[0];
  const others = apps.filter(a => a.applicationId !== main.applicationId);
  const mainPhone = normalizePhone10(main.phone);
  const becomeMembers = others.filter(o => normalizePhone10(o.phone) && normalizePhone10(o.phone) !== mainPhone);
  const samePerson = others.filter(o => !becomeMembers.includes(o));

  const handleMerge = () => {
    if (confirmText.trim().toUpperCase() !== 'MERGE') {
      showToast('Type MERGE to confirm.', 'warning');
      return;
    }
    try {
      const res = mergeApplications(db, main.applicationId, others.map(o => o.applicationId), currentUser?.name || 'Admin');
      updateDb(res.db, {
        syncApp: res.mainApp,
        syncMembers: [...res.addedMembers, ...res.changedMembers],
        syncUsers: res.changedUsers,
        deleteAppIds: res.mergedApps.map(a => a.applicationId),
        immediate: true
      });
      showToast(`Merged ${others.length} application${others.length > 1 ? 's' : ''} into ${main.applicationId}.`, 'success');
      closeModal();
      modalParams?.onDone?.();
    } catch (e) {
      showToast(e.message || 'Merge failed.', 'danger');
    }
  };

  return (
    <div>
      <div className="modal-head">
        <h3>Merge {apps.length} Applications into One</h3>
        <button className="x" onClick={closeModal}><Icon name="x" /></button>
      </div>

      <div className="modal-body">
        <div className="callout callout-info" style={{ marginBottom: '14px' }}>
          <Icon name="info" />
          <span>
            Use this when the same person or the same team registered more than once.
            Choose the application to <b>keep</b>. The others are combined into it and moved to Trash
            (you can restore them from Settings → Trash).
          </span>
        </div>

        <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '8px' }}>1. Which application should be kept?</div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '16px' }}>
          {apps.map(a => {
            const active = a.applicationId === main.applicationId;
            return (
              <label key={a.applicationId} style={{
                display: 'flex', gap: '10px', alignItems: 'flex-start', padding: '10px 12px', borderRadius: '8px', cursor: 'pointer',
                border: active ? '2px solid var(--cyan-600)' : '1px solid var(--slate-200)',
                background: active ? 'var(--cyan-50, #ecfeff)' : '#fff'
              }}>
                <input type="radio" name="mergeMain" checked={active} onChange={() => setMainId(a.applicationId)} style={{ marginTop: '3px' }} />
                <div style={{ minWidth: 0, flex: 1 }}>
                  <div style={{ fontWeight: 700, fontSize: '13.5px' }}>
                    {a.applicantName || '—'} <span style={{ color: 'var(--slate-400)', fontWeight: 600 }}>· {a.applicationId}</span>
                    {a.applicationId === suggested && <span className="badge badge-success" style={{ marginLeft: '6px' }}>Suggested</span>}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--slate-500)', wordBreak: 'break-word' }}>
                    {[a.phone, a.email, displayIdea(a)].filter(Boolean).join(' · ')}
                  </div>
                  <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>
                    {stageLabel(a.stage)} · registered {fmtDate(a.createdDate)} · {attemptsCount(a)} pitching attempt(s) · {(a.documents || []).length} document(s)
                  </div>
                </div>
              </label>
            );
          })}
        </div>

        <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '8px' }}>2. What will happen</div>
        <ul style={{ fontSize: '12.5px', color: 'var(--slate-700)', paddingLeft: '18px', margin: '0 0 14px', lineHeight: 1.6 }}>
          <li><b>{main.applicationId}</b> is kept. Its details stay; empty fields are filled from the others.</li>
          <li>All pitching marks are kept as First / Second attempt in date order. The furthest stage is kept.</li>
          <li>Documents, notes and history are combined.</li>
          {becomeMembers.length > 0 && (
            <li>
              Added to the team and can sign in with their own number:{' '}
              <b>{becomeMembers.map(o => `${o.applicantName} (${o.phone})`).join(', ')}</b>
            </li>
          )}
          {samePerson.length > 0 && (
            <li>Same person registered again: {samePerson.map(o => o.applicationId).join(', ')} will be removed.</li>
          )}
          <li>Moved to Trash: {others.map(o => o.applicationId).join(', ')}</li>
        </ul>

        <div className="form-field">
          <label>Type <b>MERGE</b> to confirm</label>
          <input value={confirmText} onChange={e => setConfirmText(e.target.value)} placeholder="MERGE" autoComplete="off" />
        </div>
      </div>

      <div className="modal-foot">
        <button className="btn btn-secondary" onClick={closeModal}>Cancel</button>
        <button className="btn btn-primary" onClick={handleMerge} disabled={confirmText.trim().toUpperCase() !== 'MERGE'}>
          <Icon name="check" /> Merge into {main.applicationId}
        </button>
      </div>
    </div>
  );
};

export default MergeApplicationsModal;
