import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { fmtDate, resolveStudentApplication } from '../../services/utils';
import { isFunded } from '../../services/reportUtils';

const PHASES = [['phase1', 'Phase 1'], ['phase2', 'Phase 2'], ['phase3', 'Phase 3']];

const MyGrant = () => {
  const { db, currentUser } = useAuth();
  const app = resolveStudentApplication(db.applications, currentUser, db.members);

  if (!app || !isFunded(app)) {
    return (
      <div className="card" style={{ padding: '30px', textAlign: 'center' }}>
        <h3>Funding Approval Pending</h3>
        <p style={{ fontSize: '13px', color: 'var(--slate-500)', marginTop: '6px' }}>
          Your funding status will update here once approved by CED Anna University.
        </p>
      </div>
    );
  }

  const grant = app.grant || {};

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Funding Status</h1>
        </div>
      </div>

      <div className="card" style={{ padding: '24px', marginBottom: '20px' }}>
        <h3 style={{ fontSize: '18px', color: 'var(--success)' }}>Funding approved</h3>
        {grant.approvalDate && (
          <div style={{ fontSize: '13px', color: 'var(--slate-500)', marginTop: '4px' }}>
            Approval Date: {fmtDate(grant.approvalDate)}
          </div>
        )}
      </div>

      <div className="grant-phases-grid">
        {PHASES.map(([key, label]) => {
          const p = grant[key] || {};
          const released = p.status === 'released';
          return (
            <div key={key} className="card" style={{ padding: '18px' }}>
              <div style={{ fontSize: '12px', color: 'var(--slate-500)', fontWeight: 700 }}>{label} Release</div>
              <div style={{ marginTop: '8px' }}>
                <span className={`badge ${released ? 'badge-success' : 'badge-warning'}`}>
                  {(p.status || 'pending').toUpperCase()}
                </span>
              </div>
              {p.releaseDate && (
                <div style={{ fontSize: '12px', color: 'var(--slate-500)', marginTop: '8px' }}>Released on {fmtDate(p.releaseDate)}</div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default MyGrant;
