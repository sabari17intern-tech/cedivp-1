// Merge duplicate registrations (same person twice, or one team registered several times by different members)
// into a single application. Pure function: takes the db, returns a new db plus what changed, so it can be
// tested without touching live data.
import { normalizePhone10, normalizeEmail, stageIndex, todayISO, findTeamMembership } from './utils.js';
import { getRoundAttempts } from './dbStore.js';

const isBlank = (v) => v === undefined || v === null || v === '' || v === 0 ||
  (typeof v === 'string' && /^(-|na|n\/a|nil|none|student grant proposal)$/i.test(v.trim()));

// Simple profile fields: keep the main application's value, fill only the blanks from the others
const FILL_FIELDS = [
  'email', 'gender', 'caste', 'dob', 'tier', 'college', 'department', 'year', 'rollNumber', 'district', 'address',
  'ideaName', 'sector', 'problemStatement', 'proposedSolution', 'pitchLink', 'fundingRequested', 'startupRegistered',
  'womenBeneficiaries'
];

const fillObject = (main, other) => {
  if (!other || typeof other !== 'object') return main;
  const out = { ...(main || {}) };
  Object.keys(other).forEach(k => {
    if (isBlank(out[k]) && !isBlank(other[k])) out[k] = other[k];
  });
  return out;
};

const roundRank = (r) => {
  if (!r) return 0;
  if (r.status === 'selected') return 4;
  if (r.status === 'waiting' || r.status === 'on_hold') return 3;
  if (r.status === 'rejected' || r.status === 'not_attended') return 2;
  return (r.marks || (r.attempts || []).length) ? 1 : 0;
};

const attemptKey = (t) => [t.date || '', t.total ?? '', t.scoreOutOf10 ?? '', t.outcome || '', t.by || ''].join('|');

