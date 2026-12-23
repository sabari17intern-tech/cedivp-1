import { supabase } from './supabase.js';
import { pad, todayISO, DEFAULT_BATCHES, CURRENT_BATCH, STAGES, STAGE_MAP, STAGE_KEYS, stageIndex, normalizeStage, normalizePhone10, normalizeEmail, memberBelongsToApp } from './utils.js';
import initialData from './initialData.json' with { type: 'json' };

export const DB_KEY = 'sharan_ivp_db_v6';
export const DB_ROW_ID = 1;

export const REVIEWERS = [
  { key: 'round1', name: 'Arun Kumar R', role: 'Round 1 Reviewer', round: 1, mode: 'Online' },
  { key: 'round2', name: 'Sakthivel S', role: 'Round 2 Reviewer', round: 2, mode: 'Online' },
];

export const ROUND_CRITERIA = [
  {
    key: 'p1', label: 'Problem / Need Significance', weight: 20, sub: [
      { key: 'p1a', label: 'Is the problem real, clearly defined and significant?', max: 10, options: [{ label: 'Yes', value: 10 }, { label: 'No', value: 0 }] },
      { key: 'p1b', label: 'Who experiences it?', max: 10, options: [{ label: 'Very few', value: 0 }, { label: 'Some people', value: 5 }, { label: 'Many / widespread', value: 10 }] },
    ]
  },
  {
    key: 'p2', label: 'Innovation & Originality', weight: 20, sub: [
      { key: 'p2a', label: 'What is genuinely new?', max: 10, options: [{ label: 'Nothing new', value: 0 }, { label: 'Somewhat new', value: 5 }, { label: 'Highly novel', value: 10 }] },
      { key: 'p2b', label: 'Improvement over existing solutions?', max: 10, options: [{ label: 'Yes', value: 10 }, { label: 'No', value: 0 }] },
    ]
  },
  {
    key: 'p3', label: 'Technology / Technical Feasibility', weight: 30, sub: [
      { key: 'p3a', label: 'Can the proposed technology actually work?', max: 30, options: [{ label: 'Yes, clearly feasible', value: 30 }, { label: 'Partially - needs more R&D', value: 15 }, { label: 'No', value: 0 }] },
    ]
  },
  {
    key: 'p4', label: 'Solution & Product Concept', weight: 20, sub: [
      { key: 'p4a', label: 'Clarity of proposed solution', max: 20, options: [{ label: 'Unclear', value: 0 }, { label: 'Somewhat clear', value: 10 }, { label: 'Very clear', value: 20 }] },
    ]
  },
  {
    key: 'p9', label: 'Clarity of Proposal & Pitch', weight: 10, sub: [
      { key: 'p9a', label: 'Logical presentation, evidence, responsiveness to questions', max: 10, options: [{ label: 'Weak', value: 0 }, { label: 'Moderate', value: 5 }, { label: 'Strong', value: 10 }] },
    ]
  },
];

export const ROUND2_CRITERIA = [
  {
    key: 'r2_p1', label: 'Market Potential & Customer Validation', weight: 30, sub: [
      { key: 'r2_p1a', label: 'Target customer & Market size', max: 15, options: [{ label: 'Not defined / Small', value: 0 }, { label: 'Partially defined / Moderate', value: 7.5 }, { label: 'Clearly defined / Large', value: 15 }] },
      { key: 'r2_p1b', label: 'Demand & Initial validation', max: 15, options: [{ label: 'None', value: 0 }, { label: 'Some (surveys)', value: 7.5 }, { label: 'Strong (pilots/LOIs)', value: 15 }] },
    ]
  },
  {
    key: 'r2_p2', label: 'Prototype / R&D Readiness', weight: 20, sub: [
      { key: 'r2_p2a', label: 'Current TRL/stage & Grant requirement', max: 20, options: [{ label: 'Concept only', value: 0 }, { label: 'Early prototype', value: 7 }, { label: 'Working prototype', value: 14 }, { label: 'Market-ready', value: 20 }] },
    ]
  },
  {
    key: 'r2_p3', label: 'Commercialisation & Business Model', weight: 30, sub: [
      { key: 'r2_p3a', label: 'Business model & Pricing strategy', max: 15, options: [{ label: 'Unclear', value: 0 }, { label: 'Basic', value: 7.5 }, { label: 'Solid/Well-justified', value: 15 }] },
      { key: 'r2_p3b', label: 'Route to market and potential revenue', max: 15, options: [{ label: 'Unclear', value: 0 }, { label: 'Basic', value: 7.5 }, { label: 'Solid', value: 15 }] },
    ]
  },
  {
    key: 'r2_p4', label: 'IP / Regulatory / Competitive Advantage', weight: 20, sub: [
      { key: 'r2_p4a', label: 'Patentability, FTO, defensibility', max: 10, options: [{ label: 'Weak/None', value: 0 }, { label: 'Moderate', value: 5 }, { label: 'Strong/Yes', value: 10 }] },
      { key: 'r2_p4b', label: 'Competing solutions analysis', max: 10, options: [{ label: 'Not analysed', value: 0 }, { label: 'Partially analysed', value: 5 }, { label: 'Well analysed', value: 10 }] },
    ]
  },
];

