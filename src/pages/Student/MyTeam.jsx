import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { resolveStudentApplication, getTeamMembers, normalizePhone10 } from '../../services/utils';
import { displayIdea } from '../../services/reportUtils';

const Person = ({ name, sub, badge, badgeCls, isMe }) => (
  <div style={{
    padding: '12px 14px', background: isMe ? 'var(--cyan-50, #ecfeff)' : 'var(--slate-50)',
    border: isMe ? '1.5px solid var(--cyan-600)' : '1px solid var(--slate-100)',
    borderRadius: '8px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px', flexWrap: 'wrap'
  }}>
    <div style={{ minWidth: 0 }}>
      <div style={{ fontWeight: 700, fontSize: '14px' }}>{name}{isMe ? ' (you)' : ''}</div>
      <div style={{ fontSize: '12px', color: 'var(--slate-500)' }}>{sub}</div>
    </div>
    <span className={`badge ${badgeCls}`}>{badge}</span>
  </div>
);

const MyTeam = () => {
  const { db, currentUser } = useAuth();
  const app = resolveStudentApplication(db.applications, currentUser, db.members);
  const members = app ? getTeamMembers(app, db.members || []) : [];
  const myPhone = normalizePhone10(currentUser?.phone) || normalizePhone10(currentUser?.username);

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>My Team</h1>
          <div className="desc">{app ? `${displayIdea(app) || 'Startup'} · ${app.applicationId}` : 'No application found'}</div>
        </div>
      </div>

      <div className="card" style={{ padding: '20px', maxWidth: '640px' }}>
        <h3 style={{ fontSize: '16px', marginBottom: '6px' }}>Founding members ({1 + members.length})</h3>
        <p style={{ fontSize: '12.5px', color: 'var(--slate-500)', marginBottom: '14px' }}>
          Everyone listed here can sign in with their own mobile number and sees the same application.
          To add or remove a member, contact the CED office.
        </p>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          {app && (
            <Person
              name={app.applicantName || 'Team Leader'}
              sub={`Team Leader · ${app.phone || ''}`}
              badge="Lead Founder"
              badgeCls="badge-success"
              isMe={Boolean(myPhone && normalizePhone10(app.phone) === myPhone)}
            />
          )}
          {members.map(m => (
            <Person
              key={m.memberId}
              name={m.fullName || 'Team Member'}
              sub={[m.role || 'Co-founder', m.phone, m.department].filter(Boolean).join(' · ')}
              badge={m.role || 'Co-founder'}
              badgeCls="badge-info"
              isMe={Boolean(myPhone && normalizePhone10(m.phone) === myPhone)}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default MyTeam;