// Combine two copies of the same pitching round: all attempts kept (deduplicated, in date order, renumbered)
const mergeRound = (main, other) => {
  if (!other) return main;
  if (!main) return other;
  const base = roundRank(other) > roundRank(main) ? { ...main, ...other } : { ...other, ...main };
  const seen = new Set();
  const attempts = [...getRoundAttempts(main), ...getRoundAttempts(other)]
    .filter(t => t && !(t.outcome === 'pending' && !t.total && !t.scoreOutOf10)) // drop empty placeholders
    .filter(t => { const k = attemptKey(t); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')))
    .map((t, i) => ({ ...t, attemptNumber: i + 1 }));
  return attempts.length ? { ...base, attempts } : base;
};

const grantAmount = (g) => {
  if (!g) return 0;
  return (Number(g.approvedAmount) || 0) +
    ['phase1', 'phase2', 'phase3'].reduce((s, p) => s + (Number(g[p]?.amount) || 0), 0);
};

const nextMemberSeq = (members) =>
  Math.max(0, ...(members || []).map(m => parseInt(String(m.memberId || '').replace(/\D/g, ''), 10) || 0)) + 1;

/**
 * Find groups of applications that look like duplicates.
 * - same mobile number (strong)
 * - same real email (strong)
 * - same applicant name (check)
 * - same startup / idea name (possible team registered twice)
 */
export function findDuplicateGroups(applications, members = []) {
  const apps = (applications || []).filter(Boolean);
  const groups = [];
  const seenSets = new Set();
  const add = (reason, strength, list) => {
    if (list.length < 2) return;
    if (strength === 'check' && list.length > 6) return; // a generic value shared by many, not a duplicate
    const ids = list.map(a => a.applicationId).sort();
    const key = ids.join(',');
    if (seenSets.has(key)) return;
    // Already covered by an earlier (stronger) group, e.g. same phone AND same email
    if (groups.some(g => ids.every(id => g.ids.includes(id)))) return;
    seenSets.add(key);
    groups.push({ reason, strength, ids, apps: list });
  };
  const by = (keyFn) => {
    const m = new Map();
    apps.forEach(a => {
      const k = keyFn(a);
      if (!k) return;
      if (!m.has(k)) m.set(k, []);
      m.get(k).push(a);
    });
    return m;
  };
  // Strong links (same phone or same real email) are joined into one cluster, so A=B by phone and
  // B=C by email show up as a single group A+B+C
  const parent = new Map(apps.map(a => [a.applicationId, a.applicationId]));
  const find = (x) => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  const reasons = new Map();
  const link = (list, why) => {
    if (list.length < 2) return;
    const root = find(list[0].applicationId);
    list.slice(1).forEach(a => parent.set(find(a.applicationId), root));
    list.forEach(a => { if (!reasons.has(a.applicationId)) reasons.set(a.applicationId, new Set()); reasons.get(a.applicationId).add(why); });
  };
  by(a => normalizePhone10(a.phone)).forEach((list, k) => link(list, `same mobile ${k}`));
  by(a => normalizeEmail(a.email)).forEach((list, k) => link(list, `same email ${k}`));
  // Someone registered on their own although they are already a team member of another application
  apps.forEach(a => {
    const t = findTeamMembership(apps, members, a.phone);
    if (t && t.app.applicationId !== a.applicationId) link([t.app, a], `${normalizePhone10(a.phone)} is already a team member of ${t.app.applicationId}`);
  });
  const clusters = new Map();
  apps.forEach(a => {
    if (!reasons.has(a.applicationId)) return;
    const r = find(a.applicationId);
    if (!clusters.has(r)) clusters.set(r, []);
    clusters.get(r).push(a);
  });
  clusters.forEach(list => {
    const why = new Set();
    list.forEach(a => reasons.get(a.applicationId).forEach(x => why.add(x)));
    const label = [...why].join(', ');
    add(label.charAt(0).toUpperCase() + label.slice(1), 'strong', list);
  });
  by(a => {
    const n = String(a.applicantName || '').trim().toLowerCase().replace(/\s+/g, ' ');
    return n.length > 2 && !/^student/.test(n) ? n : '';
  }).forEach((list) => add(`Same name "${list[0].applicantName}"`, 'check', list));
  by(a => {
    const raw = String(a.ideaName || '').trim();
    if (/^\(.*\)$/.test(raw) || /from ced sheet/i.test(raw)) return '';
    const n = raw.toLowerCase().replace(/[^a-z0-9]/g, '');
    return n.length > 4 && n !== 'studentgrantproposal' ? n : '';
  }).forEach((list) => add(`Same startup "${list[0].ideaName}"`, 'check', list));
  return groups.sort((a, b) => (a.strength === b.strength ? 0 : a.strength === 'strong' ? -1 : 1));
}

/**
 * Merge `otherIds` into `mainId`.
 * Returns { db, mainApp, mergedApps, changedMembers, changedUsers, addedMembers } or throws an Error.
 */
export function mergeApplications(db, mainId, otherIds, adminName = 'Admin') {
  const apps = db.applications || [];
  const main = apps.find(a => a.applicationId === mainId);
  if (!main) throw new Error('Main application not found.');
  const others = (otherIds || []).filter(id => id && id !== mainId).map(id => apps.find(a => a.applicationId === id)).filter(Boolean);
  if (!others.length) throw new Error('Pick at least one other application to merge.');

  const now = new Date();
  const nowIso = now.toISOString();
  const time = now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
  const teamId = main.teamId || main.applicationId;
  const mainPhone = normalizePhone10(main.phone);

  let merged = { ...main, teamId };
  let members = [...(db.members || [])];
  const changedMemberIds = new Set();
  const addedMembers = [];
  const movedPeople = []; // { phone, memberId, name }
  const mergedIdSet = new Set(others.map(o => o.applicationId));

  others.forEach(o => {
    // 1. Fill blank profile fields
    FILL_FIELDS.forEach(f => {
      if (isBlank(merged[f]) && !isBlank(o[f])) merged[f] = o[f];
    });
    ['bank', 'registration', 'data', 'finalEval', 'edi'].forEach(k => {
      merged[k] = fillObject(merged[k], o[k]);
    });

    // 2. Pitching rounds: keep every attempt
    const r = { ...(merged.rounds || {}) };
    Object.keys(o.rounds || {}).forEach(k => { r[k] = mergeRound(r[k], o.rounds[k]); });
    merged.rounds = r;

    // 3. Furthest stage wins
    if (stageIndex(o.stage) > stageIndex(merged.stage)) {
      merged.stage = o.stage;
      merged.status = o.status || merged.status;
    }

    // 4. Grant: take the other one if it has money recorded and main has none
    if (grantAmount(o.grant) > 0 && grantAmount(merged.grant) === 0) merged.grant = o.grant;

    // 5. Lists are combined
    const seenDoc = new Set((merged.documents || []).map(d => d.docId || d.id || JSON.stringify(d)));
    merged.documents = [...(merged.documents || []), ...(o.documents || []).filter(d => !seenDoc.has(d.docId || d.id || JSON.stringify(d)))];
    merged.notes = [...(merged.notes || []), ...(o.notes || [])];
    merged.history = [...(merged.history || []), ...(o.history || []).map(h => ({ ...h, remarks: `${h.remarks || ''} [from ${o.applicationId}]`.trim() }))];

    // 6. A different person becomes a team member of the main application
    const oPhone = normalizePhone10(o.phone);
    if (oPhone && oPhone !== mainPhone) {
      const already = members.find(m => normalizePhone10(m.phone) === oPhone && m.teamId === teamId && m.active !== false);
      if (already) {
        movedPeople.push({ phone: oPhone, memberId: already.memberId, name: already.fullName });
      } else {
        // Re-use the person's own member record when it is only theirs; otherwise create a new one
        const own = members.find(m => normalizePhone10(m.phone) === oPhone && (m.memberId === o.memberId || !m.teamId));
        if (own) {
          members = members.map(m => m.memberId === own.memberId ? { ...m, teamId, active: true, role: m.role || 'Co-founder' } : m);
          changedMemberIds.add(own.memberId);
          movedPeople.push({ phone: oPhone, memberId: own.memberId, name: own.fullName || o.applicantName });
        } else {
          const newMem = {
            memberId: 'MEM-' + String(nextMemberSeq(members)).padStart(3, '0'),
            fullName: o.applicantName || 'Team Member',
            role: 'Co-founder',
            phone: oPhone,
            email: o.email || '',
            college: o.college || '',
            department: o.department || '',
            rollNumber: o.rollNumber || '',
            gender: o.gender || '', dob: o.dob || '', caste: o.caste || '', district: o.district || '',
            teamId,
            joinedDate: todayISO(),
            active: true
          };
          members = [...members, newMem];
          addedMembers.push(newMem);
          movedPeople.push({ phone: oPhone, memberId: newMem.memberId, name: newMem.fullName });
        }
      }
    }
  });

  if (movedPeople.length) merged.type = 'team';
  merged.lastUpdated = nowIso;
  merged.history = [...merged.history, {
    date: todayISO(), time, user: adminName,
    action: `Merged ${others.map(o => o.applicationId).join(', ')} into ${main.applicationId}`,
    from: others.map(o => o.applicationId).join(', '), to: main.applicationId,
    remarks: movedPeople.length
      ? `Added as team members: ${movedPeople.map(p => `${p.name} (${p.phone})`).join(', ')}.`
      : 'Duplicate registration combined.'
  }];

  // 7. Sign-in accounts: everyone now opens the main application
  const changedUsernames = new Set();
  const users = (db.users || []).map(u => {
    if (!u || u.role === 'admin') return u;
    const uPhone = normalizePhone10(u.phone) || normalizePhone10(u.username);
    if (uPhone && uPhone === mainPhone) {
      if (u.linkedApplicationId === main.applicationId) return u;
      changedUsernames.add(u.username);
      return { ...u, linkedApplicationId: main.applicationId, linkedMemberId: main.memberId || u.linkedMemberId || '' };
    }
    const moved = uPhone && movedPeople.find(p => p.phone === uPhone);
    if (moved || mergedIdSet.has(u.linkedApplicationId)) {
      changedUsernames.add(u.username);
      return {
        ...u,
        linkedApplicationId: main.applicationId,
        linkedMemberId: moved ? moved.memberId : (u.linkedMemberId || ''),
        name: moved ? (moved.name || u.name) : u.name
      };
    }
    return u;
  });

  // 8. Personal notices sent to a merged application now point to the main one
  const notifications = (db.notifications || []).map(n => {
    if (n && n.targetType === 'individual' && mergedIdSet.has(n.targetValue)) return { ...n, targetValue: main.applicationId };
    return n;
  });

  // 9. Merged applications go to the trash (they can be restored from Settings → Trash)
  const mergedApps = others.map(o => ({ ...o, _trashedAt: nowIso, _mergedInto: main.applicationId }));
  const applications = apps
    .filter(a => !mergedIdSet.has(a.applicationId))
    .map(a => a.applicationId === main.applicationId ? merged : a);

  const newDb = {
    ...db,
    applications,
    members,
    users,
    notifications,
    trash: [...(db.trash || []), ...mergedApps]
  };

  return {
    db: newDb,
    mainApp: merged,
    mergedApps,
    addedMembers,
    changedMembers: members.filter(m => changedMemberIds.has(m.memberId)),
    changedUsers: users.filter(u => u && changedUsernames.has(u.username)),
    movedPeople
  };
}

const attemptsCount = (a) => getRoundAttempts(a?.rounds?.r1).length + getRoundAttempts(a?.rounds?.r2).length;
const hasRealIdea = (a) => !isBlank(a?.ideaName);

// The record to keep when combining duplicates: the one furthest along with the most data.
export function pickMainApp(apps) {
  const score = (a) => (attemptsCount(a) * 10) + (stageIndex(a.stage) > 0 ? 5 + stageIndex(a.stage) : 0) +
    (hasRealIdea(a) ? 3 : 0) + (a.problemStatement ? 1 : 0);
  return [...(apps || [])].filter(Boolean).sort((x, y) => score(y) - score(x))[0] || null;
}

/**
 * Merge every "strong" duplicate group (same mobile, same email, already a team member) in one go.
 * Name-only / idea-only groups are left for a person to check. Returns the new db and what was merged.
 */
export function mergeAllExact(db, groups, adminName = 'Admin') {
  let cur = db;
  const merged = [];
  const memberIds = new Set();
  const usernames = new Set();
  const deletedIds = [];
  (groups || []).filter(g => g && g.strength === 'strong').forEach(g => {
    const present = (g.ids || []).map(id => (cur.applications || []).find(a => a.applicationId === id)).filter(Boolean);
    if (present.length < 2) return;
    const main = pickMainApp(present);
    const otherIds = present.map(a => a.applicationId).filter(id => id !== main.applicationId);
    const res = mergeApplications(cur, main.applicationId, otherIds, adminName);
    cur = res.db;
    [...res.addedMembers, ...res.changedMembers].forEach(m => m && memberIds.add(m.memberId));
    res.changedUsers.forEach(u => u && usernames.add(u.username));
    deletedIds.push(...otherIds);
    merged.push({ mainId: main.applicationId, otherIds });
  });
  const mainIds = new Set(merged.map(m => m.mainId));
  return {
    db: cur,
    merged,
    deletedIds,
    mainApps: (cur.applications || []).filter(a => mainIds.has(a.applicationId)),
    syncMembers: (cur.members || []).filter(m => memberIds.has(m.memberId)),
    syncUsers: (cur.users || []).filter(u => u && usernames.has(u.username))
  };
}