export function emptyDB() {
  if (initialData && Array.isArray(initialData.applications) && initialData.applications.length > 0) {
    return repairDB(JSON.parse(JSON.stringify(initialData)));
  }
  return {
    users: [
      { username: 'admin', password: 'admin123', role: 'admin', name: 'CED Administrator', title: 'Programme Office, CED' }
    ],
    members: [],
    teams: [],
    applications: [],
    trash: [],
    reviewers: REVIEWERS.map((r, i) => ({
      reviewerId: 'REV-' + pad(i + 1, 2),
      name: r.name,
      role: r.role,
      round: r.round,
      mode: r.mode,
      email: r.name.toLowerCase().replace(/\s+/g, '.') + '@ced.annauniv.edu',
      phone: '9443533619',
      active: true,
      createdAt: todayISO()
    })),
    reviewerSlots: [],
    rounds: [],
    messages: [
      { msgId: 'MSG-001', title: 'Welcome to CED Grant', body: 'Welcome to the Centre for Entrepreneurship Development Grant Management Portal. Submit your application details to proceed.', createdBy: 'CED Admin', createdAt: Date.now() - 3 * 86400000, active: true }
    ],
    notifications: [],
    emailLogins: [],
    loginLogs: [],
    docSeq: 0,
    notifSeq: 0,
    slotSeq: 0,
    msgSeq: 1,
    meta: {
      orgName: 'Centre for Entrepreneurship Development, Anna University',
      createdAt: Date.now(),
      batches: DEFAULT_BATCHES.slice(),
      currentBatch: CURRENT_BATCH
    }
  };
}

