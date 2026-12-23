import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { stageLabel, fmtDate } from '../../services/utils';
import { displayIdea } from '../../services/reportUtils';
import { isDriveUrl, listAllPpts, pptFolderName, DRIVE_FOLDER_URL } from '../../services/driveService';

// Pitch decks of every startup, read live from the CED Google Drive folder (one folder per Grant ID).
const DocumentsView = () => {
  const { db, openDrawer, navigate } = useAuth();
  const applications = db.applications || [];
  const scriptUrl = db.meta?.driveUploadUrl || '';
  const connected = isDriveUrl(scriptUrl);

  const [folders, setFolders] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all | has | missing

  const load = useCallback(async () => {
    if (!connected) return;
    setLoading(true); setError('');
    try { setFolders(await listAllPpts(scriptUrl)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [connected, scriptUrl]);

  useEffect(() => { load(); }, [load]);

  const rows = useMemo(() => applications.map(a => {
    const files = folders[pptFolderName(a.applicationId)] || [];
    const legacy = a.pitchLink || a.data?.pitchLink || '';
    return { app: a, latest: files[0] || null, count: files.length, legacy, has: files.length > 0 || Boolean(legacy) };
  }), [applications, folders]);

  const withDeck = rows.filter(r => r.has).length;
  const q = search.trim().toLowerCase();
  const shown = rows.filter(r => {
    if (filter === 'has' && !r.has) return false;
    if (filter === 'missing' && r.has) return false;
    if (!q) return true;
    const a = r.app;
    return [a.applicantName, displayIdea(a), a.applicationId, a.phone].some(v => String(v || '').toLowerCase().includes(q));
  });

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Pitch Decks</h1>
          <div className="desc">Students upload their PPT; files are kept only in the CED Google Drive folder, one folder per Grant ID.</div>
        </div>
        <div className="page-actions">
          <a className="btn btn-secondary" href={DRIVE_FOLDER_URL} target="_blank" rel="noreferrer">
            <Icon name="externalLink" size={14} /> Open Drive folder
          </a>
          <button className="btn btn-primary" onClick={load} disabled={!connected || loading}>
            <Icon name="refresh" size={14} /> {loading ? 'Loading…' : 'Refresh'}
          </button>
        </div>
      </div>

      {!connected && (
        <div className="callout callout-warning" style={{ marginBottom: 16 }}>
          <Icon name="info" size={16} />
          <span>Drive is not connected, so uploaded decks cannot be listed. <button className="btn btn-ghost btn-xs" onClick={() => navigate('settings')}>Open Settings → Google Drive</button></span>
        </div>
      )}
      {error && <div className="callout callout-danger" style={{ marginBottom: 16 }}><span>{error}</span></div>}

      <div className="stat-grid" style={{ marginBottom: 16 }}>
        <div className="stat-card"><div className="val">{rows.length}</div><div className="lbl">Startups</div></div>
        <div className="stat-card"><div className="val">{withDeck}</div><div className="lbl">Pitch deck received</div></div>
        <div className="stat-card"><div className="val">{rows.length - withDeck}</div><div className="lbl">No pitch deck</div></div>
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <div className="topbar-search grow" style={{ maxWidth: '300px' }}>
            <Icon name="search" />
            <input placeholder="Search founder, Grant ID or phone" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <select className="tbl-filter" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">All startups</option>
            <option value="has">Pitch deck received</option>
            <option value="missing">Pitch deck missing</option>
          </select>
        </div>
        <div className="tbl-scroll">
          <table className="data-table">
            <thead>
              <tr><th>Founder</th><th>Grant ID</th><th>Stage</th><th>Pitch deck</th></tr>
            </thead>
            <tbody>
              {shown.map(({ app: a, latest, count, legacy }) => (
                <tr key={a.applicationId}>
                  <td>
                    <button className="link-btn" onClick={() => openDrawer(a.applicationId)}>{a.applicantName}</button>
                    {displayIdea(a) && <div className="muted-sm">{displayIdea(a)}</div>}
                  </td>
                  <td className="mono">{a.applicationId}</td>
                  <td>{stageLabel(a.stage)}</td>
                  <td>
                    {latest ? (
                      <a href={latest.url} target="_blank" rel="noreferrer" className="deck-link">
                        <Icon name="documents" size={13} /> {latest.name}
                        <span className="muted-sm"> · {fmtDate(String(latest.updated || '').slice(0, 10))}{count > 1 ? ` · ${count} versions` : ''}</span>
                      </a>
                    ) : legacy ? (
                      <a href={legacy} target="_blank" rel="noreferrer" className="deck-link">
                        <Icon name="externalLink" size={13} /> Earlier link
                      </a>
                    ) : (
                      <span className="badge badge-warning">Not uploaded</span>
                    )}
                  </td>
                </tr>
              ))}
              {!shown.length && (
                <tr><td colSpan={4} style={{ textAlign: 'center', padding: 24, color: 'var(--slate-500)' }}>No startups match.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default DocumentsView;
