// The workflow starts at Registration and goes straight to CED Evaluation (Round 1 pitching).
export const STAGES = [
  { key: 'registration', label: 'Registration', short: 'Registered', pct: 10 },
  { key: 'ced_evaluation', label: 'CED Evaluation', short: 'CED Eval', pct: 25 },
  { key: 'data_collection', label: 'Data Collection', short: 'Data', pct: 40 },
  { key: 'ced_final', label: 'CED Final Evaluation', short: 'Final Eval', pct: 52 },
  { key: 'edi_evaluation', label: 'Grant Review', short: 'Review', pct: 62 },
  { key: 'approval', label: 'Voucher 1', short: 'Voucher 1', pct: 72 },
  { key: 'grant_phase1', label: 'Phase 1', short: 'Phase 1', pct: 82 },
  { key: 'grant_phase2', label: 'Phase 2', short: 'Phase 2', pct: 90 },
  { key: 'grant_phase3', label: 'Phase 3', short: 'Phase 3', pct: 96 },
  { key: 'completed', label: 'Voucher 2', short: 'Voucher 2', pct: 100 },
];

export const STAGE_KEYS = STAGES.map(s => s.key);
export const STAGE_MAP = STAGES.reduce((acc, s) => { acc[s.key] = s; return acc; }, {});

// Old stage names still found in saved data / history → current stage.
export const STAGE_ALIASES = {
  bootcamp: 'registration',          // retired step key still found in old saved data
  application: 'registration',
  pitching: 'ced_evaluation',
  ced_verification: 'data_collection',
  ced_pitching: 'ced_final',
  ced_decision: 'ced_final',
  funding_application: 'ced_final',
  edi_forwarding: 'edi_evaluation',
  grant_review: 'edi_evaluation',
  grant_approval: 'approval',
  phase1: 'grant_phase1',
  phase2: 'grant_phase2',
  phase3: 'grant_phase3'
};
export function normalizeStage(key) {
  if (STAGE_MAP[key]) return key;
  return STAGE_ALIASES[key] || 'registration';
}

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

export function validEmail(v) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);
}

export function validPhone(v) {
  return /^[6-9]\d{9}$/.test(String(v).replace(/\D/g, '').slice(-10));
}

export function stageIndex(key) {
  return STAGE_KEYS.indexOf(normalizeStage(key));
}

export function stagePct(key) {
  return STAGE_MAP[normalizeStage(key)].pct;
}

export function stageLabel(key) {
  return STAGE_MAP[normalizeStage(key)].label;
}

export function waLink(phone, text) {
  const p = String(phone || '').replace(/\D/g, '');
  const full = p.length === 10 ? '91' + p : p;
  return 'https://wa.me/' + full + '?text=' + encodeURIComponent(text || '');
}


export function cleanAppId(id) {
  if (!id) return '';
  return String(id).replace(/^GRT-\d{4}-\d{2}-/i, '').replace(/^GRT-/i, '');
}

// Returns a lower-cased email only if it looks real. Placeholders such as "-", "NA", "n/a" return ''
// so they can never be used to match two different students together.
export function normalizeEmail(val) {
  const e = String(val || '').trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) ? e : '';
}

export function normalizePhone10(val) {
  if (!val) return '';
  const digits = String(val).replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : '';
}

/** True when member `m` belongs to the team of application `app`. */
export function memberBelongsToApp(m, app) {
  if (!m || !app) return false;
  if (m.active === false) return false;
  if (m.teamId && (m.teamId === app.teamId || m.teamId === app.applicationId)) return true;
  return Boolean(m.memberId && app.memberId && m.memberId === app.memberId);
}

/** All team members recorded for an application (leader's own member record excluded). */
export function getTeamMembers(app, members) {
  if (!app || !Array.isArray(members)) return [];
  const leaderPhone = normalizePhone10(app.phone);
  const list = members.filter(m => memberBelongsToApp(m, app) && !(leaderPhone && normalizePhone10(m.phone) === leaderPhone));
  // One entry per person: if the same phone appears twice, keep the record linked to the team
  const byPhone = new Map();
  const out = [];
  list.forEach(m => {
    const p = normalizePhone10(m.phone);
    if (!p) { out.push(m); return; }
    const prev = byPhone.get(p);
    if (!prev) { byPhone.set(p, m); out.push(m); return; }
    if (!prev.teamId && m.teamId) { out[out.indexOf(prev)] = m; byPhone.set(p, m); }
  });
  return out;
}