export function repairDB(db) {
  if (!db) return emptyDB();
  let fixed = 0;
  if (!Array.isArray(db.applications)) db.applications = [];
  if (!Array.isArray(db.trash)) db.trash = [];
  if (!Array.isArray(db.members)) db.members = [];
  if (!Array.isArray(db.teams)) db.teams = [];
  if (!Array.isArray(db.users)) db.users = [];
  if (!Array.isArray(db.notifications)) db.notifications = [];
  if (!Array.isArray(db.messages)) db.messages = [];
  if (!Array.isArray(db.emailLogins)) db.emailLogins = [];
  if (!Array.isArray(db.loginLogs)) db.loginLogs = [];

  // Ensure admin user exists
  if (!db.users.some(u => u.username === 'admin')) {
    db.users.push({ username: 'admin', password: 'admin123', role: 'admin', name: 'CED Administrator', title: 'Programme Office, CED' });
  }

  const memMap = new Map((db.members || []).map(m => [m.memberId, m]));

  const isPlaceholder = (n) => !n || /^Student\s*\(?\d*\)?$/i.test(String(n).trim()) || /^Student Founder$/i.test(String(n).trim()) || /^Student$/i.test(String(n).trim());

  db.applications.forEach(a => {
    // Restore known given names if saved with dummy "Student (XXXX)" placeholder
    if (a.phone === '7845435583' && isPlaceholder(a.applicantName)) {
      a.applicantName = 'Sriguru S A';
      fixed++;
    }
    if (a.phone === '9789851511' && isPlaceholder(a.applicantName)) {
      a.applicantName = 'Avni Kothari';
      if (!a.ideaName || a.ideaName === 'Student Grant Proposal') a.ideaName = 'Femora';
      fixed++;
    }

    if (a.memberId && memMap.has(a.memberId)) {
      const mem = memMap.get(a.memberId);
      if (!isPlaceholder(a.applicantName) && isPlaceholder(mem.fullName)) {
        mem.fullName = a.applicantName;
        fixed++;
      } else if (!isPlaceholder(mem.fullName) && isPlaceholder(a.applicantName)) {
        a.applicantName = mem.fullName;
        fixed++;
      }
    }

    if (!STAGE_MAP[a.stage]) {
      // e.g. retired stage keys → Registration
      a.stage = normalizeStage(a.stage);
      fixed++;
    }
    if (!a.data) { a.data = { consentLetter: false, fundingTemplate: false, msmeRegistered: false, msmeNumber: '', status: 'pending', submittedDate: '' }; fixed++; }
    if (!a.rounds) { a.rounds = {}; fixed++; }
    if (a.rounds.r1 && (a.rounds.r1.scoreOutOf10 !== undefined || a.rounds.r1.total !== undefined || a.rounds.r1.status)) {
      if (!Array.isArray(a.rounds.r1.attempts) || a.rounds.r1.attempts.length === 0) {
        a.rounds.r1.attempts = [{
          attemptNumber: 1,
          date: a.rounds.r1.date || a.createdDate || todayISO(),
          marks: a.rounds.r1.marks || {},
          total: a.rounds.r1.total || (a.rounds.r1.scoreOutOf10 ? a.rounds.r1.scoreOutOf10 * 10 : 0),
          scoreOutOf10: a.rounds.r1.scoreOutOf10 || 0,
          outcome: a.rounds.r1.status || 'selected',
          remarks: a.rounds.r1.remarks || '',
          by: a.rounds.r1.by || 'Arun Kumar R'
        }];
        fixed++;
      } else {
        a.rounds.r1.attempts.forEach((att, idx) => {
          if (!att.attemptNumber) { att.attemptNumber = idx + 1; fixed++; }
        });
      }
    }
    if (a.rounds.r2 && (a.rounds.r2.scoreOutOf10 !== undefined || a.rounds.r2.total !== undefined || a.rounds.r2.status)) {
      if (!Array.isArray(a.rounds.r2.attempts) || a.rounds.r2.attempts.length === 0) {
        a.rounds.r2.attempts = [{
          attemptNumber: 1,
          date: a.rounds.r2.date || a.createdDate || todayISO(),
          marks: a.rounds.r2.marks || {},
          total: a.rounds.r2.total || (a.rounds.r2.scoreOutOf10 ? a.rounds.r2.scoreOutOf10 * 10 : 0),
          scoreOutOf10: a.rounds.r2.scoreOutOf10 || 0,
          outcome: a.rounds.r2.status || 'selected',
          remarks: a.rounds.r2.remarks || '',
          by: a.rounds.r2.by || 'Sakthivel S'
        }];
        fixed++;
      } else {
        a.rounds.r2.attempts.forEach((att, idx) => {
          if (!att.attemptNumber) { att.attemptNumber = idx + 1; fixed++; }
        });
      }
    }
    if (!a.finalEval) { a.finalEval = { status: 'pending', decision: '', remarks: '', date: '' }; fixed++; }
    if (!a.registration) { a.registration = { udyamNumber: (a.data && a.data.msmeNumber) || '', gstNumber: '', panNumber: '', registrationType: '' }; fixed++; }
    if (!a.edi) { a.edi = { status: 'not_submitted', grantReviewAppId: '', decisionDate: '', remarks: '' }; fixed++; }
    if (!a.grant) {
      a.grant = {
        approvalDate: '', sanctionLetterNo: '', approvedAmount: 0, grantType: 'Grant Fund', bankVerification: 'Pending', agreementStatus: 'Pending',
        phase1: { amount: 0, eligibleAmount: 0, releaseDate: '', status: 'pending', refNumber: '', remarks: '' },
        phase2: { amount: 0, eligibleAmount: 0, releaseDate: '', status: 'pending', refNumber: '', remarks: '' },
        phase3: { amount: 0, eligibleAmount: 0, releaseDate: '', status: 'pending', refNumber: '', remarks: '' }
      };
      fixed++;
    }
    if (!a.createdDate) {
      a.createdDate = todayISO();
      fixed++;
    }
    if (!a.lastUpdated) {
      a.lastUpdated = a.createdDate || todayISO();
      fixed++;
    }
    if (!a.batch && a.createdDate) {
      const yr = String(a.createdDate).slice(0, 4);
      if (yr === '2025') a.batch = '2025-26';
      else if (yr === '2024') a.batch = '2024-25';
      else a.batch = '2026-27';
    } else if (!a.batch) {
      a.batch = '2026-27';
    }
    if (!Array.isArray(a.documents)) { a.documents = []; fixed++; }
    if (!Array.isArray(a.notes)) { a.notes = []; fixed++; }
    if (!Array.isArray(a.history)) { a.history = []; fixed++; }

    // Ensure corresponding user exists in db.users with password (last 3 digits of phone + @ced)
    const cleanPhone = normalizePhone10(a.phone);
    if (cleanPhone && cleanPhone.length === 10) {
      const fixedPassword = cleanPhone.slice(-3) + '@ced';
      const existingUser = db.users.find(u => 
        u.username === cleanPhone || 
        normalizePhone10(u.phone) === cleanPhone
      );

      if (existingUser) {
        existingUser.username = cleanPhone;
        if (!existingUser.password) {
          existingUser.password = fixedPassword;
        }
        if (!isPlaceholder(a.applicantName)) {
          existingUser.name = a.applicantName;
        } else if (!isPlaceholder(existingUser.name)) {
          a.applicantName = existingUser.name;
        }
        existingUser.role = 'applicant';
        const linkedApp = existingUser.linkedApplicationId
          ? db.applications.find(app => app.applicationId === existingUser.linkedApplicationId)
          : null;
        const linkedBelongsToUser = linkedApp && (
          normalizePhone10(linkedApp.phone) === cleanPhone ||
          (normalizeEmail(existingUser.email) && normalizeEmail(existingUser.email) === normalizeEmail(linkedApp.email)) ||
          (!isPlaceholder(existingUser.name) && !isPlaceholder(linkedApp.applicantName) && existingUser.name.trim().toLowerCase() === linkedApp.applicantName.trim().toLowerCase())
        );
        if (!existingUser.linkedApplicationId || !linkedBelongsToUser) {
          existingUser.linkedApplicationId = a.applicationId;
          existingUser.linkedMemberId = a.memberId;
        }
        if (!existingUser.linkedMemberId) {
          existingUser.linkedMemberId = a.memberId;
        }
        existingUser.phone = cleanPhone;
      } else {
        db.users.push({
          username: cleanPhone,
          password: fixedPassword,
          name: a.applicantName,
          role: 'applicant',
          linkedApplicationId: a.applicationId,
          linkedMemberId: a.memberId,
          phone: cleanPhone
        });
        fixed++;
      }
    }
  });

  // Also sync any members who have valid 10-digit phones
  (db.members || []).forEach(m => {
    const cleanPhone = normalizePhone10(m.phone);
    if (!cleanPhone || cleanPhone.length !== 10) return;
    // Co-founders added under a team are linked to the team's application
    const teamApp = (m.teamId && m.active !== false)
      ? db.applications.find(a => a.teamId === m.teamId || a.applicationId === m.teamId)
      : null;
    const ownApp = db.applications.find(a => normalizePhone10(a.phone) === cleanPhone);
    const existing = db.users.find(u => u.username === cleanPhone);
    if (!existing) {
      db.users.push({
        username: cleanPhone,
        password: cleanPhone.slice(-3) + '@ced',
        name: m.fullName || 'Student Founder',
        role: 'applicant',
        linkedApplicationId: (!ownApp && teamApp) ? teamApp.applicationId : '',
        linkedMemberId: m.memberId,
        phone: cleanPhone
      });
      fixed++;
    } else if (!ownApp && teamApp && existing.role === 'applicant' && existing.linkedApplicationId !== teamApp.applicationId) {
      existing.linkedApplicationId = teamApp.applicationId;
      existing.linkedMemberId = m.memberId;
      if (m.fullName && isPlaceholder(existing.name)) existing.name = m.fullName;
      fixed++;
    }
  });

  // Ensure all existing applicant users have a password and never stay linked to another student's application
  const appMap = new Map((db.applications || []).map(a => [a.applicationId, a]));
  db.users.forEach(u => {
    if (u.role === 'applicant' && u.linkedApplicationId) {
      const linkedApp = appMap.get(u.linkedApplicationId);
      if (linkedApp) {
        const uPhone = normalizePhone10(u.phone) || normalizePhone10(u.username);
        const aPhone = normalizePhone10(linkedApp.phone);
        const uEmail = normalizeEmail(u.email);
        const aEmail = normalizeEmail(linkedApp.email);
        const uName = !isPlaceholder(u.name) ? String(u.name).trim().toLowerCase() : '';
        const aName = !isPlaceholder(linkedApp.applicantName) ? String(linkedApp.applicantName).trim().toLowerCase() : '';
        const phoneMatch = Boolean(uPhone && aPhone && uPhone === aPhone);
        const emailMatch = Boolean(uEmail && aEmail && uEmail === aEmail);
        const phoneConflicts = Boolean(uPhone && aPhone && uPhone !== aPhone);
        const emailConflicts = Boolean(uEmail && aEmail && uEmail !== aEmail);
        const nameMatch = Boolean(!phoneConflicts && !emailConflicts && uName && aName && uName === aName);
        const teamMatch = Boolean(uPhone && (db.members || []).some(m => normalizePhone10(m.phone) === uPhone && memberBelongsToApp(m, linkedApp)));
        if (!phoneMatch && !emailMatch && !nameMatch && !teamMatch && (uPhone || uEmail || uName)) {
          const ownApp = (uPhone && db.applications.find(a => normalizePhone10(a.phone) === uPhone)) ||
            (uEmail && db.applications.find(a => normalizeEmail(a.email) === uEmail)) ||
            null;
          u.linkedApplicationId = ownApp ? ownApp.applicationId : '';
          u.linkedMemberId = ownApp ? (ownApp.memberId || '') : '';
          fixed++;
        }
      }
    }
    if (u.role === 'applicant' && !u.password) {
      const app = u.linkedApplicationId ? appMap.get(u.linkedApplicationId) : null;
      const candidatePhone = (u.phone && u.phone.replace(/\D/g, '').length >= 3)
        ? u.phone
        : (u.username && u.username.replace(/\D/g, '').length >= 3)
          ? u.username
          : (app && app.phone)
            ? app.phone
            : '';
      const clean = candidatePhone.replace(/\D/g, '').slice(-10);
      if (clean && clean.length >= 3) {
        u.password = clean.slice(-3) + '@ced';
      }
    }
  });

  return db;
}

