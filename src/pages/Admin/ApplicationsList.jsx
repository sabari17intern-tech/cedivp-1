import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { fmtDate, stageLabel, getAppYear, STAGES, cleanAppId, todayISO, memberBelongsToApp } from '../../services/utils';
import { exportApplicationsExcel } from '../../services/excelService';
import { findDuplicateGroups, mergeAllExact } from '../../services/mergeService';
import { displayIdea } from '../../services/reportUtils';

const ApplicationsList = () => {
  const { db, updateDb, openDrawer, openModal, trashApplications, navigate, showToast, currentUser } = useAuth();
  const [viewMode, setViewMode] = useState('applications'); // 'applications' | 'students'
  const [search, setSearch] = useState('');
  const [stageFilter, setStageFilter] = useState('all');
  const [yearFilter, setYearFilter] = useState('all');
  const [selected, setSelected] = useState(new Set());
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showDupes, setShowDupes] = useState(false);
  const [hiddenDupes, setHiddenDupes] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('ced_hidden_dupes') || '[]')); } catch (e) { return new Set(); }
  });
  const dupGroups = React.useMemo(
    () => findDuplicateGroups(db.applications || [], db.members || []).filter(g => !hiddenDupes.has(g.ids.join(','))),
    [db.applications, db.members, hiddenDupes]
  );
  const hideDupGroup = (g) => {
    const next = new Set(hiddenDupes);
    next.add(g.ids.join(','));
    setHiddenDupes(next);
    try { localStorage.setItem('ced_hidden_dupes', JSON.stringify([...next])); } catch (e) {}
  };
  const exactGroups = dupGroups.filter(g => g.strength === 'strong');
  const [mergeAllText, setMergeAllText] = useState('');
  const [askMergeAll, setAskMergeAll] = useState(false);
  const handleMergeAll = () => {
    if (mergeAllText.trim().toUpperCase() !== 'MERGE') return;
    try {
      const res = mergeAllExact(db, exactGroups, currentUser?.name || 'Admin');
      if (!res.merged.length) { showToast('Nothing to merge.', 'info'); return; }
      updateDb(res.db, {
        syncApps: res.mainApps,
        syncMembers: res.syncMembers,
        syncUsers: res.syncUsers,
        deleteAppIds: res.deletedIds,
        immediate: true
      });
      showToast(`Combined ${res.merged.length} group${res.merged.length > 1 ? 's' : ''} (${res.deletedIds.length} duplicate record${res.deletedIds.length > 1 ? 's' : ''} moved to Trash).`, 'success');
      setAskMergeAll(false); setMergeAllText('');
    } catch (e) {
      showToast(e.message || 'Merge failed.', 'danger');
    }
  };
  const openMerge = (ids) => openModal('mergeApps', { ids, onDone: () => setSelected(new Set()) });

  // Index student users and members by linked application
  const usersByApp = React.useMemo(() => {
    const map = new Map();
    (db.users || []).forEach(u => {
      if (u.linkedApplicationId) {
        if (!map.has(u.linkedApplicationId)) map.set(u.linkedApplicationId, []);
        map.get(u.linkedApplicationId).push(u);
      }
    });
    return map;
  }, [db.users]);

  const membersByApp = React.useMemo(() => {
    const map = new Map();
    (db.members || []).forEach(m => {
      if (m.memberId) {
        const app = (db.applications || []).find(a =>
          memberBelongsToApp(m, a) ||
          a.memberId === m.memberId ||
          (a.phone && m.phone && a.phone.replace(/\D/g, '').slice(-10) === m.phone.replace(/\D/g, '').slice(-10))
        );
        if (app) {
          if (!map.has(app.applicationId)) map.set(app.applicationId, []);
          map.get(app.applicationId).push(m);
        }
      }
    });
    return map;
  }, [db.members, db.applications]);

  // Consolidated list of all registered students (primary, co-founders, and registered users)
  const allStudentsList = React.useMemo(() => {
    const studentMap = new Map();
    const appMap = new Map((db.applications || []).map(a => [a.applicationId, a]));

    // 1. Applications (primary applicants)
    (db.applications || []).forEach(a => {
      const cleanPhone = (a.phone || '').replace(/\D/g, '').slice(-10);
      const key = cleanPhone || a.applicationId;
      if (key) {
        studentMap.set(key, {
          name: a.applicantName || 'Student',
          phone: a.phone || '',
          email: a.email || '',
          college: a.college || '',
          role: 'Primary Applicant',
          applicationId: a.applicationId,
          stage: a.stage || 'registration',
          status: a.status || 'pending',
          batch: a.batch || '2026-27',
          createdDate: a.createdDate
        });
      }
    });

    // 2. Users (registered accounts, co-founders, team members)
    (db.users || []).forEach(u => {
      if (u.role === 'admin' || u.username === 'admin') return;
      const cleanPhone = String(u.username || u.phone || '').replace(/\D/g, '').slice(-10);
      const key = cleanPhone || u.username;
      const linkedApp = u.linkedApplicationId ? appMap.get(u.linkedApplicationId) : null;
      const existing = studentMap.get(key);

      if (existing) {
        if (u.name && (!existing.name || existing.name.startsWith('Student ('))) {
          existing.name = u.name;
        }
        if (u.email && !existing.email) existing.email = u.email;
      } else {
        studentMap.set(key, {
          name: u.name || 'Student Founder',
          phone: cleanPhone || u.phone || u.username,
          email: u.email || linkedApp?.email || '',
          college: linkedApp?.college || '',
          role: u.linkedApplicationId ? 'Team Co-Founder' : 'Registered Student',
          applicationId: u.linkedApplicationId || '',
          stage: linkedApp?.stage || 'registration',
          status: linkedApp?.status || 'registered',
          batch: linkedApp?.batch || '2026-27',
          createdDate: linkedApp?.createdDate || todayISO()
        });
      }
    });

    // 3. Members
    (db.members || []).forEach(m => {
      const cleanPhone = (m.phone || '').replace(/\D/g, '').slice(-10);
      const key = cleanPhone || m.memberId;
      if (key && !studentMap.has(key)) {
        const linkedApp = (db.applications || []).find(a => a.memberId === m.memberId);
        studentMap.set(key, {
          name: m.fullName || 'Team Member',
          phone: m.phone || '',
          email: m.email || '',
          college: m.college || '',
          role: 'Team Member',
          applicationId: linkedApp?.applicationId || '',
          stage: linkedApp?.stage || 'registration',
          status: linkedApp?.status || 'registered',
          batch: linkedApp?.batch || '2026-27',
          createdDate: linkedApp?.createdDate || todayISO()
        });
      }
    });

    return Array.from(studentMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [db.applications, db.users, db.members]);

  const getAppSeq = (id) => {
    const match = String(id || '').match(/-(\d+)$/);
    const num = match ? parseInt(match[1], 10) : 0;
    return (!isNaN(num) && num < 5000) ? num : 0;
  };

  const getAppTime = (app) => {
    if (app.createdAt) {
      const t = new Date(app.createdAt).getTime();
      if (!isNaN(t)) return t;
    }
    if (app.createdDate) {
      const t = new Date(app.createdDate).getTime();
      if (!isNaN(t)) return t;
    }
    if (app.lastUpdated) {
      const t = new Date(app.lastUpdated).getTime();
      if (!isNaN(t)) return t;
    }
    return 0;
  };

  const apps = [...(db.applications || [])].sort((a, b) => {
    const seqB = getAppSeq(b.applicationId);
    const seqA = getAppSeq(a.applicationId);
    if (seqB > 0 && seqA > 0 && seqB !== seqA) return seqB - seqA;
    const tb = getAppTime(b);
    const ta = getAppTime(a);
    if (tb !== ta) return tb - ta;
    return 0;
  });
  const filtered = apps.filter(a => {
    if (stageFilter !== 'all' && a.stage !== stageFilter) return false;
    if (yearFilter !== 'all' && getAppYear(a) !== yearFilter && a.batch !== yearFilter) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const matchPrimary = (
        (a.applicantName && a.applicantName.toLowerCase().includes(q)) ||
        (a.applicationId && a.applicationId.toLowerCase().includes(q)) ||
        (a.ideaName && a.ideaName.toLowerCase().includes(q)) ||
        (a.phone && a.phone.includes(q)) ||
        (a.email && a.email.toLowerCase().includes(q)) ||
        (a.college && a.college.toLowerCase().includes(q))
      );
      if (matchPrimary) return true;

      // Also match if any linked student founder / team member matches!
      const linkedUsers = usersByApp.get(a.applicationId) || [];
      if (linkedUsers.some(u =>
        (u.name && u.name.toLowerCase().includes(q)) ||
        (u.username && u.username.includes(q)) ||
        (u.phone && u.phone.includes(q))
      )) return true;

      const linkedMems = membersByApp.get(a.applicationId) || [];
      if (linkedMems.some(m =>
        (m.fullName && m.fullName.toLowerCase().includes(q)) ||
        (m.phone && m.phone.includes(q))
      )) return true;

      return false;
    }
    return true;
  });

  const filteredStudents = allStudentsList.filter(s => {
    if (stageFilter !== 'all' && s.stage !== stageFilter) return false;
    if (yearFilter !== 'all' && !s.batch?.includes(yearFilter)) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      return (
        (s.name && s.name.toLowerCase().includes(q)) ||
        (s.phone && s.phone.includes(q)) ||
        (s.email && s.email.toLowerCase().includes(q)) ||
        (s.applicationId && s.applicationId.toLowerCase().includes(q)) ||
        (s.college && s.college.toLowerCase().includes(q))
      );
    }
    return true;
  });

  /* ── Selection helpers ── */
  const allFilteredIds = filtered.map(a => a.applicationId);
  const allSelected = allFilteredIds.length > 0 && allFilteredIds.every(id => selected.has(id));
  const someSelected = allFilteredIds.some(id => selected.has(id));
  const selectedCount = [...selected].filter(id => allFilteredIds.includes(id)).length;

  const toggleRow = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (allSelected) {
      setSelected(prev => {
        const next = new Set(prev);
        allFilteredIds.forEach(id => next.delete(id));
        return next;
      });
    } else {
      setSelected(prev => {
        const next = new Set(prev);
        allFilteredIds.forEach(id => next.add(id));
        return next;
      });
    }
  };

  const handleTrash = () => {
    const ids = [...selected].filter(id => allFilteredIds.includes(id));
    if (!ids.length) return;
    trashApplications(ids);
    setSelected(new Set());
    setConfirmDelete(false);
  };

  const trashCount = (db.trash || []).length;

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Applications Management ({apps.length})</h1>
          <div className="desc">Manage, review, and filter all grant applicants by year &amp; stage</div>
        </div>
        <div className="page-actions">
          <button className="btn btn-primary btn-sm" onClick={() => openModal('addApp')}>
            <Icon name="plus" /> New Application
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => openModal('excelImport')}>
            <Icon name="upload" /> Bulk Import Excel
          </button>
          <button className="btn btn-secondary btn-sm" onClick={() => exportApplicationsExcel(filtered)}>
            <Icon name="download" /> Export Excel
          </button>
          {trashCount > 0 && (
            <button
              className="btn btn-secondary btn-sm"
              style={{ borderColor: 'var(--danger)', color: 'var(--danger)' }}
              onClick={() => navigate('settings')}
              title="View trash in Settings"
            >
              <Icon name="trashBin" />
              Trash ({trashCount})
            </button>
          )}
        </div>
      </div>

      {/* ── View Switcher: Grant Applications vs All Registered Students ── */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '18px', flexWrap: 'wrap' }}>
        <button
          type="button"
          className={`btn btn-sm ${viewMode === 'applications' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => { setViewMode('applications'); setSelected(new Set()); }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
        >
          <Icon name="applications" size={14} />
          Grant Applications ({apps.length})
        </button>
        <button
          type="button"
          className={`btn btn-sm ${viewMode === 'students' ? 'btn-primary' : 'btn-secondary'}`}
          onClick={() => { setViewMode('students'); setSelected(new Set()); }}
          style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
        >
          <Icon name="members" size={14} />
          All Registered Students ({allStudentsList.length})
        </button>
      </div>

      {/* ── Possible duplicate registrations ── */}
      {viewMode === 'applications' && dupGroups.length > 0 && (
        <div className="card" style={{ padding: '12px 16px', marginBottom: '16px', borderLeft: '4px solid var(--warning, #d97706)' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap' }}>
            <div style={{ fontSize: '13.5px' }}>
              <b>{dupGroups.length} possible duplicate registration{dupGroups.length > 1 ? 's' : ''}</b>
              <span style={{ color: 'var(--slate-500)' }}> — same person or same team registered more than once.</span>
            </div>
            <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
              {exactGroups.length > 0 && (
                <button className="btn btn-primary btn-sm" onClick={() => setAskMergeAll(v => !v)}>
                  Merge all exact duplicates ({exactGroups.length})
                </button>
              )}
              <button className="btn btn-secondary btn-sm" onClick={() => setShowDupes(v => !v)}>
                {showDupes ? 'Hide' : 'Review'}
              </button>
            </div>
          </div>
          {askMergeAll && (
            <div style={{ marginTop: '12px', padding: '12px', background: 'var(--slate-50)', border: '1px solid var(--slate-200)', borderRadius: '8px', fontSize: '13px' }}>
              <div style={{ marginBottom: '8px' }}>
                Combines the <b>{exactGroups.length}</b> groups marked <b>Very likely</b> (same mobile number, same email, or already a team member).
                In each group the record furthest along is kept; the others are merged into it and moved to Trash (restorable from Settings → Trash).
                Groups marked <b>Check</b> (same name or same startup name only) are not touched — merge those one by one.
              </div>
              <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', alignItems: 'center' }}>
                <input value={mergeAllText} onChange={e => setMergeAllText(e.target.value)} placeholder="Type MERGE to confirm" style={{ maxWidth: '220px' }} autoComplete="off" />
                <button className="btn btn-primary btn-sm" disabled={mergeAllText.trim().toUpperCase() !== 'MERGE'} onClick={handleMergeAll}>Combine now</button>
                <button className="btn btn-secondary btn-sm" onClick={() => { setAskMergeAll(false); setMergeAllText(''); }}>Cancel</button>
              </div>
            </div>
          )}
          {showDupes && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginTop: '12px' }}>
              {dupGroups.map(g => (
                <div key={g.ids.join(',')} style={{ border: '1px solid var(--slate-200)', borderRadius: '8px', padding: '10px 12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '6px' }}>
                    <div style={{ fontSize: '12.5px', fontWeight: 700 }}>
                      <span className={`badge ${g.strength === 'strong' ? 'badge-danger' : 'badge-warning'}`} style={{ marginRight: '6px' }}>
                        {g.strength === 'strong' ? 'Very likely' : 'Check'}
                      </span>
                      {g.reason}
                    </div>
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      <button className="btn btn-primary btn-xs" onClick={() => openMerge(g.ids)}>Merge…</button>
                      <button className="btn btn-secondary btn-xs" onClick={() => hideDupGroup(g)} title="These are different people/teams — stop showing this">Not a duplicate</button>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {g.apps.map(a => (
                      <button key={a.applicationId} type="button" onClick={() => openDrawer(a.applicationId)}
                        style={{ textAlign: 'left', background: 'none', border: 'none', padding: '2px 0', cursor: 'pointer', fontSize: '12.5px', color: 'var(--slate-700)', wordBreak: 'break-word' }}>
                        <b style={{ color: 'var(--cyan-700)' }}>{a.applicationId}</b> · {a.applicantName} · {a.phone || 'no phone'} · {displayIdea(a) || '—'} · {stageLabel(a.stage)}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ── Bulk-action bar (slides in when selection > 0) ── */}
      {selectedCount > 0 && (
        <div style={{
          background: 'var(--navy-900)', color: '#fff', borderRadius: '10px',
          padding: '12px 18px', marginBottom: '16px',
          display: 'flex', alignItems: 'center', gap: '14px', flexWrap: 'wrap',
          boxShadow: '0 4px 16px rgba(10,34,64,.25)',
          animation: 'fadeIn .2s ease',
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div style={{
              width: '28px', height: '28px', borderRadius: '6px',
              background: 'rgba(255,255,255,.12)',
              display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Icon name="checkSquare" size={15} />
            </div>
            <span style={{ fontWeight: 700, fontSize: '14px' }}>
              {selectedCount} participant{selectedCount !== 1 ? 's' : ''} selected
            </span>
          </div>

          <div style={{ flex: 1, display: 'flex', gap: '8px', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
            <button
              className="btn btn-secondary btn-sm"
              style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', color: '#fff' }}
              onClick={() => setSelected(new Set())}
            >
              Clear Selection
            </button>

            {viewMode === 'applications' && selectedCount >= 2 && (
              <button
                className="btn btn-sm"
                style={{ background: 'var(--cyan-600)', border: 'none', color: '#fff', display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 700 }}
                onClick={() => openMerge([...selected].filter(id => allFilteredIds.includes(id)))}
                title="Combine duplicate registrations of the same person or team into one application"
              >
                <Icon name="members" size={14} />
                Merge {selectedCount} into one
              </button>
            )}

            {!confirmDelete ? (
              <button
                className="btn btn-sm"
                style={{
                  background: 'rgba(185,28,28,.85)', border: '1px solid rgba(185,28,28,.5)',
                  color: '#fff', display: 'flex', alignItems: 'center', gap: '6px'
                }}
                onClick={() => setConfirmDelete(true)}
              >
                <Icon name="trash" size={14} />
                Move to Trash
              </button>
            ) : (
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <span style={{ fontSize: '13px', color: 'rgba(255,255,255,.8)' }}>
                  Confirm delete {selectedCount} record{selectedCount !== 1 ? 's' : ''}?
                </span>
                <button
                  className="btn btn-sm"
                  style={{ background: 'var(--danger)', border: 'none', color: '#fff', fontWeight: 700 }}
                  onClick={handleTrash}
                >
                  Yes, Move to Trash
                </button>
                <button
                  className="btn btn-secondary btn-sm"
                  style={{ background: 'rgba(255,255,255,.1)', border: '1px solid rgba(255,255,255,.2)', color: '#fff' }}
                  onClick={() => setConfirmDelete(false)}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      <div className="table-card">
        <div className="table-toolbar">
          <div className="topbar-search grow" style={{ maxWidth: '300px' }}>
            <Icon name="search" />
            <input
              type="text"
              placeholder="Search Grant ID, name, idea..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select className="tbl-filter" value={yearFilter} onChange={(e) => setYearFilter(e.target.value)}>
            <option value="all">All Years / Batches</option>
            <option value="2026">2026 Cohort (Batch 2026-27)</option>
            <option value="2025">2025 Cohort (Batch 2025-26)</option>
            <option value="2024">2024 Cohort (Batch 2024-25)</option>
          </select>

          <select className="tbl-filter" value={stageFilter} onChange={(e) => setStageFilter(e.target.value)}>
            <option value="all">All Stages</option>
            {STAGES.map(s => (
              <option key={s.key} value={s.key}>{s.label}</option>
            ))}
          </select>
        </div>

        {/* Select-all info strip */}
        {someSelected && (
          <div style={{
            background: 'var(--cyan-50)', borderBottom: '1px solid var(--cyan-200)',
            padding: '8px 16px', fontSize: '13px', color: 'var(--cyan-700)',
            display: 'flex', alignItems: 'center', gap: '10px'
          }}>
            <Icon name="info" size={14} />
            <span>
              <strong>{selectedCount}</strong> of <strong>{filtered.length}</strong> visible rows selected.
            </span>
            {!allSelected && (
              <button
                style={{ color: 'var(--cyan-700)', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: '13px' }}
                onClick={toggleAll}
              >
                Select all {filtered.length} →
              </button>
            )}
            <button
              style={{ color: 'var(--slate-500)', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontSize: '13px', marginLeft: 'auto' }}
              onClick={() => setSelected(new Set())}
            >
              Clear
            </button>
          </div>
        )}

        <div className="tbl-scroll">
          {viewMode === 'applications' ? (
          <table className="data-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    ref={el => { if (el) el.indeterminate = someSelected && !allSelected; }}
                    onChange={toggleAll}
                    title={allSelected ? 'Deselect all' : 'Select all visible'}
                    style={{ cursor: 'pointer', width: '15px', height: '15px', accentColor: 'var(--cyan-600)' }}
                  />
                </th>
                <th>Grant ID</th>
                <th>Year / Batch</th>
                <th>Applicant Name</th>
                <th>Phone</th>
                <th>Idea / Startup</th>
                <th>Stage</th>
                <th>Status</th>
                <th>Created Date</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length > 0 ? (
                filtered.map(a => {
                  const yr = getAppYear(a);
                  const isSelected = selected.has(a.applicationId);
                  return (
                    <tr
                      key={a.applicationId}
                      style={{
                        background: isSelected ? 'var(--cyan-50)' : undefined,
                        outline: isSelected ? '1.5px solid var(--cyan-300)' : undefined,
                        outlineOffset: '-1px',
                      }}
                    >
                      <td style={{ textAlign: 'center' }}>
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleRow(a.applicationId)}
                          style={{ cursor: 'pointer', width: '15px', height: '15px', accentColor: 'var(--cyan-600)' }}
                        />
                      </td>
                      <td className="cell-id">{cleanAppId(a.applicationId)}</td>
                      <td>
                        <span className={`badge ${yr === '2026' ? 'badge-info' : yr === '2025' ? 'badge-warning' : 'badge-neutral'}`}>
                          {yr} ({a.batch || yr})
                        </span>
                      </td>
                      <td className="cell-strong">
                        <div>{a.applicantName}</div>
                        {(() => {
                          const linked = (usersByApp.get(a.applicationId) || []).filter(u => u.name && u.name !== a.applicantName);
                          if (linked.length > 0) {
                            return (
                              <div style={{ fontSize: '11px', color: 'var(--cyan-700)', fontWeight: 500, marginTop: '2px' }}>
                                Team: {linked.map(u => u.name).join(', ')}
                              </div>
                            );
                          }
                          return null;
                        })()}
                      </td>
                      <td>{a.phone}</td>
                      <td>{displayIdea(a) || '—'}</td>
                      <td><span className="badge badge-info">{stageLabel(a.stage)}</span></td>
                      <td><span className={`badge ${a.status === 'selected' ? 'badge-success' : 'badge-neutral'}`}>{a.status}</span></td>
                      <td>{fmtDate(a.createdDate)}</td>
                      <td>
                        <div style={{ display: 'flex', gap: '6px' }}>
                          <button className="btn btn-secondary btn-sm" onClick={() => openDrawer(a.applicationId)}>
                            <Icon name="eye" /> View
                          </button>
                          <button
                            className="btn btn-ghost btn-sm"
                            style={{ color: 'var(--danger)' }}
                            title="Move to trash"
                            onClick={() => {
                              setSelected(new Set([a.applicationId]));
                              setConfirmDelete(true);
                              setTimeout(() => window.scrollTo({ top: 0, behavior: 'smooth' }), 100);
                            }}
                          >
                            <Icon name="trash" size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="10" className="table-empty">
                    No applications found for the selected search and year filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Student Name</th>
                  <th>Mobile / Username</th>
                  <th>Role / Category</th>
                  <th>College / Institution</th>
                  <th>Linked Grant ID</th>
                  <th>Stage</th>
                  <th>Batch</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredStudents.length > 0 ? (
                  filteredStudents.map((s, idx) => (
                    <tr key={s.phone || s.applicationId || idx}>
                      <td className="cell-strong">
                        <div>{s.name}</div>
                        {s.email && <div style={{ fontSize: '11px', color: 'var(--slate-500)', fontWeight: 400 }}>{s.email}</div>}
                      </td>
                      <td style={{ fontFamily: 'var(--font-mono)' }}>{s.phone}</td>
                      <td>
                        <span className={`badge ${s.role === 'Primary Applicant' ? 'badge-info' : s.role === 'Team Co-Founder' ? 'badge-warning' : 'badge-neutral'}`}>
                          {s.role}
                        </span>
                      </td>
                      <td style={{ fontSize: '12.5px', color: 'var(--slate-600)' }}>{s.college || '—'}</td>
                      <td className="cell-id">
                        {s.applicationId ? (
                          <span
                            style={{ color: 'var(--cyan-700)', cursor: 'pointer', fontWeight: 700 }}
                            onClick={() => openDrawer(s.applicationId)}
                            title="Click to view full application details"
                          >
                            {cleanAppId(s.applicationId)}
                          </span>
                        ) : (
                          <span style={{ color: 'var(--slate-400)' }}>Standalone Account</span>
                        )}
                      </td>
                      <td>
                        <span className="badge badge-info">{stageLabel(s.stage)}</span>
                      </td>
                      <td>
                        <span className="badge badge-neutral">{s.batch}</span>
                      </td>
                      <td>
                        {s.applicationId ? (
                          <button className="btn btn-secondary btn-sm" onClick={() => openDrawer(s.applicationId)}>
                            <Icon name="eye" /> View
                          </button>
                        ) : (
                          <button className="btn btn-primary btn-sm" onClick={() => openModal('addApp')}>
                            <Icon name="plus" /> Assign App
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="8" className="table-empty">
                      No registered students found matching your filters.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

export default ApplicationsList;
