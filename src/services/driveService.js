// Talks to the Apps Script web app in database/drive-upload.gs (its /exec URL is kept in Settings).
// Files live only in the CED Google Drive folder: one sub-folder per Grant ID for pitch decks.
// Nothing about the file is written to Supabase; the app asks Drive for the list each time.

export const DRIVE_FOLDER_ID = '1uW33s_j7C4qc6xMVlOWj1HCdLxOsSglu';
export const DRIVE_FOLDER_URL = `https://drive.google.com/drive/folders/${DRIVE_FOLDER_ID}`;

export const PPT_MAX_BYTES = 25 * 1024 * 1024;
export const PPT_ACCEPT = '.ppt,.pptx,.pdf';

export const isDriveUrl = (url) => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(String(url || '').trim());

export const isPptFile = (file) =>
  Boolean(file) && /\.(pptx?|pdf)$/i.test(String(file.name || '')) && Number(file.size || 0) > 0 && Number(file.size) <= PPT_MAX_BYTES;

export const pptFolderName = (grantId) => String(grantId || '').trim().replace(/[^\w.-]/g, '_');

const NOT_SET = 'Drive is not connected yet. An admin must add the Drive upload link in Settings → Google Drive.';

async function readReply(res) {
  let out;
  try { out = await res.json(); } catch { throw new Error('Drive did not answer. Check the Apps Script deployment allows "Anyone".'); }
  if (!out || !out.ok) throw new Error(out?.error || 'Drive request failed.');
  return out;
}

// text/plain keeps this a "simple" request, so the browser skips the CORS preflight Apps Script cannot answer.
const post = async (scriptUrl, payload) => {
  if (!isDriveUrl(scriptUrl)) throw new Error(NOT_SET);
  const res = await fetch(String(scriptUrl).trim(), {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify(payload)
  });
  return readReply(res);
};

// Report files (Excel) into the main folder.
export const uploadToDrive = (scriptUrl, { name, mimeType, base64 }) => post(scriptUrl, { name, mimeType, base64 });

// A startup's pitch deck into its own Grant ID folder.
export const uploadPpt = (scriptUrl, grantId, { name, mimeType, base64 }) =>
  post(scriptUrl, { action: 'upload', folder: pptFolderName(grantId), name, mimeType, base64 });

const byNewest = (files) => [...(files || [])].sort((a, b) => String(b.updated || '').localeCompare(String(a.updated || '')));

export async function listPpts(scriptUrl, grantId) {
  if (!isDriveUrl(scriptUrl)) throw new Error(NOT_SET);
  const res = await fetch(`${String(scriptUrl).trim()}?action=list&folder=${encodeURIComponent(pptFolderName(grantId))}`);
  const out = await readReply(res);
  return byNewest(out.files);
}

// { [grantId]: files[] } for every startup folder (admin Documents page).
export async function listAllPpts(scriptUrl) {
  if (!isDriveUrl(scriptUrl)) throw new Error(NOT_SET);
  const res = await fetch(`${String(scriptUrl).trim()}?action=listAll`);
  const out = await readReply(res);
  const map = {};
  Object.entries(out.folders || {}).forEach(([k, files]) => { map[k] = byNewest(files); });
  return map;
}

export const fileToBase64 = (file) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1] || '');
  r.onerror = () => reject(new Error('Could not read the file.'));
  r.readAsDataURL(file);
});