export function scoreTotalFor(marks, criteria) {
  if (!marks) return 0;
  const subs = criteria.reduce((a, c) => a.concat(c.sub), []);
  return subs.reduce((s, q) => s + (typeof marks[q.key] === 'number' ? marks[q.key] : 0), 0);
}

export function scoreOutOf10For(marks, criteria) {
  const max = criteria.reduce((s, c) => s + c.sub.reduce((sq, q) => sq + (q.max || 0), 0), 0) || 100;
  const tot = scoreTotalFor(marks, criteria);
  return Math.round((tot / max) * 10 * 10) / 10;
}

export function getRoundAttempts(roundData) {
  if (!roundData) return [];
  if (Array.isArray(roundData.attempts) && roundData.attempts.length > 0) {
    return roundData.attempts.map((att, idx) => ({
      ...att,
      attemptNumber: att.attemptNumber || idx + 1,
      date: att.date || roundData.date || '—',
      marks: att.marks || {},
      total: att.total ?? roundData.total ?? 0,
      scoreOutOf10: att.scoreOutOf10 ?? roundData.scoreOutOf10 ?? 0,
      outcome: att.outcome || roundData.status || 'pending',
      remarks: att.remarks || roundData.remarks || '',
      by: att.by || roundData.by || ''
    }));
  }
  if (roundData.scoreOutOf10 !== undefined || roundData.total !== undefined || roundData.status) {
    return [{
      attemptNumber: 1,
      date: roundData.date || '—',
      marks: roundData.marks || {},
      total: roundData.total || 0,
      scoreOutOf10: roundData.scoreOutOf10 || 0,
      outcome: roundData.status || 'pending',
      remarks: roundData.remarks || '',
      by: roundData.by || ''
    }];
  }
  return [];
}

