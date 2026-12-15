export const STAGES = [
  { key: 'registration', label: 'Registration', short: 'Register', pct: 6 },
  { key: 'bootcamp', label: 'Bootcamp', short: 'Bootcamp', pct: 15 },
  { key: 'ced_evaluation', label: 'CED Evaluation', short: 'CED Eval', pct: 30 },
  { key: 'data_collection', label: 'Data Collection', short: 'Data', pct: 45 },
  { key: 'ced_final', label: 'CED Final Evaluation', short: 'Final Eval', pct: 55 },
  { key: 'edi_evaluation', label: 'Grant Review', short: 'Review', pct: 65 },
  { key: 'approval', label: 'Voucher 1', short: 'Voucher 1', pct: 75 },
  { key: 'grant_phase1', label: 'Phase 1', short: 'Phase 1', pct: 85 },
  { key: 'grant_phase2', label: 'Phase 2', short: 'Phase 2', pct: 92 },
  { key: 'grant_phase3', label: 'Phase 3', short: 'Phase 3', pct: 97 },
  { key: 'completed', label: 'Voucher 2', short: 'Voucher 2', pct: 100 },
];

export const STAGE_KEYS = STAGES.map(s => s.key);
export const STAGE_MAP = STAGES.reduce((acc, s) => { acc[s.key] = s; return acc; }, {});

export const STATUS_META = {
  pending: { label: 'Pending', cls: 'badge-neutral' },
  in_progress: { label: 'In Progress', cls: 'badge-info' },
  verified: { label: 'Verified', cls: 'badge-success' },
  returned_for_correction: { label: 'Returned for Correction', cls: 'badge-warning' },
  selected: { label: 'Selected', cls: 'badge-success' },
  waiting: { label: 'Waiting', cls: 'badge-warning' },
  rejected: { label: 'Rejected', cls: 'badge-danger' },
  not_attended: { label: 'Not Attended', cls: 'badge-warning' },
  on_hold: { label: 'On Hold', cls: 'badge-neutral' },
  approved: { label: 'Approved', cls: 'badge-success' },
  completed: { label: 'Completed', cls: 'badge-success' },
  scheduled: { label: 'Scheduled', cls: 'badge-info' },
  cancelled: { label: 'Cancelled', cls: 'badge-danger' },
  rescheduled: { label: 'Rescheduled', cls: 'badge-warning' },
  released: { label: 'Released', cls: 'badge-success' },
  not_submitted: { label: 'Not Submitted', cls: 'badge-neutral' },
  submitted: { label: 'Submitted', cls: 'badge-info' },
  under_evaluation: { label: 'Under Evaluation', cls: 'badge-info' },
};

export const SECTORS = ['Agritech', 'Healthtech', 'Fintech', 'EdTech', 'CleanTech', 'Manufacturing', 'Textiles', 'Food Processing', 'Logistics', 'IoT & Hardware', 'Biotechnology', 'Retail Tech', 'SaaS / Software'];
export const DEFAULT_BATCHES = ['2024-25', '2025-26', '2026-27'];
export const CURRENT_BATCH = '2026-27';

export function pad(n, len = 2) {
  let str = String(n);
  while (str.length < len) str = '0' + str;
  return str;
}

export function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

