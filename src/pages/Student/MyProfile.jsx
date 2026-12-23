import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { cleanAppId, stageLabel, todayISO, resolveStudentApplication, isTeamMemberLogin, studentDisplayName } from '../../services/utils';
import { displayIdea } from '../../services/reportUtils';

const MyProfile = () => {
  const { db, updateDb, currentUser, setCurrentUser, navigate, showToast } = useAuth();
  
  const app = resolveStudentApplication(db.applications, currentUser, db.members);

  const teamLogin = isTeamMemberLogin(app, currentUser);
  const displayName = studentDisplayName(app, currentUser);
  const [isEditingName, setIsEditingName] = useState(false);
  const [editNameVal, setEditNameVal] = useState(displayName);
  const [saving, setSaving] = useState(false);

  const handleUpdateName = (e) => {
    e.preventDefault();
    const trimmed = editNameVal.trim();
    if (!trimmed) {
      showToast('Full name cannot be empty.', 'danger');
      return;
    }

    if (trimmed === displayName) {
      setIsEditingName(false);
      return;
    }

    setSaving(true);
    const nowIso = new Date().toISOString();
    let savedApp = null;

    // 1. Update application record if exists
    let updatedApps = [...(db.applications || [])];
    if (app && !teamLogin) {
      updatedApps = updatedApps.map(a => {
        if (a.applicationId === app.applicationId) {
          savedApp = {
            ...a,
            applicantName: trimmed,
            lastUpdated: nowIso,
            history: [
              ...(a.history || []),
              {
                date: todayISO(),
                time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                user: trimmed,
                action: 'Updated Full Name in Profile',
                from: a.applicantName,
                to: trimmed,
                remarks: 'Modified by student founder from MyProfile.'
              }
            ]
          };
          return savedApp;
        }
        return a;
      });
    }

    // 2. Update member record
    let updatedMembers = [...(db.members || [])];
    const cleanPhone = ((teamLogin ? '' : app?.phone) || currentUser?.phone || currentUser?.username || '').replace(/\D/g, '').slice(-10);
    const mIdx = updatedMembers.findIndex(m => 
      (!teamLogin && app?.memberId && m.memberId === app.memberId) || 
      (cleanPhone && (m.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone)
    );
    if (mIdx >= 0) {
      updatedMembers[mIdx] = {
        ...updatedMembers[mIdx],
        fullName: trimmed
      };
    } else if (!teamLogin) {
      const newMemId = app?.memberId || ('MEM-' + String((db.members || []).length + 1).padStart(3, '0'));
      updatedMembers.push({
        memberId: newMemId,
        fullName: trimmed,
        phone: cleanPhone,
        email: app?.email || currentUser?.email || '',
        joinedDate: todayISO(),
        active: true
      });
    }

    // 3. Update user record
    let updatedUsers = [...(db.users || [])];
    let uIdx = cleanPhone
      ? updatedUsers.findIndex(u => (u.username || '').replace(/\D/g, '').slice(-10) === cleanPhone || (u.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone)
      : -1;
    if (uIdx === -1 && app?.applicationId) {
      uIdx = updatedUsers.findIndex(u => u.linkedApplicationId === app.applicationId && (!cleanPhone || !(u.phone || '').replace(/\D/g, '').slice(-10)));
    }
    if (uIdx >= 0) {
      updatedUsers[uIdx] = {
        ...updatedUsers[uIdx],
        name: trimmed
      };
    } else if (cleanPhone) {
      updatedUsers.push({
        username: cleanPhone,
        password: cleanPhone.slice(-3) + '@ced',
        name: trimmed,
        role: 'applicant',
        linkedApplicationId: app?.applicationId || '',
        phone: cleanPhone
      });
    }

    // 4. Update current user session
    const updatedCurr = { ...currentUser, name: trimmed };
    setCurrentUser?.(updatedCurr);
    try {
      localStorage.setItem('ced_user_session', JSON.stringify(updatedCurr));
    } catch (err) {}

    // 5. Update DB and sync to Supabase live
    updateDb(
      { ...db, applications: updatedApps, members: updatedMembers, users: updatedUsers },
      teamLogin ? { immediate: true, syncMembers: mIdx >= 0 ? [updatedMembers[mIdx]] : [], syncUsers: uIdx >= 0 ? [updatedUsers[uIdx]] : [] } : { syncApp: savedApp || app, immediate: true }
    );

    setIsEditingName(false);
    setSaving(false);
    showToast('Name updated successfully and synchronized to database!', 'success');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>My Profile</h1>
          <div className="desc">Logged in as <strong>{displayName}</strong>{teamLogin ? <> &middot; team member of <strong>{app?.applicantName}</strong>'s application</> : null}</div>
        </div>
        <div className="page-actions" style={{ display: 'flex', gap: '8px' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('myApplication')}>
            <Icon name="edit" size={13} /> Edit Full Application
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px', maxWidth: '880px' }}>
        {/* Personal & Account Information Card */}
        <div className="card" style={{ padding: '24px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', borderBottom: '1px solid var(--slate-100)', paddingBottom: '12px' }}>
            <h3 style={{ fontSize: '16px', margin: 0, color: 'var(--navy-900)' }}>Account & Identity</h3>
            {!isEditingName && (
              <button 
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  setEditNameVal(displayName);
                  setIsEditingName(true);
                }}
                style={{ fontSize: '12px', padding: '4px 10px' }}
              >
                <Icon name="edit" size={12} /> Change Name
              </button>
            )}
          </div>

          {isEditingName ? (
            <form onSubmit={handleUpdateName} style={{ marginBottom: '16px', background: 'var(--slate-50)', padding: '14px', borderRadius: '8px', border: '1px solid var(--slate-200)' }}>
              <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-700)', display: 'block', marginBottom: '6px' }}>
                Update Your Full Name <span className="req">*</span>
              </label>
              <input
                id="profileEditName"
                type="text"
                value={editNameVal}
                onChange={(e) => setEditNameVal(e.target.value)}
                autoFocus
                required
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  fontSize: '14px',
                  borderRadius: '6px',
                  border: '1.5px solid var(--cyan-600)',
                  marginBottom: '10px'
                }}
              />
              <div style={{ display: 'flex', gap: '8px' }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
                  {saving ? 'Saving...' : 'Save Name'}
                </button>
                <button type="button" className="btn btn-secondary btn-sm" onClick={() => setIsEditingName(false)}>
                  Cancel
                </button>
              </div>
            </form>
          ) : null}

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Full Name</div>
              <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--slate-800)' }}>{displayName}</div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Application ID</div>
                <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--cyan-700)', fontFamily: 'var(--font-mono)' }}>
                  {app ? cleanAppId(app.applicationId) : '—'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Member ID</div>
                <div style={{ fontSize: '13.5px', fontWeight: 700, color: 'var(--slate-700)', fontFamily: 'var(--font-mono)' }}>
                  {(teamLogin ? currentUser?.linkedMemberId : app?.memberId) || '—'}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Mobile / Login ID</div>
                <div style={{ fontSize: '13.5px', fontWeight: 600, color: 'var(--slate-800)', fontFamily: 'var(--font-mono)' }}>
                  {(teamLogin ? currentUser?.username : app?.phone) || currentUser?.username || '—'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Registered Email</div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--cyan-700)', wordBreak: 'break-all' }}>
                  {(teamLogin ? currentUser?.email : app?.email) || currentUser?.email || '—'}
                </div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Authentication Status</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Icon name="check" size={14} className="text-success" />
                <span style={{ fontSize: '12.5px', color: 'var(--slate-600)' }}>
                  Verified Active Session (<strong>Secure Access</strong>)
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Project & College Summary Card */}
        <div className="card" style={{ padding: '24px' }}>
          <h3 style={{ fontSize: '16px', marginBottom: '16px', borderBottom: '1px solid var(--slate-100)', paddingBottom: '12px', color: 'var(--navy-900)' }}>
            Innovation & Academic Profile
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div>
              <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Startup / Idea Name</div>
              <div style={{ fontSize: '14.5px', fontWeight: 700, color: 'var(--navy-900)' }}>
                {displayIdea(app) || app?.applicantName}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Sector</div>
                <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--slate-700)' }}>
                  {app?.sector || 'Technology'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Current Stage</div>
                <div>
                  <span className="badge badge-success">{app ? stageLabel(app.stage) : 'Registration'}</span>
                </div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>College / Institution</div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: 'var(--slate-800)' }}>
                {app?.college || '—'}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Department</div>
                <div style={{ fontSize: '13px', color: 'var(--slate-700)' }}>
                  {app?.department || '—'}
                </div>
              </div>
              <div>
                <div style={{ fontSize: '11px', color: 'var(--slate-400)', fontWeight: 700, textTransform: 'uppercase', marginBottom: '3px' }}>Roll Number</div>
                <div style={{ fontSize: '13px', fontFamily: 'var(--font-mono)', color: 'var(--slate-700)' }}>
                  {app?.rollNumber || '—'}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default MyProfile;
