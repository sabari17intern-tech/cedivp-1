// Weekly automatic backup.
// - A snapshot of the whole database is kept in this browser (IndexedDB, last 8 kept).
// - A JSON file is downloaded to this computer (can be switched off).
// - One rolling copy is also kept in the cloud (Supabase ivp_app_state row id 2 — the live data is row 1).
import { supabase, withTimeout } from './supabase.js';
import { downloadTextFile } from './excelService.js';

const IDB_NAME = 'ced-backups';
const STORE = 'snapshots';
const KEEP = 8;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
const LAST_KEY = 'ced_last_weekly_backup';
const AUTO_DL_KEY = 'ced_backup_autodownload';
export const CLOUD_BACKUP_ROW_ID = 2;

const openIdb = () => new Promise((resolve, reject) => {
  if (typeof indexedDB === 'undefined') { reject(new Error('This browser cannot store backups.')); return; }
  const req = indexedDB.open(IDB_NAME, 1);
  req.onupgradeneeded = () => {
    const d = req.result;
    if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' });
  };
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const tx = async (mode, fn) => {
  const d = await openIdb();
  return new Promise((resolve, reject) => {
    const t = d.transaction(STORE, mode);
    const store = t.objectStore(STORE);
    let result;
    Promise.resolve(fn(store)).then(r => { result = r; });
    t.oncomplete = () => { d.close(); resolve(result); };
    t.onerror = () => { d.close(); reject(t.error); };
  });
};

const reqP = (r) => new Promise((resolve, reject) => { r.onsuccess = () => resolve(r.result); r.onerror = () => reject(r.error); });

export const summarize = (db) => ({
  applications: (db?.applications || []).length,
  members: (db?.members || []).length,
  users: (db?.users || []).length,
  trash: (db?.trash || []).length
});

/** List local snapshots, newest first (without the data itself). */
export async function listSnapshots() {
  try {
    const all = await tx('readonly', store => reqP(store.getAll()));
    return (all || [])
      .map(({ data, ...rest }) => rest)
      .sort((a, b) => String(b.id).localeCompare(String(a.id)));
  } catch (e) {
    return [];
  }
}

export async function getSnapshot(id) {
  return tx('readonly', store => reqP(store.get(id)));
}

export async function deleteSnapshot(id) {
  return tx('readwrite', store => reqP(store.delete(id)));
}

async function saveSnapshot(db, reason) {
  const createdAt = new Date().toISOString();
  const json = JSON.stringify(db);
  const snap = { id: createdAt, createdAt, reason, size: json.length, counts: summarize(db), data: JSON.parse(json) };
  await tx('readwrite', store => reqP(store.put(snap)));
  // Keep only the newest KEEP snapshots
  const list = await listSnapshots();
  for (const old of list.slice(KEEP)) {
    try { await deleteSnapshot(old.id); } catch (e) {}
  }
  return { snap, json };
}

export const getLastBackupAt = () => {
  try { return localStorage.getItem(LAST_KEY) || ''; } catch (e) { return ''; }
};
export const getNextBackupDue = () => {
  const last = getLastBackupAt();
  return last ? new Date(new Date(last).getTime() + WEEK_MS).toISOString() : '';
};
export const isAutoDownloadOn = () => {
  try { return localStorage.getItem(AUTO_DL_KEY) !== 'off'; } catch (e) { return true; }
};
export const setAutoDownload = (on) => {
  try { localStorage.setItem(AUTO_DL_KEY, on ? 'on' : 'off'); } catch (e) {}
};

export const backupFileName = (iso = new Date().toISOString()) =>
  `ced-grant-backup-${iso.slice(0, 10)}.json`;

/**
 * Take a backup now. Returns { ok, localSaved, downloaded, cloudSaved, error }.
 */
export async function runBackup(db, { reason = 'manual', download = true, cloud = true } = {}) {
  if (!db || !Array.isArray(db.applications) || db.applications.length === 0) {
    return { ok: false, error: 'Nothing to back up yet.' };
  }
  const out = { ok: false, localSaved: false, downloaded: false, cloudSaved: false };
  let json = '';
  try {
    const r = await saveSnapshot(db, reason);
    json = r.json;
    out.localSaved = true;
  } catch (e) {
    json = JSON.stringify(db);
    out.error = 'Could not save in this browser: ' + (e?.message || e);
  }
  if (download) {
    try {
      downloadTextFile(backupFileName(), JSON.stringify(JSON.parse(json), null, 2), 'application/json');
      out.downloaded = true;
    } catch (e) {}
  }
  if (cloud && supabase) {
    try {
      const res = await withTimeout(
        supabase.from('ivp_app_state').upsert({
          id: CLOUD_BACKUP_ROW_ID,
          data: { ...JSON.parse(json), _backup: { of: 1, at: new Date().toISOString(), reason } },
          updated_at: new Date().toISOString()
        }, { onConflict: 'id' }),
        15000
      );
      out.cloudSaved = !res?.error;
    } catch (e) {}
  }
  out.ok = out.localSaved || out.downloaded || out.cloudSaved;
  if (out.ok) {
    try { localStorage.setItem(LAST_KEY, new Date().toISOString()); } catch (e) {}
    try { window.dispatchEvent(new CustomEvent('ced-backup-done')); } catch (e) {}
  }
  return out;
}

/** Run the weekly backup if 7 days have passed since the last one on this computer. */
export async function runWeeklyBackupIfDue(db) {
  const last = getLastBackupAt();
  if (last && Date.now() - new Date(last).getTime() < WEEK_MS) return null;
  return runBackup(db, { reason: 'weekly', download: isAutoDownloadOn(), cloud: true });
}
