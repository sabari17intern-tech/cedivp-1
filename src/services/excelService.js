import * as XLSX from 'xlsx';
import { stageLabel, validEmail, validPhone } from './utils.js';
import { getRoundAttempts, ROUND_CRITERIA, ROUND2_CRITERIA } from './dbStore.js';
import { isFunded, displayIdea } from './reportUtils.js';

export function downloadTextFile(filename, content, mime) {
  const blob = new Blob([content], { type: mime || 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function downloadExcelTemplate(kind, currentBatch = 'Batch 1 (2026)') {
  const sampleData = kind === 'sample' ? [
    {
      "Name": "Karthik Raja S",
      "Phone": "9876543210",
      "Email": "karthik@example.com",
      "TEAM ID": "TEAM-2026-01",
      "Idea Name": "Smart Solar Dryer for Spices",
      "Sector": "Agritech",
      "Batch": currentBatch,
      "College / Address": "College of Engineering Guindy, Anna University",
      "Gender": "Male",
      "Caste": "OBC",
      "Tier": "Tier 1",
      "Start up Registered": "No",
      "pitch deck file": "https://drive.google.com/sample_pitch_deck"
    },
    {
      "Name": "Anitha M",
      "Phone": "9123456789",
      "Email": "anitha@example.com",
      "TEAM ID": "TEAM-2026-02",
      "Idea Name": "AI Based Pest Detection Camera",
      "Sector": "Artificial Intelligence",
      "Batch": currentBatch,
      "College / Address": "MIT Campus, Anna University",
      "Gender": "Female",
      "Caste": "General",
      "Tier": "Tier 1",
      "Start up Registered": "Yes",
      "pitch deck file": "https://drive.google.com/sample_pitch_deck_2"
    }
  ] : [
    {
      "Name": "Applicant Name",
      "Phone": "9000000000",
      "Email": "applicant@example.com",
      "TEAM ID": "TEAM-001",
      "Idea Name": "Project Title",
      "Sector": "Agritech",
      "Batch": currentBatch,
      "College / Address": "Anna University",
      "Gender": "Male",
      "Caste": "OBC",
      "Tier": "Tier 1",
      "Start up Registered": "No",
      "pitch deck file": "https://drive.google.com/..."
    }
  ];

  const fileName = kind === 'sample' ? 'CED_Grant_Import_Sample.xlsx' : 'CED_Grant_Import_Template.xlsx';

  try {
    const ws = XLSX.utils.json_to_sheet(sampleData);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Students Import");
    XLSX.writeFile(wb, fileName);
    return { success: true, fileName };
  } catch (err) {
    const csvHeaders = Object.keys(sampleData[0]).join(',');
    const csvRows = sampleData.map(r => Object.values(r).map(v => `"${v}"`).join(','));
    downloadTextFile(fileName.replace(/\.xlsx$/, '.csv'), [csvHeaders, ...csvRows].join('\n'), 'text/csv');
    return { success: true, fileName: fileName.replace(/\.xlsx$/, '.csv'), fallback: true };
  }
}

export function parseExcelFile(file) {
  return new Promise((resolve, reject) => {
    if (!file) return reject(new Error('No file provided'));
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.onload = (e) => {
      try {
        const data = new Uint8Array(e.target.result);
        const wb = XLSX.read(data, { type: 'array' });
        const sheet = wb.Sheets[wb.SheetNames[0]];
        const rows = XLSX.utils.sheet_to_json(sheet, { defval: '' });
        resolve(rows);
      } catch (err) {
        reject(err);
      }
    };
    reader.readAsArrayBuffer(file);
  });
}

export function exportRowsToExcel(filename, sheetName, rows) {
  if (!rows || !rows.length) return false;
  try {
    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, sheetName || 'Sheet1');
    XLSX.writeFile(wb, filename.replace(/\.(csv|xlsx)$/i, '') + '.xlsx');
    return true;
  } catch (err) {
    const headers = Object.keys(rows[0]);
    const csv = [headers.join(','), ...rows.map(r => headers.map(h => {
      const v = r[h] === undefined || r[h] === null ? '' : String(r[h]).replace(/"/g, '""');
      return '"' + v + '"';
    }).join(','))].join('\n');
    downloadTextFile(filename.replace(/\.(csv|xlsx)$/i, '') + '.csv', csv, 'text/csv');
    return true;
  }
}

export function exportApplicationsExcel(applications, filename = 'ced-grant-applications.xlsx') {
  const rows = applications.map(a => ({
    GRANT_ID: a.applicationId,
    Applicant: a.applicantName,
    Type: a.type,
    Phone: a.phone,
    Idea: displayIdea(a),
    Domain: a.sector,
    Batch: a.batch || '',
    Stage: stageLabel(a.stage),
    Status: a.status,
    Funding: isFunded(a) ? 'Funded' : 'Not funded',
    EDIStatus: a.edi ? a.edi.status : '',
    LastUpdated: a.lastUpdated
  }));
  return exportRowsToExcel(filename, 'Applications', rows);
}

function buildEvaluationRows(applications) {
  return applications.map(a => {
    const r1 = a.rounds?.r1;
    const r1Attempts = getRoundAttempts(r1);
    const r1Latest = r1Attempts.length ? r1Attempts[r1Attempts.length - 1] : null;
    const r1Marks = r1Latest?.marks || {};

    const r2 = a.rounds?.r2;
    const r2Attempts = getRoundAttempts(r2);
    const r2Latest = r2Attempts.length ? r2Attempts[r2Attempts.length - 1] : null;
    const r2Marks = r2Latest?.marks || {};

    const r1Score = r1?.scoreOutOf10 !== undefined ? r1.scoreOutOf10 : (r1Latest?.scoreOutOf10 ?? '');
    const r1Total = r1?.total !== undefined ? r1.total : (r1Latest?.total ?? '');
    const r1Outcome = r1?.status || r1Latest?.outcome || (r1Score !== '' ? 'Evaluated' : 'Pending');

    const r2Score = r2?.scoreOutOf10 !== undefined ? r2.scoreOutOf10 : (r2Latest?.scoreOutOf10 ?? '');
    const r2Total = r2?.total !== undefined ? r2.total : (r2Latest?.total ?? '');
    const r2Outcome = r2?.status || r2Latest?.outcome || (r2Score !== '' ? 'Evaluated' : 'Pending');

    return {
      "Grant ID": a.applicationId,
      "Student Name": a.applicantName || '',
      "Phone": a.phone || '',
      "Email": a.email || '',
      "College / Institution": a.college || '',
      "Department": a.department || '',
      "Year": a.year || '',
      "Roll Number": a.rollNumber || '',
      "Batch": a.batch || '',
      "Idea / Startup Name": displayIdea(a),
      "Sector / Domain": a.sector || '',
      "Pipeline Stage": stageLabel(a.stage),
      "Application Status": (a.status || '').toUpperCase(),
      "Funding": isFunded(a) ? 'Funded' : 'Not funded',
      
      // Round 1 Evaluation
      "R1 Outcome": r1Outcome,
      "R1 Score (/10)": r1Score,
      "R1 Total Score (/100)": r1Total,
      "R1 Attempts Count": r1Attempts.length,
      "R1 Attempt History": r1Attempts.map(att => `Attempt #${att.attemptNumber}: ${att.scoreOutOf10}/10 (${att.date}) - ${att.outcome} [${att.remarks || ''}]`).join('; '),
      "R1 Evaluator": r1?.by || r1Latest?.by || '',
      "R1 Evaluation Date": r1?.date || r1Latest?.date || '',
      "R1 Remarks / Feedback": r1?.remarks || r1Latest?.remarks || '',
      "R1 Problem Significance (Max 20)": (r1Marks.p1a || 0) + (r1Marks.p1b || 0),
      "R1 Innovation & Novelty (Max 20)": (r1Marks.p2a || 0) + (r1Marks.p2b || 0),
      "R1 Technical Feasibility (Max 30)": r1Marks.p3a || 0,
      "R1 Solution Concept (Max 20)": r1Marks.p4a || 0,
      "R1 Pitch Clarity (Max 10)": r1Marks.p9a || 0,

      // Round 2 Evaluation
      "R2 Outcome": r2Outcome,
      "R2 Score (/10)": r2Score,
      "R2 Total Score (/100)": r2Total,
      "R2 Attempts Count": r2Attempts.length,
      "R2 Attempt History": r2Attempts.map(att => `Attempt #${att.attemptNumber}: ${att.scoreOutOf10}/10 (${att.date}) - ${att.outcome} [${att.remarks || ''}]`).join('; '),
      "R2 Evaluator": r2?.by || r2Latest?.by || '',
      "R2 Evaluation Date": r2?.date || r2Latest?.date || '',
      "R2 Remarks / Feedback": r2?.remarks || r2Latest?.remarks || '',
      "R2 Market Potential (Max 30)": (r2Marks.r2_p1a || 0) + (r2Marks.r2_p1b || 0),
      "R2 Prototype Readiness (Max 20)": r2Marks.r2_p2a || 0,
      "R2 Commercialisation (Max 30)": (r2Marks.r2_p3a || 0) + (r2Marks.r2_p3b || 0),
      "R2 IP & Defensibility (Max 20)": (r2Marks.r2_p4a || 0) + (r2Marks.r2_p4b || 0)
    };
  });
}

// "6.5/10 · selected · 2026-12-04" for one attempt
function attemptText(att) {
  if (!att) return '';
  const score = att.scoreOutOf10 !== undefined && att.scoreOutOf10 !== null ? `${att.scoreOutOf10}/10` : '';
  return [score, att.outcome || '', att.date && att.date !== '—' ? att.date : ''].filter(Boolean).join(' · ');
}

// Attempts of one round, optionally only those scored by one evaluator.
const roundAttempts = (a, key, evaluator) => {
  const def = key === 'r1' ? 'Arun Kumar R' : 'Sakthivel S';
  return getRoundAttempts(a.rounds?.[key]).filter(x => !evaluator || evaluator === 'all' || String(x.by || def).toLowerCase().startsWith(evaluator.toLowerCase()));
};

function summaryRows(applications, evaluator) {
  const maxAttempts = (key) => Math.max(2, ...applications.map(a => roundAttempts(a, key, evaluator).length));
  const n1 = maxAttempts('r1');
  const n2 = maxAttempts('r2');
  return applications.map(a => {
    const a1 = roundAttempts(a, 'r1', evaluator);
    const a2 = roundAttempts(a, 'r2', evaluator);
    const row = {
      'Grant ID': a.applicationId,
      'Founder Name': a.applicantName || '',
      'Phone': a.phone || '',
      'College': a.college || '',
      'Startup / Idea': displayIdea(a),
      'Batch': a.batch || '',
      'Stage': stageLabel(a.stage),
      'Status': (a.status || '').toUpperCase(),
      'Funding': isFunded(a) ? 'Funded' : 'Not funded',
      'R1 Attempts': a1.length
    };
    for (let i = 0; i < n1; i++) row[`R1 Attempt ${i + 1}`] = attemptText(a1[i]);
    row['R2 Attempts'] = a2.length;
    for (let i = 0; i < n2; i++) row[`R2 Attempt ${i + 1}`] = attemptText(a2[i]);
    return row;
  });
}

function attemptRowsFor(applications, evaluator) {
  const rows = [];
  applications.forEach(a => {
    [['r1', 'Round 1', 'Arun Kumar R', ROUND_CRITERIA], ['r2', 'Round 2', 'Sakthivel S', ROUND2_CRITERIA]].forEach(([key, label, reviewer, criteria]) => {
      roundAttempts(a, key, evaluator).forEach((att, i) => {
        const row = {
          'Grant ID': a.applicationId,
          'Founder Name': a.applicantName || '',
          'Startup / Idea': displayIdea(a),
          'Funding': isFunded(a) ? 'Funded' : 'Not funded',
          'Round': label,
          'Attempt': att.attemptNumber || i + 1,
          'Date': att.date || '',
          'Evaluator': att.by || reviewer,
          'Score (/10)': att.scoreOutOf10 ?? '',
          'Total (/100)': att.total ?? '',
          'Outcome': att.outcome || '',
          'Remarks': att.remarks || ''
        };
        criteria.forEach(c => {
          const got = c.sub.reduce((sum, q) => sum + (typeof att.marks?.[q.key] === 'number' ? att.marks[q.key] : 0), 0);
          row[`${c.label} (max ${c.sub.reduce((m, q) => m + q.max, 0)})`] = got;
        });
        rows.push(row);
      });
    });
  });
  return rows;
}

const appendSheet = (wb, rows, name) => {
  XLSX.utils.book_append_sheet(wb, rows.length ? XLSX.utils.json_to_sheet(rows) : XLSX.utils.aoa_to_sheet([['None']]), name);
};

// level: 'summary' | 'onepage' | 'detailed'. Summary sheets are split Funded / Not funded.
export function buildReportWorkbook(applications, { level = 'summary', evaluator = 'all' } = {}) {
  const wb = XLSX.utils.book_new();
  const funded = applications.filter(isFunded);
  const notFunded = applications.filter(a => !isFunded(a));
  appendSheet(wb, summaryRows(funded, evaluator), 'Funded');
  appendSheet(wb, summaryRows(notFunded, evaluator), 'Not funded');
  if (level === 'detailed') {
    appendSheet(wb, buildEvaluationRows(applications), 'Students');
    appendSheet(wb, attemptRowsFor(applications, evaluator), 'Attempt marks');
  }
  return wb;
}

export function reportWorkbookBase64(applications, opts) {
  return XLSX.write(buildReportWorkbook(applications, opts), { type: 'base64', bookType: 'xlsx' });
}

export function exportReportExcel(applications, filename, opts) {
  if (!applications || !applications.length) return false;
  try {
    XLSX.writeFile(buildReportWorkbook(applications, opts), filename.replace(/\.(csv|xlsx)$/i, '') + '.xlsx');
    return true;
  } catch (e) {
    return exportRowsToExcel(filename, 'Summary', summaryRows(applications, opts?.evaluator));
  }
}

// Kept for older callers.
export const exportSummaryExcel = (applications, filename = 'ced-summary-report.xlsx') => exportReportExcel(applications, filename, { level: 'summary' });
export const exportDetailedExcel = (applications, filename = 'ced-detailed-report.xlsx') => exportReportExcel(applications, filename, { level: 'detailed' });