export function fmtDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + (String(dateStr).length <= 10 ? 'T00:00:00' : ''));
  if (isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function getAppYear(app) {
  if (!app) return '2026';
  if (app.applicationId) {
    const m = String(app.applicationId).match(/GRT-(\d{4})/i);
    if (m) return m[1];
  }
  if (app.createdDate) {
    const yr = String(app.createdDate).slice(0, 4);
    if (/^\d{4}$/.test(yr)) return yr;
  }
  if (app.batch) {
    const m = String(app.batch).match(/^(\d{4})/);
    if (m) return m[1];
  }
  return '2026';
}

export function fmtDateTime(ts) {
  if (!ts) return '—';
  const d = new Date(ts);
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
}

export function fmtRelative(ts) {
  if (!ts) return '—';
  const diff = Date.now() - ts;
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'Just now';
  if (min < 60) return min + ' min ago';
  const hr = Math.floor(min / 60);
  if (hr < 24) return hr + ' hr ago';
  const day = Math.floor(hr / 24);
  if (day === 1) return 'Yesterday';
  if (day < 7) return day + ' days ago';
  return fmtDate(new Date(ts).toISOString().slice(0, 10));
}

export function fmtMoney(n) {
  const num = Number(n) || 0;
  return '₹' + num.toLocaleString('en-IN');
}

export function esc(s) {
  if (s === undefined || s === null) return '';
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

export function validEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export function validPhone(v) {
  return /^[6-9]\d{9}$/.test(String(v).replace(/\D/g, '').slice(-10));
}

export function stageIndex(key) {
  let k = key;
  if (k === 'grant_review') k = 'edi_evaluation';
  if (k === 'grant_approval') k = 'approval';
  if (k === 'phase1') k = 'grant_phase1';
  if (k === 'phase2') k = 'grant_phase2';
  if (k === 'phase3') k = 'grant_phase3';
  const i = STAGE_KEYS.indexOf(k);
  return i < 0 ? 0 : i;
}

export function stagePct(key) {
  let k = key;
  if (k === 'grant_review') k = 'edi_evaluation';
  if (k === 'grant_approval') k = 'approval';
  if (k === 'phase1') k = 'grant_phase1';
  if (k === 'phase2') k = 'grant_phase2';
  if (k === 'phase3') k = 'grant_phase3';
  const s = STAGE_MAP[k];
  return s ? s.pct : 0;
}

export function stageLabel(key) {
  let k = key;
  if (k === 'grant_review') k = 'edi_evaluation';
  if (k === 'grant_approval') k = 'approval';
  if (k === 'phase1') k = 'grant_phase1';
  if (k === 'phase2') k = 'grant_phase2';
  if (k === 'phase3') k = 'grant_phase3';
  const s = STAGE_MAP[k];
  return s ? s.label : 'Registration';
}

export function waLink(phone, text) {
  const p = String(phone || '').replace(/\D/g, '');
  const full = p.length === 10 ? '91' + p : p;
  return 'https://wa.me/' + full + '?text=' + encodeURIComponent(text || '');
}


export function cleanCollegeName(name) {
  if (!name) return 'Institution / College';
  return String(name).trim();
}

export function cleanAppId(id) {
  if (!id) return '';
  return String(id).replace(/^GRT-\d{4}-\d{2}-/i, '').replace(/^GRT-/i, '');
}

export function isSameCollege(c1, c2) {
  if (!c1 || !c2) return false;
  const s1 = String(c1).toLowerCase().replace(/[^a-z0-9]/g, '');
  const s2 = String(c2).toLowerCase().replace(/[^a-z0-9]/g, '');
  return s1.length > 2 && (s1 === s2 || s1.includes(s2) || s2.includes(s1));
}

export function normalizePhone10(val) {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : '';
}

/**
 * Resolve the logged-in student's own application in strict priority order:
 * 1. Exact linkedApplicationId (verified not to belong to a different person)
 * 2. Exact linkedMemberId
 * 3. Exact 10-digit mobile number (never matches empty/non-digit strings)
 * 4. Exact email address
 * Never falls back to matching by applicantName alone or returning a team leader's page.
 */
export function resolveStudentApplication(applications, currentUser) {
  if (!Array.isArray(applications) || !currentUser) return null;

  const userPhone = normalizePhone10(currentUser.phone) || normalizePhone10(currentUser.username);
  const userEmail = currentUser.email ? String(currentUser.email).trim().toLowerCase() : '';
  const userName = currentUser.name ? String(currentUser.name).trim().toLowerCase() : '';

  const belongsToUser = (a) => {
    if (!a) return false;
    const appPhone = normalizePhone10(a.phone);
    const appEmail = a.email ? String(a.email).trim().toLowerCase() : '';
    const appName = a.applicantName ? String(a.applicantName).trim().toLowerCase() : '';
    if (userPhone && appPhone && userPhone === appPhone) return true;
    if (userEmail && appEmail && userEmail === appEmail) return true;
    // Only allow name-only match when neither phone nor email conflicts
    const phoneConflicts = Boolean(userPhone && appPhone && userPhone !== appPhone);
    const emailConflicts = Boolean(userEmail && appEmail && userEmail !== appEmail);
    if (!phoneConflicts && !emailConflicts && userName && appName && userName === appName) return true;
    // If user has no identifying info to conflict, allow linked ID
    if (!userPhone && !userEmail && !userName) return true;
    return false;
  };

  const linkedAppId = currentUser.linkedApplicationId ? String(currentUser.linkedApplicationId).trim().toLowerCase() : '';
  if (linkedAppId) {
    const byAppId = applications.find(a => a && a.applicationId && String(a.applicationId).trim().toLowerCase() === linkedAppId);
    if (byAppId && belongsToUser(byAppId)) return byAppId;
  }

  const linkedMemId = currentUser.linkedMemberId ? String(currentUser.linkedMemberId).trim().toLowerCase() : '';
  if (linkedMemId) {
    const byMemId = applications.find(a => a && a.memberId && String(a.memberId).trim().toLowerCase() === linkedMemId);
    if (byMemId && belongsToUser(byMemId)) return byMemId;
  }

  if (userPhone) {
    const byPhone = applications.find(a => a && normalizePhone10(a.phone) === userPhone);
    if (byPhone) return byPhone;
  }

  if (userEmail) {
    const byEmail = applications.find(a => a && a.email && String(a.email).trim().toLowerCase() === userEmail);
    if (byEmail) return byEmail;
  }

  return null;
}