/**
 * Find the application a team member (co-founder) belongs to, by their own phone number.
 * Returns { app, member } or null.
 */
export function findTeamMembership(applications, members, phone) {
  const p = normalizePhone10(phone);
  if (!p || !Array.isArray(applications) || !Array.isArray(members)) return null;
  for (const m of members) {
    if (!m || m.active === false || normalizePhone10(m.phone) !== p || !m.teamId) continue;
    const app = applications.find(a => a && (a.teamId === m.teamId || a.applicationId === m.teamId));
    if (app) return { app, member: m };
  }
  return null;
}

/**
 * Resolve the logged-in student's own application in strict priority order:
 * 1. Exact 10-digit mobile number of the applicant
 * 2. Exact linkedApplicationId (verified to belong to this person or their team)
 * 3. Exact linkedMemberId
 * 4. Team membership: a co-founder added under a team, by their own phone
 * 5. Exact email address
 * Never falls back to matching by applicantName alone.
 */
export function resolveStudentApplication(applications, currentUser, members = []) {
  if (!Array.isArray(applications) || !currentUser) return null;

  const userPhone = normalizePhone10(currentUser.phone) || normalizePhone10(currentUser.username);
  const userEmail = normalizeEmail(currentUser.email);
  const userName = currentUser.name ? String(currentUser.name).trim().toLowerCase() : '';

  const belongsToUser = (a) => {
    if (!a) return false;
    const appPhone = normalizePhone10(a.phone);
    const appEmail = normalizeEmail(a.email);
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

  // Exact mobile number is the definitive identity - check it before any linked IDs
  if (userPhone) {
    const byPhoneFirst = applications.find(a => a && normalizePhone10(a.phone) === userPhone);
    if (byPhoneFirst) return byPhoneFirst;
    const team = findTeamMembership(applications, members, userPhone);
    if (team) return team.app;
  }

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

  if (userEmail) {
    const byEmail = applications.find(a => a && normalizeEmail(a.email) === userEmail);
    if (byEmail) return byEmail;
  }

  return null;
}


/**
 * Whether a notification should be visible to a student.
 * Welcome notices ("Welcome X! Your Grant application GRT-... has been created.") created before
 * targeting existed have no targetType; they are private to the application ID named in the text.
 */
export function notificationVisibleToStudent(n, app, currentUser) {
  if (!n) return false;
  if (!app) return false;
  const type = n.targetType;
  // Old automatic per-student messages ("Your grant has been sanctioned", "Round 1 attempt recorded" …)
  // belong to one application only; if that application is unknown, show them to nobody.
  if (!type && n.audience === 'system') {
    return Boolean(n.appId) && String(n.appId).toLowerCase() === String(app.applicationId || '').toLowerCase();
  }
  if (!type || type === 'all') {
    const m = String(n.text || '').match(/^Welcome .*Your Grant application (\S+) has been created/i);
    if (m) return String(m[1]).toLowerCase() === String(app.applicationId || '').toLowerCase();
    return true;
  }
  if (type === 'batch') return app.batch === n.targetValue || String(app.createdDate).slice(0, 4) === n.targetValue;
  if (type === 'stage') {
    if (n.targetValue === 'completed_ced_evaluation') {
      return app.rounds?.r1?.status === 'selected' || stageIndex(app.stage) > stageIndex('ced_evaluation');
    }
    return app.stage === n.targetValue;
  }
  if (type === 'meet') return meetAudienceMatch(n.targetValue || 'all', app);
  if (type === 'individual') {
    const tv = String(n.targetValue || '');
    return tv === app.applicationId || (normalizePhone10(tv) && normalizePhone10(tv) === normalizePhone10(app.phone)) || tv === currentUser?.username;
  }
  return true;
}

/** True when the signed-in student is a co-founder on someone else's (the leader's) application. */
export function isTeamMemberLogin(app, currentUser) {
  if (!app || !currentUser) return false;
  const myPhone = normalizePhone10(currentUser.phone) || normalizePhone10(currentUser.username);
  return Boolean(myPhone && normalizePhone10(app.phone) && normalizePhone10(app.phone) !== myPhone);
}

/** The signed-in student's own name (a co-founder sees their own name, not the team leader's). */
export function studentDisplayName(app, currentUser) {
  if (isTeamMemberLogin(app, currentUser)) return currentUser?.name || 'Team Member';
  return app?.applicantName || currentUser?.name || 'Student';
}

/* ── Pitching session (Google Meet) links ── */
export const MEET_ROUNDS = {
  r1: { label: 'Round 1 pitching', reviewer: 'Arun Kumar R' },
  r2: { label: 'Round 2 pitching', reviewer: 'Sakthivel S' }
};
export const MEET_AUDIENCES = [
  { key: 'r1_waiting', label: 'Students waiting for Round 1 (incl. second attempt)' },
  { key: 'r2_waiting', label: 'Students selected in Round 1, waiting for Round 2' },
  { key: 'all', label: 'All students' }
];

export function meetAudienceMatch(audience, app) {
  if (!app) return false;
  const r1 = app.rounds?.r1?.status;
  const r2 = app.rounds?.r2?.status;
  const si = stageIndex(app.stage);
  if (audience === 'all') return true;
  if (audience === 'r1_waiting') return r1 !== 'selected' && r1 !== 'rejected' && si <= stageIndex('ced_evaluation');
  if (audience === 'r2_waiting') {
    const passedR1 = r1 === 'selected' || si > stageIndex('ced_evaluation');
    return passedR1 && r2 !== 'selected' && r2 !== 'rejected' && si <= stageIndex('ced_final');
  }
  return false;
}

/** A session is over once its date has passed (no date = always shown). */
export function meetIsPast(link) {
  return Boolean(link?.date && link.date < todayISO());
}

/** Meet sessions this student should see a Join button for. */
export function meetLinksForStudent(meta, app) {
  const links = meta?.meetLinks || {};
  return Object.keys(MEET_ROUNDS)
    .map(k => ({ round: k, ...MEET_ROUNDS[k], ...(links[k] || {}) }))
    .filter(l => l.url && l.active !== false && !meetIsPast(l) && meetAudienceMatch(l.audience || 'all', app));
}

/* ── Unique IDs (never reuse an ID that is live OR in the trash) ── */
const seqOf = (id) => {
  const m = String(id || '').match(/-(\d+)$/);
  const n = m ? parseInt(m[1], 10) : 0;
  return !isNaN(n) && n < 5000 ? n : 0;
};
export function nextApplicationId(db, batch, padLen = 3, alsoTaken = []) {
  const prefix = 'GRT-' + String(batch || CURRENT_BATCH).replace(/\//g, '-') + '-';
  const all = [...(db?.applications || []), ...(db?.trash || [])].map(a => a && a.applicationId).filter(Boolean);
  const taken = new Set([...all, ...alsoTaken]);
  let seq = Math.max(all.length, ...all.map(seqOf), ...alsoTaken.map(seqOf)) + 1;
  while (taken.has(prefix + pad(seq, padLen)) || taken.has(prefix + pad(seq, 3)) || taken.has(prefix + pad(seq, 4))) seq++;
  return prefix + pad(seq, padLen);
}
export function nextMemberId(members, alsoTaken = []) {
  const ids = [...(members || []).map(m => m && m.memberId), ...alsoTaken].filter(Boolean);
  const taken = new Set(ids);
  let seq = Math.max(0, ...ids.map(id => parseInt(String(id).replace(/\D/g, ''), 10) || 0)) + 1;
  while (taken.has('MEM-' + pad(seq, 3))) seq++;
  return 'MEM-' + pad(seq, 3);
}
