/**
 * CED Grant app → Google Drive helper (Google Apps Script).
 *
 * - Students' pitch decks (PPT / PPTX / PDF) are saved in a sub-folder per Grant ID
 *   inside the CED Drive folder. The app lists them from here; nothing about the
 *   file is stored in the app's database.
 * - Report files (Excel) from the Reports page are saved in the main folder.
 *
 * One-time setup (by someone who owns or can edit the Drive folder):
 *   1. Open https://script.google.com → New project. Paste this whole file.
 *   2. Deploy → New deployment → type "Web app".
 *        Execute as: Me
 *        Who has access: Anyone
 *   3. Authorise when asked, then copy the Web app URL (ends in /exec).
 *   4. In the CED app: Settings → Google Drive → paste the URL → Save.
 *   After editing this file later: Deploy → Manage deployments → Edit → New version.
 *
 * Note: anyone who has the /exec URL can add files and see the list of pitch-deck
 * links (not delete anything). Uploaded decks are set to "anyone with the link can
 * view" so reviewers can open them. Keep the URL inside the app's Settings only.
 */
var FOLDER_ID = '1uW33s_j7C4qc6xMVlOWj1HCdLxOsSglu';
var ALLOWED = /\.(pptx?|pdf|xlsx)$/i;

function root() { return DriveApp.getFolderById(FOLDER_ID); }

function safeName(s) { return String(s || '').replace(/[^\w.-]/g, '_').slice(0, 80); }

function subFolder(name, create) {
  var it = root().getFoldersByName(name);
  if (it.hasNext()) return it.next();
  return create ? root().createFolder(name) : null;
}

function fileInfo(f) {
  return { id: f.getId(), name: f.getName(), url: f.getUrl(), size: f.getSize(), updated: f.getLastUpdated().toISOString() };
}

function listFolder(folder) {
  var out = [];
  if (!folder) return out;
  var it = folder.getFiles();
  while (it.hasNext()) {
    var f = it.next();
    if (!f.isTrashed()) out.push(fileInfo(f));
  }
  return out;
}

function doPost(e) {
  try {
    var body = JSON.parse(e.postData.contents);
    if (!body.name || !body.base64) return reply({ ok: false, error: 'Missing file.' });
    if (!ALLOWED.test(body.name)) return reply({ ok: false, error: 'Only PPT, PPTX or PDF files are allowed.' });
    var blob = Utilities.newBlob(Utilities.base64Decode(body.base64), body.mimeType || 'application/octet-stream', body.name);
    var file;
    if (body.action === 'upload') {
      var folderName = safeName(body.folder);
      if (!folderName) return reply({ ok: false, error: 'Missing Grant ID.' });
      file = subFolder(folderName, true).createFile(blob);
      file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
    } else {
      file = root().createFile(blob);
    }
    return reply({ ok: true, id: file.getId(), url: file.getUrl() });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  try {
    var p = (e && e.parameter) || {};
    if (p.action === 'list') {
      return reply({ ok: true, files: listFolder(subFolder(safeName(p.folder), false)) });
    }
    if (p.action === 'listAll') {
      var folders = {};
      var it = root().getFolders();
      while (it.hasNext()) {
        var f = it.next();
        folders[f.getName()] = listFolder(f);
      }
      return reply({ ok: true, folders: folders });
    }
    return reply({ ok: true, message: 'CED Drive helper is running.' });
  } catch (err) {
    return reply({ ok: false, error: String(err) });
  }
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
