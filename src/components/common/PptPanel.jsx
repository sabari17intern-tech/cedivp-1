import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from './Icon';
import { fmtDate } from '../../services/utils';
import {
  isDriveUrl, isPptFile, listPpts, uploadPpt, fileToBase64, PPT_ACCEPT, PPT_MAX_BYTES
} from '../../services/driveService';

const mb = (n) => `${(Number(n || 0) / (1024 * 1024)).toFixed(1)} MB`;

// Pitch deck files of one startup, read live from Drive (nothing is kept in the database).
export function usePptFiles(app) {
  const { db } = useAuth();
  const scriptUrl = db.meta?.driveUploadUrl || '';
  const connected = isDriveUrl(scriptUrl);
  const grantId = app?.applicationId;
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    if (!connected || !grantId) return;
    setLoading(true); setError('');
    try { setFiles(await listPpts(scriptUrl, grantId)); }
    catch (e) { setError(e.message); }
    finally { setLoading(false); }
  }, [connected, scriptUrl, grantId]);

  useEffect(() => { load(); }, [load]);
  return { files, loading, error, load, connected, scriptUrl, grantId };
}

// Upload + list of a startup's pitch deck in the CED Google Drive folder.
const PptPanel = ({ app, canUpload = false, compact = false }) => {
  const { showToast } = useAuth();
  const { files, loading, error, load, connected, scriptUrl, grantId } = usePptFiles(app);
  const legacyLink = app?.pitchLink || app?.data?.pitchLink || '';
  const [busy, setBusy] = useState(false);
  const inputRef = useRef(null);

  const onPick = async (e) => {
    const file = e.target.files && e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!isPptFile(file)) {
      showToast(`Choose a PPT, PPTX or PDF file up to ${mb(PPT_MAX_BYTES)}.`, 'warning');
      return;
    }
    setBusy(true);
    try {
      const base64 = await fileToBase64(file);
      await uploadPpt(scriptUrl, grantId, { name: file.name, mimeType: file.type || 'application/octet-stream', base64 });
      showToast('Pitch deck uploaded to Drive.', 'success');
      await load();
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  if (!app) return null;

  return (
    <div className="ppt-panel">
      {!connected && (
        <div className="callout callout-warning" style={{ marginBottom: 12 }}>
          <Icon name="info" size={16} />
          <span>Pitch deck uploads are not switched on yet. {canUpload ? 'Please try again later.' : 'Add the Drive upload link in Settings → Google Drive.'}</span>
        </div>
      )}

      {canUpload && connected && (
        <div className="ppt-drop">
          <div>
            <b>Upload your pitch deck</b>
            <div className="muted">PPT, PPTX or PDF · up to {mb(PPT_MAX_BYTES)} · saved to the CED Google Drive</div>
          </div>
          <input ref={inputRef} type="file" accept={PPT_ACCEPT} onChange={onPick} hidden />
          <button className="btn btn-primary" disabled={busy} onClick={() => inputRef.current?.click()}>
            <Icon name="upload" size={14} /> {busy ? 'Uploading…' : files.length ? 'Upload new version' : 'Choose file'}
          </button>
        </div>
      )}

      {connected && (
        <div className="ppt-list">
          {loading && <div className="muted" style={{ padding: 8 }}>Loading from Drive…</div>}
          {error && <div className="callout callout-danger" style={{ margin: '8px 0' }}><span>{error}</span></div>}
          {!loading && !error && !files.length && (
            <div className="muted" style={{ padding: 8 }}>No pitch deck uploaded yet.</div>
          )}
          {files.slice(0, compact ? 1 : files.length).map((f, i) => (
            <a key={f.id || f.url} className="ppt-row" href={f.url} target="_blank" rel="noreferrer">
              <Icon name="documents" size={16} />
              <span className="ppt-name">{f.name}</span>
              {i === 0 && <span className="badge badge-success">Latest</span>}
              <span className="muted ppt-meta">{f.updated ? fmtDate(String(f.updated).slice(0, 10)) : ''} · {mb(f.size)}</span>
              <Icon name="externalLink" size={13} />
            </a>
          ))}
          {connected && !compact && (
            <button className="btn btn-ghost btn-xs" onClick={load} disabled={loading} style={{ marginTop: 6 }}>
              <Icon name="refresh" size={12} /> Refresh
            </button>
          )}
        </div>
      )}

      {legacyLink && (
        <a className="ppt-row legacy" href={legacyLink} target="_blank" rel="noreferrer">
          <Icon name="externalLink" size={14} />
          <span className="ppt-name">Earlier pitch deck link</span>
          <span className="muted ppt-meta">{legacyLink.length > 48 ? legacyLink.slice(0, 48) + '…' : legacyLink}</span>
        </a>
      )}
    </div>
  );
};

export default PptPanel;
