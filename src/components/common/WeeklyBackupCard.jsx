import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from './Icon';
import { downloadTextFile } from '../../services/excelService';
import {
  listSnapshots, getSnapshot, deleteSnapshot, runBackup, getLastBackupAt, getNextBackupDue,
  isAutoDownloadOn, setAutoDownload, backupFileName
} from '../../services/backupService';

const fmtWhen = (iso) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' +
    d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
};
const fmtSize = (n) => (n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB');

const WeeklyBackupCard = () => {
  const { db, updateDb, showToast } = useAuth();
  const [snaps, setSnaps] = useState([]);
  const [busy, setBusy] = useState(false);
  const [autoDl, setAutoDl] = useState(isAutoDownloadOn());
  const [last, setLast] = useState(getLastBackupAt());

  const refresh = async () => {
    setSnaps(await listSnapshots());
    setLast(getLastBackupAt());
  };
  useEffect(() => {
    refresh();
    const onDone = () => refresh();
    window.addEventListener('ced-backup-done', onDone);
    return () => window.removeEventListener('ced-backup-done', onDone);
  }, []);

  const next = getNextBackupDue();
  const overdue = !last || (next && new Date(next).getTime() <= Date.now());

  const handleBackupNow = async () => {
    setBusy(true);
    const res = await runBackup(db, { reason: 'manual', download: true, cloud: true });
    setBusy(false);
    if (res.ok) {
      const where = [res.localSaved && 'this browser', res.downloaded && 'Downloads', res.cloudSaved && 'cloud'].filter(Boolean).join(', ');
      showToast(`Backup saved (${where}).`, 'success');
    } else {
      showToast(res.error || 'Backup failed.', 'danger');
    }
    refresh();
  };

  const handleDownload = async (id) => {
    const s = await getSnapshot(id);
    if (!s) return;
    downloadTextFile(backupFileName(s.createdAt), JSON.stringify(s.data, null, 2), 'application/json');
  };

  const handleRestore = async (id) => {
    const s = await getSnapshot(id);
    if (!s?.data?.applications) { showToast('This backup could not be read.', 'danger'); return; }
    if (!window.confirm(`Restore the backup from ${fmtWhen(s.createdAt)}?\n\nThis replaces ALL current data (${(db.applications || []).length} applications) with the backup (${s.counts?.applications ?? '?'} applications) for everyone. A backup of the current data is taken first.`)) return;
    await runBackup(db, { reason: 'before-restore', download: false, cloud: false });
    updateDb(s.data, { immediate: true });
    showToast('Backup restored.', 'success');
    refresh();
  };

  const handleDelete = async (id) => {
    await deleteSnapshot(id);
    refresh();
  };

  return (
    <div className="card" style={{ padding: '20px', marginBottom: '24px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px', flexWrap: 'wrap', marginBottom: '12px' }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ fontSize: '16px', marginBottom: '4px' }}>Weekly Automatic Backup</h3>
          <p style={{ fontSize: '13px', color: 'var(--slate-500)', margin: 0 }}>
            Every 7 days, when an admin opens the app, a full copy of the data is saved in this browser,
            downloaded to this computer as a JSON file, and kept in the cloud.
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleBackupNow} disabled={busy}>
          <Icon name="download" /> {busy ? 'Backing up…' : 'Back up now'}
        </button>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(180px, 100%), 1fr))', gap: '10px', marginBottom: '12px' }}>
        <div style={{ background: 'var(--slate-50)', borderRadius: '8px', padding: '10px 12px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Last backup</div>
          <div style={{ fontSize: '13.5px', fontWeight: 700 }}>{last ? fmtWhen(last) : 'Never on this computer'}</div>
        </div>
        <div style={{ background: overdue ? 'var(--warning-bg, #fffbeb)' : 'var(--slate-50)', borderRadius: '8px', padding: '10px 12px' }}>
          <div style={{ fontSize: '11px', fontWeight: 700, color: 'var(--slate-400)', textTransform: 'uppercase' }}>Next backup</div>
          <div style={{ fontSize: '13.5px', fontWeight: 700 }}>{overdue ? 'Due now (runs shortly)' : fmtWhen(next)}</div>
        </div>
        <label style={{ background: 'var(--slate-50)', borderRadius: '8px', padding: '10px 12px', display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontSize: '13px' }}>
          <input type="checkbox" checked={autoDl} onChange={e => { setAutoDl(e.target.checked); setAutoDownload(e.target.checked); }} />
          Also download the file automatically
        </label>
      </div>

      <div style={{ fontWeight: 700, fontSize: '13px', marginBottom: '6px' }}>Saved in this browser ({snaps.length} of 8 kept)</div>
      {snaps.length === 0 ? (
        <div style={{ fontSize: '12.5px', color: 'var(--slate-500)' }}>No backups saved in this browser yet.</div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {snaps.map(s => (
            <div key={s.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap', border: '1px solid var(--slate-200)', borderRadius: '8px', padding: '8px 10px' }}>
              <div style={{ fontSize: '12.5px', minWidth: 0 }}>
                <b>{fmtWhen(s.createdAt)}</b>
                <span style={{ color: 'var(--slate-500)' }}>
                  {' · '}{s.reason === 'weekly' ? 'Weekly' : s.reason === 'before-restore' ? 'Before restore' : 'Manual'}
                  {' · '}{s.counts?.applications ?? 0} applications · {fmtSize(s.size || 0)}
                </span>
              </div>
              <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                <button className="btn btn-secondary btn-xs" onClick={() => handleDownload(s.id)}>Download</button>
                <button className="btn btn-secondary btn-xs" onClick={() => handleRestore(s.id)}>Restore</button>
                <button className="btn btn-ghost btn-xs" style={{ color: 'var(--danger)' }} onClick={() => handleDelete(s.id)} title="Delete this saved copy">
                  <Icon name="trashBin" size={12} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default WeeklyBackupCard;
