import { fmtDate, stageLabel } from './utils.js';
import { getRoundAttempts } from './dbStore.js';
import { isFunded, displayIdea, attemptSeries, hasAttemptGraph, attemptTimeline } from './reportUtils.js';
import { attemptsChartSvg, timelineChartSvg } from './chartSvg.js';

// Escape HTML special characters to prevent XSS in print output
function escHtml(s) {
  if (s === undefined || s === null) return '';
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

export function printStudentReport(app) {
  if (!app) return;
  const printWindow = window.open('', '_blank');
  if (!printWindow) return false;

  const r1 = app.rounds?.r1;
  const r2 = app.rounds?.r2;
  const r1Attempts = getRoundAttempts(r1);
  const r2Attempts = getRoundAttempts(r2);

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <title>Grant Application Report - ${escHtml(app.applicationId)}</title>
      <style>
        body { font-family: sans-serif; margin: 30px; color: #1e293b; font-size: 13px; line-height: 1.5; }
        .header { display: flex; align-items: center; justify-content: space-between; border-bottom: 2px solid #0A2240; padding-bottom: 12px; margin-bottom: 20px; }
        .org-title { font-size: 18px; font-weight: bold; color: #0A2240; }
        .sub-title { font-size: 12px; color: #64748b; }
        .badge { display: inline-block; padding: 4px 10px; background: #e2e8f0; border-radius: 12px; font-weight: bold; font-size: 11px; }
        .badge-selected { background: #dcfce7; color: #15803d; }
        .badge-rejected { background: #fee2e2; color: #b91c1c; }
        .badge-pending { background: #fef3c7; color: #b45309; }
        .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-bottom: 20px; }
        .card { background: #f8fafc; border: 1px solid #e2e8f0; padding: 12px; border-radius: 6px; }
        .card-title { font-size: 11px; text-transform: uppercase; color: #64748b; font-weight: bold; margin-bottom: 6px; }
        .val { font-size: 14px; font-weight: bold; color: #0f172a; }
        table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 8px 10px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; font-size: 11px; text-transform: uppercase; font-weight: bold; }
        .section-header { font-size: 14px; font-weight: bold; color: #0A2240; margin-top: 20px; border-bottom: 1px solid #cbd5e1; padding-bottom: 4px; }
      </style>
    </head>
    <body>
      <div class="header">
        <div>
          <div class="org-title">CED GRANT MANAGEMENT</div>
          <div class="sub-title">Centre for Entrepreneurship Development, Anna University</div>
        </div>
        <div style="text-align: right;">
          <div style="font-family: monospace; font-size: 16px; font-weight: bold; color: #0B6E8A;">${escHtml(app.applicationId)}</div>
          <div class="sub-title">Date: ${escHtml(fmtDate(app.createdDate))}</div>
        </div>
      </div>

      <div class="grid">
        <div class="card">
          <div class="card-title">Applicant Name</div>
          <div class="val">${escHtml(app.applicantName)}</div>
          <div style="color: #64748b; margin-top: 4px;">Phone: ${escHtml(app.phone)} | Email: ${escHtml(app.email || 'N/A')}</div>
        </div>
        <div class="card">
          <div class="card-title">Pipeline Stage &amp; Status</div>
          <div class="val">${escHtml(stageLabel(app.stage))}</div>
          <div style="margin-top: 4px;"><span class="badge">${escHtml((app.status || '').toUpperCase())}</span></div>
        </div>
      </div>

      <div class="section-header">Idea &amp; Project Summary</div>
      <table>
        <tr><td style="width: 200px; font-weight: bold;">Idea / Startup Name</td><td>${escHtml(displayIdea(app) || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Sector / Domain</td><td>${escHtml(app.sector || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Problem Statement</td><td>${escHtml(app.problemStatement || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Proposed Solution</td><td>${escHtml(app.proposedSolution || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Funding</td><td>${isFunded(app) ? 'Funded' : 'Not funded'}</td></tr>
      </table>

      <!-- CED Evaluation & Rounds Attempt Tracking Section -->
      <div class="section-header">CED Evaluation &amp; Round Attempts</div>
      <table>
        <thead>
          <tr>
            <th style="width: 170px;">Evaluation Round</th>
            <th style="width: 110px; text-align: center;">Total Attempts</th>
            <th style="width: 90px; text-align: center;">Latest Score</th>
            <th style="width: 90px; text-align: center;">Decision</th>
            <th style="width: 130px;">Primary Evaluator</th>
            <th>Attempt History Breakdown</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td style="font-weight: bold;">Round 1: Screening &amp; Technical</td>
            <td style="text-align: center; font-weight: 700; color: #0284c7;">
              ${r1Attempts.length} ${r1Attempts.length === 1 ? 'Attempt' : 'Attempts'}
            </td>
            <td style="text-align: center; font-weight: 800; color: #0A2240;">
              ${r1?.scoreOutOf10 !== undefined ? `${r1.scoreOutOf10}/10` : 'Pending'}
            </td>
            <td style="text-align: center;">
              <span class="badge ${r1?.status === 'selected' ? 'badge-selected' : r1?.status === 'rejected' ? 'badge-rejected' : 'badge-pending'}">
                ${escHtml((r1?.status || 'Pending').toUpperCase())}
              </span>
            </td>
            <td>${escHtml(r1?.by || 'Arun Kumar R')}</td>
            <td>
              ${r1Attempts.length > 0 ? (
                r1Attempts.map(att => `
                  <div style="margin-bottom: 4px; padding-bottom: 4px; border-bottom: 1px dashed #e2e8f0;">
                    <strong>Attempt #${att.attemptNumber}</strong> (${escHtml(att.date || '—')}): <strong>${att.scoreOutOf10}/10</strong> &middot; <em>${escHtml(att.outcome || 'Pending')}</em>
                    ${att.remarks ? `<br/><span style="color: #64748b; font-size: 11.5px;">&ldquo;${escHtml(att.remarks)}&rdquo;</span>` : ''}
                  </div>
                `).join('')
              ) : '<span style="color: #94a3b8;">No attempts recorded yet</span>'}
            </td>
          </tr>
          <tr>
            <td style="font-weight: bold;">Round 2: Commercial &amp; Prototype</td>
            <td style="text-align: center; font-weight: 700; color: #6d28d9;">
              ${r2Attempts.length} ${r2Attempts.length === 1 ? 'Attempt' : 'Attempts'}
            </td>
            <td style="text-align: center; font-weight: 800; color: #0A2240;">
              ${r2?.scoreOutOf10 !== undefined ? `${r2.scoreOutOf10}/10` : 'Pending'}
            </td>
            <td style="text-align: center;">
              <span class="badge ${r2?.status === 'selected' ? 'badge-selected' : r2?.status === 'rejected' ? 'badge-rejected' : 'badge-pending'}">
                ${escHtml((r2?.status || 'Pending').toUpperCase())}
              </span>
            </td>
            <td>${escHtml(r2?.by || 'Sakthivel S')}</td>
            <td>
              ${r2Attempts.length > 0 ? (
                r2Attempts.map(att => `
                  <div style="margin-bottom: 4px; padding-bottom: 4px; border-bottom: 1px dashed #e2e8f0;">
                    <strong>Attempt #${att.attemptNumber}</strong> (${escHtml(att.date || '—')}): <strong>${att.scoreOutOf10}/10</strong> &middot; <em>${escHtml(att.outcome || 'Pending')}</em>
                    ${att.remarks ? `<br/><span style="color: #64748b; font-size: 11.5px;">&ldquo;${escHtml(att.remarks)}&rdquo;</span>` : ''}
                  </div>
                `).join('')
              ) : '<span style="color: #94a3b8;">No attempts recorded yet</span>'}
            </td>
          </tr>
        </tbody>
      </table>

      <div class="section-header">Academic &amp; Personal Info</div>
      <table>
        <tr><td style="width: 200px; font-weight: bold;">College / Institution</td><td>${escHtml(app.college || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Department</td><td>${escHtml(app.department || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Year / Semester</td><td>${escHtml(app.year || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Roll Number</td><td>${escHtml(app.rollNumber || '—')}</td></tr>
        <tr><td style="font-weight: bold;">Batch / Cohort</td><td>${escHtml(app.batch || '—')}</td></tr>
      </table>

      ${app.history && app.history.length ? `
        <div class="section-header">Audit History</div>
        <table>
          <thead>
            <tr><th>Date</th><th>Action</th><th>User</th><th>Remarks</th></tr>
          </thead>
          <tbody>
            ${app.history.map(h => `<tr><td>${escHtml(h.date)} ${escHtml(h.time || '')}</td><td>${escHtml(h.action)}</td><td>${escHtml(h.user)}</td><td>${escHtml(h.remarks || '—')}</td></tr>`).join('')}
          </tbody>
        </table>
      ` : ''}

      <script>
        window.onload = function() { window.print(); }
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
}

export function printStudentEvaluationReport(apps, reportTitle = 'Student Evaluation Dossier') {
  if (!apps || !apps.length) return false;
  const printWindow = window.open('', '_blank');
  if (!printWindow) return false;

  const appList = Array.isArray(apps) ? apps : [apps];
  const totalApps = appList.length;
  const todayStr = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });

  // Evaluation summary stats
  const r1Evaluated = appList.filter(a => a.rounds?.r1?.scoreOutOf10 !== undefined || a.rounds?.r1?.attempts?.length).length;
  const r2Evaluated = appList.filter(a => a.rounds?.r2?.scoreOutOf10 !== undefined || a.rounds?.r2?.attempts?.length).length;
  const selectedCount = appList.filter(a => a.rounds?.r2?.status === 'selected' || a.rounds?.r1?.status === 'selected' || a.status === 'selected').length;

  let r1TotalAttemptsCount = 0;
  let r2TotalAttemptsCount = 0;
  let multiAttemptCandidatesCount = 0;

  appList.forEach(a => {
    const r1Att = getRoundAttempts(a.rounds?.r1);
    const r2Att = getRoundAttempts(a.rounds?.r2);
    r1TotalAttemptsCount += r1Att.length;
    r2TotalAttemptsCount += r2Att.length;
    if (r1Att.length > 1 || r2Att.length > 1) {
      multiAttemptCandidatesCount++;
    }
  });

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <title>${escHtml(reportTitle)} - CED Anna University</title>
      <style>
        * { box-sizing: border-box; }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
          margin: 25px 30px;
          color: #0f172a;
          font-size: 12.5px;
          line-height: 1.45;
          background: #fff;
        }
        .header {
          display: flex;
          align-items: center;
          justify-content: space-between;
          border-bottom: 2.5px solid #0A2240;
          padding-bottom: 12px;
          margin-bottom: 18px;
        }
        .org-title { font-size: 17px; font-weight: 800; color: #0A2240; text-transform: uppercase; letter-spacing: 0.3px; }
        .sub-title { font-size: 11.5px; color: #475569; margin-top: 2px; }
        .doc-badge {
          font-family: monospace;
          font-size: 13px;
          font-weight: 700;
          color: #0B6E8A;
          background: #f0fdfa;
          padding: 4px 10px;
          border-radius: 6px;
          border: 1px solid #ccfbf1;
        }
        .kpi-row {
          display: grid;
          grid-template-columns: repeat(5, 1fr);
          gap: 10px;
          margin-bottom: 18px;
        }
        .kpi-box {
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          border-radius: 8px;
          padding: 10px 14px;
        }
        .kpi-lbl { font-size: 10px; text-transform: uppercase; font-weight: 700; color: #64748b; }
        .kpi-val { font-size: 18px; font-weight: 800; color: #0A2240; margin-top: 2px; }
        .kpi-sub { font-size: 10px; color: #64748b; font-weight: 600; margin-top: 2px; }
        table { width: 100%; border-collapse: collapse; margin-top: 8px; margin-bottom: 16px; font-size: 12px; }
        th, td { border: 1px solid #cbd5e1; padding: 7px 9px; text-align: left; vertical-align: top; }
        th { background: #f1f5f9; font-size: 10.5px; text-transform: uppercase; font-weight: 700; color: #334155; }
        .score-pill {
          display: inline-block;
          font-weight: 800;
          padding: 2px 8px;
          border-radius: 12px;
          font-size: 11.5px;
        }
        .score-good { background: #dcfce7; color: #166534; }
        .score-mid { background: #fef3c7; color: #92400e; }
        .score-none { background: #f1f5f9; color: #64748b; }
        .badge {
          display: inline-block;
          padding: 3px 8px;
          border-radius: 999px;
          font-size: 10.5px;
          font-weight: 700;
          text-transform: uppercase;
        }
        .badge-selected { background: #dcfce7; color: #15803d; }
        .badge-rejected { background: #fee2e2; color: #b91c1c; }
        .badge-pending { background: #fef3c7; color: #b45309; }
        .student-dossier {
          margin-bottom: 24px;
          border-top: 2px dashed #cbd5e1;
          padding-top: 20px;
        }
        .student-dossier:first-of-type {
          border-top: none;
          padding-top: 0;
        }
        .section-title {
          font-size: 13px;
          font-weight: 800;
          color: #0A2240;
          margin: 14px 0 6px 0;
          display: flex;
          align-items: center;
          gap: 6px;
        }
        .profile-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px 16px;
          background: #f8fafc;
          border: 1px solid #e2e8f0;
          padding: 12px;
          border-radius: 8px;
          margin-bottom: 12px;
        }
        .profile-item { font-size: 12px; }
        .profile-lbl { color: #64748b; font-weight: 600; font-size: 10.5px; text-transform: uppercase; }
        .profile-val { font-weight: 700; color: #0f172a; }
        .eval-grid {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 14px;
          margin-bottom: 12px;
        }
        .eval-card {
          border: 1.5px solid #e2e8f0;
          border-radius: 8px;
          padding: 12px;
          background: #ffffff;
        }
        .eval-card-header {
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          border-bottom: 1px solid #e2e8f0;
          padding-bottom: 8px;
          margin-bottom: 8px;
        }
        .eval-round-name { font-size: 13px; font-weight: 800; color: #0A2240; }
        .eval-reviewer { font-size: 11px; color: #64748b; }
        .eval-attempt-badge {
          display: inline-block;
          font-size: 10.5px;
          font-weight: 700;
          padding: 2px 7px;
          border-radius: 4px;
          margin-top: 3px;
        }
        .remarks-box {
          background: #f8fafc;
          border-left: 3px solid #0B6E8A;
          padding: 6px 10px;
          font-size: 11.5px;
          color: #334155;
          margin-top: 8px;
          border-radius: 0 4px 4px 0;
        }
        .sig-block {
          margin-top: 24px;
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 40px;
          padding-top: 14px;
        }
        .sig-line {
          border-top: 1px solid #64748b;
          text-align: center;
          padding-top: 6px;
          font-size: 11px;
          color: #475569;
          font-weight: 600;
        }
        @media print {
          body { margin: 12mm 15mm; font-size: 11.5px; }
          .page-break { page-break-after: always; break-after: page; }
          .no-print { display: none !important; }
          .eval-card { break-inside: avoid; }
          table { break-inside: auto; }
          tr { break-inside: avoid; }
        }
      </style>
    </head>
    <body>
      <div class="no-print" style="background: #0A2240; color: #fff; padding: 10px 16px; border-radius: 6px; margin-bottom: 20px; display: flex; justify-content: space-between; align-items: center;">
        <span style="font-weight: 700;">Evaluation Report Preview — ${totalApps} Student${totalApps === 1 ? '' : 's'} Selected</span>
        <button onclick="window.print()" style="background: #0B6E8A; color: #fff; border: none; padding: 6px 14px; border-radius: 4px; font-weight: bold; cursor: pointer;">
          Print / Save as PDF ⎙
        </button>
      </div>

      <div class="header">
        <div>
          <div class="org-title">Centre for Entrepreneurship Development (CED)</div>
          <div class="sub-title">Anna University, Chennai &middot; Innovation Voucher Programme (IVP)</div>
          <div style="font-size: 13px; font-weight: 700; color: #0B6E8A; margin-top: 4px;">
            ${escHtml(reportTitle)}
          </div>
        </div>
        <div style="text-align: right;">
          <div class="doc-badge">DOSSIER-${escHtml(todayStr).replace(/\s/g, '')}</div>
          <div class="sub-title" style="margin-top: 4px;">Generated: ${escHtml(todayStr)}</div>
          <div class="sub-title">Total Records: <strong>${totalApps}</strong></div>
        </div>
      </div>

      <div class="kpi-row">
        <div class="kpi-box">
          <div class="kpi-lbl">Total Candidates</div>
          <div class="kpi-val">${totalApps}</div>
          <div class="kpi-sub">Applications</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Round 1 Evaluated</div>
          <div class="kpi-val" style="color: #0B6E8A;">${r1Evaluated}</div>
          <div class="kpi-sub">${r1TotalAttemptsCount} total attempts</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Round 2 Evaluated</div>
          <div class="kpi-val" style="color: #6366f1;">${r2Evaluated}</div>
          <div class="kpi-sub">${r2TotalAttemptsCount} total attempts</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Re-attempted Candidates</div>
          <div class="kpi-val" style="color: #d97706;">${multiAttemptCandidatesCount}</div>
          <div class="kpi-sub">&gt;1 attempt on R1/R2</div>
        </div>
        <div class="kpi-box">
          <div class="kpi-lbl">Selected / Qualified</div>
          <div class="kpi-val" style="color: #16a34a;">${selectedCount}</div>
          <div class="kpi-sub">Approved for grant</div>
        </div>
      </div>

      ${totalApps > 1 ? `
        <div class="section-title">Evaluation Summary Matrix (${totalApps} Candidates)</div>
        <table>
          <thead>
            <tr>
              <th style="width: 105px;">Grant ID</th>
              <th>Student &amp; College</th>
              <th>Startup / Project Idea</th>
              <th style="width: 120px; text-align: center;">Round 1 Score &amp; Attempts</th>
              <th style="width: 120px; text-align: center;">Round 2 Score &amp; Attempts</th>
              <th style="width: 90px; text-align: center;">Outcome</th>
            </tr>
          </thead>
          <tbody>
            ${appList.map(a => {
              const r1 = a.rounds?.r1;
              const r1Attempts = getRoundAttempts(r1);
              const r1Latest = r1Attempts.length ? r1Attempts[r1Attempts.length - 1] : null;
              const r1Score = r1?.scoreOutOf10 !== undefined ? r1.scoreOutOf10 : r1Latest?.scoreOutOf10;

              const r2 = a.rounds?.r2;
              const r2Attempts = getRoundAttempts(r2);
              const r2Latest = r2Attempts.length ? r2Attempts[r2Attempts.length - 1] : null;
              const r2Score = r2?.scoreOutOf10 !== undefined ? r2.scoreOutOf10 : r2Latest?.scoreOutOf10;

              const outcome = r2?.status || r2Latest?.outcome || r1?.status || r1Latest?.outcome || a.status || 'Pending';
              const outcomeBadgeClass = outcome === 'selected' ? 'badge-selected' : outcome === 'rejected' ? 'badge-rejected' : 'badge-pending';

              return `
                <tr>
                  <td style="font-family: monospace; font-weight: 700; color: #0B6E8A;">${escHtml(a.applicationId)}</td>
                  <td>
                    <strong>${escHtml(a.applicantName)}</strong>
                    <div style="font-size: 11px; color: #64748b;">${escHtml(a.college || '—')}</div>
                  </td>
                  <td>
                    <div style="font-weight: 600;">${escHtml(displayIdea(a) || '—')}</div>
                    <div style="font-size: 11px; color: #64748b;">${escHtml(a.sector || 'General')}</div>
                  </td>
                  <td style="text-align: center;">
                    ${r1Score !== undefined ? `
                      <span class="score-pill ${r1Score >= 7 ? 'score-good' : r1Score >= 4 ? 'score-mid' : 'score-none'}">${r1Score}/10</span>
                      <div style="font-size: 10px; font-weight: 700; color: #0369a1; margin-top: 2px;">
                        ${r1Attempts.length} ${r1Attempts.length === 1 ? 'Attempt' : 'Attempts'}
                      </div>
                      ${r1Attempts.length > 1 ? `
                        <div style="font-size: 9px; color: #64748b; margin-top: 1px;">
                          ${r1Attempts.map(att => `Att #${att.attemptNumber}: ${att.scoreOutOf10}`).join(' → ')}
                        </div>
                      ` : ''}
                    ` : '<span style="color: #94a3b8;">0 Attempts</span>'}
                  </td>
                  <td style="text-align: center;">
                    ${r2Score !== undefined ? `
                      <span class="score-pill ${r2Score >= 7 ? 'score-good' : r2Score >= 4 ? 'score-mid' : 'score-none'}">${r2Score}/10</span>
                      <div style="font-size: 10px; font-weight: 700; color: #6d28d9; margin-top: 2px;">
                        ${r2Attempts.length} ${r2Attempts.length === 1 ? 'Attempt' : 'Attempts'}
                      </div>
                      ${r2Attempts.length > 1 ? `
                        <div style="font-size: 9px; color: #64748b; margin-top: 1px;">
                          ${r2Attempts.map(att => `Att #${att.attemptNumber}: ${att.scoreOutOf10}`).join(' → ')}
                        </div>
                      ` : ''}
                    ` : '<span style="color: #94a3b8;">0 Attempts</span>'}
                  </td>
                  <td style="text-align: center;">
                    <span class="badge ${outcomeBadgeClass}">${escHtml(outcome)}</span>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
        <div class="page-break"></div>
      ` : ''}

      ${appList.map((a, idx) => {
        const r1 = a.rounds?.r1;
        const r1Attempts = getRoundAttempts(r1);
        const r1Latest = r1Attempts.length ? r1Attempts[r1Attempts.length - 1] : null;
        const r1Score = r1?.scoreOutOf10 !== undefined ? r1.scoreOutOf10 : r1Latest?.scoreOutOf10;
        const r1Total = r1?.total !== undefined ? r1.total : r1Latest?.total;
        const r1Marks = r1Latest?.marks || {};
        const r1Outcome = r1?.status || r1Latest?.outcome || (r1Score !== undefined ? 'Evaluated' : 'Pending');
        const r1By = r1Latest?.by || r1?.by || 'Arun Kumar R (Reviewer)';
        const r1Date = r1Latest?.date || r1?.date || '—';
        const r1Remarks = r1Latest?.remarks || r1?.remarks || 'No detailed remarks provided.';

        const r2 = a.rounds?.r2;
        const r2Attempts = getRoundAttempts(r2);
        const r2Latest = r2Attempts.length ? r2Attempts[r2Attempts.length - 1] : null;
        const r2Score = r2?.scoreOutOf10 !== undefined ? r2.scoreOutOf10 : r2Latest?.scoreOutOf10;
        const r2Total = r2?.total !== undefined ? r2.total : r2Latest?.total;
        const r2Marks = r2Latest?.marks || {};
        const r2Outcome = r2?.status || r2Latest?.outcome || (r2Score !== undefined ? 'Evaluated' : 'Pending');
        const r2By = r2Latest?.by || r2?.by || 'Sakthivel S (Reviewer)';
        const r2Date = r2Latest?.date || r2?.date || '—';
        const r2Remarks = r2Latest?.remarks || r2?.remarks || 'No detailed remarks provided.';

        const funded = isFunded(a);

        return `
          <div class="student-dossier">
            <div style="display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; border-bottom: 1.5px solid #0A2240; padding-bottom: 8px;">
              <div>
                <span style="font-size: 11px; text-transform: uppercase; font-weight: 700; color: #0B6E8A; letter-spacing: 0.5px;">Candidate Assessment Dossier #${idx + 1}</span>
                <h2 style="font-size: 16px; margin: 2px 0 0 0; color: #0A2240;">${escHtml(a.applicantName)}</h2>
              </div>
              <div style="text-align: right;">
                <span style="font-family: monospace; font-size: 14px; font-weight: 800; color: #0A2240;">${escHtml(a.applicationId)}</span>
                <div style="font-size: 11px; color: #64748b;">Stage: <strong>${escHtml(stageLabel(a.stage))}</strong></div>
              </div>
            </div>

            <!-- Profile Info Grid -->
            <div class="profile-grid">
              <div class="profile-item"><div class="profile-lbl">College / Institution</div><div class="profile-val">${escHtml(a.college || '—')}</div></div>
              <div class="profile-item"><div class="profile-lbl">Department &amp; Year</div><div class="profile-val">${escHtml(a.department || '—')} &middot; ${escHtml(a.year || '—')}</div></div>
              <div class="profile-item"><div class="profile-lbl">Roll Number</div><div class="profile-val" style="font-family: monospace;">${escHtml(a.rollNumber || '—')}</div></div>
              <div class="profile-item"><div class="profile-lbl">Contact Details</div><div class="profile-val">${escHtml(a.phone)} &middot; ${escHtml(a.email || '—')}</div></div>
              <div class="profile-item"><div class="profile-lbl">Project / Startup Name</div><div class="profile-val" style="color: #0B6E8A;">${escHtml(displayIdea(a) || '—')}</div></div>
              <div class="profile-item"><div class="profile-lbl">Domain &amp; Funding</div><div class="profile-val">${escHtml(a.sector || 'General')} &middot; ${isFunded(a) ? 'Funded' : 'Not funded'}</div></div>
            </div>

            ${a.problemStatement ? `
              <div style="margin-bottom: 10px; font-size: 11.5px;">
                <strong>Problem Statement:</strong> <span style="color: #334155;">${escHtml(a.problemStatement)}</span>
              </div>
            ` : ''}

            <!-- 2-Column Evaluations: Round 1 & Round 2 -->
            <div class="eval-grid">
              <!-- Round 1 Card -->
              <div class="eval-card">
                <div class="eval-card-header">
                  <div>
                    <div class="eval-round-name">Round 1: Screening &amp; Feasibility</div>
                    <div class="eval-reviewer">Latest Evaluator: ${escHtml(r1By)} &middot; ${escHtml(r1Date)}</div>
                    <div style="font-size: 11px; font-weight: 700; color: #0284c7; margin-top: 3px;">
                      Recorded Attempts: <strong>${r1Attempts.length}</strong> ${r1Attempts.length === 1 ? 'attempt' : 'attempts'}
                    </div>
                  </div>
                  <div style="text-align: right;">
                    <span class="badge ${r1Outcome === 'selected' ? 'badge-selected' : r1Outcome === 'rejected' ? 'badge-rejected' : 'badge-pending'}">${escHtml(r1Outcome)}</span>
                    <div style="font-size: 13px; font-weight: 800; color: #0A2240; margin-top: 3px;">
                      ${r1Score !== undefined ? `${r1Score} / 10 <span style="font-size: 10px; color: #64748b;">(${r1Total || 0}/100)</span>` : 'Not Scored'}
                    </div>
                  </div>
                </div>

                ${r1Attempts.length > 0 ? `
                  <div style="margin-bottom: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 8px;">
                    <div style="font-size: 10px; text-transform: uppercase; font-weight: 800; color: #475569; margin-bottom: 4px;">
                      Round 1 Attempt History (${r1Attempts.length} Attempt${r1Attempts.length > 1 ? 's' : ''}):
                    </div>
                    <table style="width: 100%; border-collapse: collapse; font-size: 10.5px; margin: 0;">
                      <thead>
                        <tr style="background: #edf2f7;">
                          <th style="padding: 4px 6px;">Attempt #</th>
                          <th style="padding: 4px 6px;">Date</th>
                          <th style="padding: 4px 6px;">Evaluator</th>
                          <th style="padding: 4px 6px; text-align: center;">Score</th>
                          <th style="padding: 4px 6px; text-align: center;">Outcome</th>
                          <th style="padding: 4px 6px;">Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${r1Attempts.map(att => `
                          <tr>
                            <td style="padding: 4px 6px; font-weight: 700;">Attempt #${att.attemptNumber}</td>
                            <td style="padding: 4px 6px;">${escHtml(att.date || '—')}</td>
                            <td style="padding: 4px 6px;">${escHtml(att.by || 'Arun Kumar R')}</td>
                            <td style="padding: 4px 6px; text-align: center; font-weight: 800; color: #0A2240;">${att.scoreOutOf10}/10</td>
                            <td style="padding: 4px 6px; text-align: center;">
                              <span class="badge ${att.outcome === 'selected' ? 'badge-selected' : att.outcome === 'rejected' ? 'badge-rejected' : 'badge-pending'}" style="font-size: 9px; padding: 1px 5px;">
                                ${escHtml(att.outcome || 'Pending')}
                              </span>
                            </td>
                            <td style="padding: 4px 6px; font-size: 10px; color: #475569;">${escHtml(att.remarks || '—')}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : ''}

                <div style="font-size: 10.5px; font-weight: 700; color: #0A2240; margin-bottom: 3px; text-transform: uppercase;">
                  Latest Scoring Criteria Breakdown:
                </div>
                <table>
                  <thead>
                    <tr><th>Evaluation Criterion</th><th style="width: 50px; text-align: right;">Max</th><th style="width: 50px; text-align: right;">Score</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>Problem / Need Significance</td><td style="text-align: right;">20</td><td style="text-align: right; font-weight: 700;">${(r1Marks.p1a || 0) + (r1Marks.p1b || 0)}</td></tr>
                    <tr><td>Innovation &amp; Originality</td><td style="text-align: right;">20</td><td style="text-align: right; font-weight: 700;">${(r1Marks.p2a || 0) + (r1Marks.p2b || 0)}</td></tr>
                    <tr><td>Technical Feasibility</td><td style="text-align: right;">30</td><td style="text-align: right; font-weight: 700;">${r1Marks.p3a || 0}</td></tr>
                    <tr><td>Solution &amp; Concept Clarity</td><td style="text-align: right;">20</td><td style="text-align: right; font-weight: 700;">${r1Marks.p4a || 0}</td></tr>
                    <tr><td>Proposal Presentation &amp; Pitch</td><td style="text-align: right;">10</td><td style="text-align: right; font-weight: 700;">${r1Marks.p9a || 0}</td></tr>
                  </tbody>
                </table>

                <div class="remarks-box">
                  <strong>Remarks:</strong> ${escHtml(r1Remarks)}
                </div>
              </div>

              <!-- Round 2 Card -->
              <div class="eval-card">
                <div class="eval-card-header">
                  <div>
                    <div class="eval-round-name">Round 2: Commercial &amp; Prototype</div>
                    <div class="eval-reviewer">Latest Evaluator: ${escHtml(r2By)} &middot; ${escHtml(r2Date)}</div>
                    <div style="font-size: 11px; font-weight: 700; color: #6d28d9; margin-top: 3px;">
                      Recorded Attempts: <strong>${r2Attempts.length}</strong> ${r2Attempts.length === 1 ? 'attempt' : 'attempts'}
                    </div>
                  </div>
                  <div style="text-align: right;">
                    <span class="badge ${r2Outcome === 'selected' ? 'badge-selected' : r2Outcome === 'rejected' ? 'badge-rejected' : 'badge-pending'}">${escHtml(r2Outcome)}</span>
                    <div style="font-size: 13px; font-weight: 800; color: #0A2240; margin-top: 3px;">
                      ${r2Score !== undefined ? `${r2Score} / 10 <span style="font-size: 10px; color: #64748b;">(${r2Total || 0}/100)</span>` : 'Not Scored'}
                    </div>
                  </div>
                </div>

                ${r2Attempts.length > 0 ? `
                  <div style="margin-bottom: 10px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 8px;">
                    <div style="font-size: 10px; text-transform: uppercase; font-weight: 800; color: #475569; margin-bottom: 4px;">
                      Round 2 Attempt History (${r2Attempts.length} Attempt${r2Attempts.length > 1 ? 's' : ''}):
                    </div>
                    <table style="width: 100%; border-collapse: collapse; font-size: 10.5px; margin: 0;">
                      <thead>
                        <tr style="background: #edf2f7;">
                          <th style="padding: 4px 6px;">Attempt #</th>
                          <th style="padding: 4px 6px;">Date</th>
                          <th style="padding: 4px 6px;">Evaluator</th>
                          <th style="padding: 4px 6px; text-align: center;">Score</th>
                          <th style="padding: 4px 6px; text-align: center;">Outcome</th>
                          <th style="padding: 4px 6px;">Remarks</th>
                        </tr>
                      </thead>
                      <tbody>
                        ${r2Attempts.map(att => `
                          <tr>
                            <td style="padding: 4px 6px; font-weight: 700;">Attempt #${att.attemptNumber}</td>
                            <td style="padding: 4px 6px;">${escHtml(att.date || '—')}</td>
                            <td style="padding: 4px 6px;">${escHtml(att.by || 'Sakthivel S')}</td>
                            <td style="padding: 4px 6px; text-align: center; font-weight: 800; color: #0A2240;">${att.scoreOutOf10}/10</td>
                            <td style="padding: 4px 6px; text-align: center;">
                              <span class="badge ${att.outcome === 'selected' ? 'badge-selected' : att.outcome === 'rejected' ? 'badge-rejected' : 'badge-pending'}" style="font-size: 9px; padding: 1px 5px;">
                                ${escHtml(att.outcome || 'Pending')}
                              </span>
                            </td>
                            <td style="padding: 4px 6px; font-size: 10px; color: #475569;">${escHtml(att.remarks || '—')}</td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : ''}

                <div style="font-size: 10.5px; font-weight: 700; color: #0A2240; margin-bottom: 3px; text-transform: uppercase;">
                  Latest Scoring Criteria Breakdown:
                </div>
                <table>
                  <thead>
                    <tr><th>Evaluation Criterion</th><th style="width: 50px; text-align: right;">Max</th><th style="width: 50px; text-align: right;">Score</th></tr>
                  </thead>
                  <tbody>
                    <tr><td>Market Potential &amp; Validation</td><td style="text-align: right;">30</td><td style="text-align: right; font-weight: 700;">${(r2Marks.r2_p1a || 0) + (r2Marks.r2_p1b || 0)}</td></tr>
                    <tr><td>Prototype / R&amp;D Readiness</td><td style="text-align: right;">20</td><td style="text-align: right; font-weight: 700;">${r2Marks.r2_p2a || 0}</td></tr>
                    <tr><td>Business Model &amp; Revenue Route</td><td style="text-align: right;">30</td><td style="text-align: right; font-weight: 700;">${(r2Marks.r2_p3a || 0) + (r2Marks.r2_p3b || 0)}</td></tr>
                    <tr><td>IP / Defensibility &amp; Regulatory</td><td style="text-align: right;">20</td><td style="text-align: right; font-weight: 700;">${(r2Marks.r2_p4a || 0) + (r2Marks.r2_p4b || 0)}</td></tr>
                  </tbody>
                </table>

                <div class="remarks-box">
                  <strong>Remarks:</strong> ${escHtml(r2Remarks)}
                </div>
              </div>
            </div>

            ${funded ? `
              <div style="background: #f0fdf4; border: 1.5px solid #86efac; border-radius: 6px; padding: 10px 14px; margin-top: 10px;">
                <strong style="color: #166534; font-size: 12.5px;">✓ Funded</strong>
                ${a.grant?.approvalDate ? `<span style="color: #14532d; margin-left: 6px;">Approved on: <strong>${escHtml(a.grant.approvalDate)}</strong></span>` : ''}
              </div>
            ` : ''}

            <!-- Signature block -->
            <div class="sig-block">
              <div class="sig-line">
                Evaluation Expert / Reviewer Sign<br/>
                <span style="font-size: 10px; color: #94a3b8;">(CED Evaluation Panel, Anna University)</span>
              </div>
              <div class="sig-line">
                Director / Programme Coordinator Sign<br/>
                <span style="font-size: 10px; color: #94a3b8;">(Centre for Entrepreneurship Development)</span>
              </div>
            </div>
          </div>
          ${idx < totalApps - 1 ? '<div class="page-break"></div>' : ''}
        `;
      }).join('')}

      <script>
        window.onload = function() {
          setTimeout(function() {
            window.print();
          }, 300);
        };
      </script>
    </body>
    </html>
  `;

  printWindow.document.open();
  printWindow.document.write(html);
  printWindow.document.close();
  return true;
}

// Compact one-table "main" report: one row per startup, suitable for printing / Save as PDF.
export function printSummaryReport(apps, reportTitle = 'Summary Report', { evaluator = 'all' } = {}) {
  if (!apps || !apps.length) return false;
  const win = window.open('', '_blank');
  if (!win) return false;

  const byEval = (att) => evaluator === 'all' || String(att.by || '').toLowerCase().startsWith(evaluator.toLowerCase());
  const roundCell = (round) => {
    const att = getRoundAttempts(round).filter(byEval);
    if (!att.length) return '—';
    return att.map((x, i) => `A${x.attemptNumber || i + 1}: ${x.scoreOutOf10 ?? '–'}/10 ${x.outcome || ''}`.trim()).map(escHtml).join('<br>');
  };
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const selected = apps.filter(a => a.status === 'selected' || a.rounds?.r1?.status === 'selected' || a.rounds?.r2?.status === 'selected').length;
  const funded = apps.filter(isFunded);
  const notFunded = apps.filter(a => !isFunded(a));
  const graphApps = apps.filter(hasAttemptGraph);
  const chart = graphApps.length ? attemptsChartSvg(attemptSeries(graphApps, evaluator)) : '';

  const rowsFor = (list) => list.map((a, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escHtml(a.applicationId)}</td>
      <td><b>${escHtml(a.applicantName)}</b><br><span class="mut">${escHtml(a.phone)}</span></td>
      <td>${escHtml(displayIdea(a))}<br><span class="mut">${escHtml(a.college)}</span></td>
      <td>${escHtml(stageLabel(a.stage))}</td>
      <td>${roundCell(a.rounds?.r1)}</td>
      <td>${roundCell(a.rounds?.r2)}</td>
      <td>${escHtml(String(a.status || '').toUpperCase())}</td>
    </tr>`).join('') || '<tr><td colspan="8" class="mut">None</td></tr>';
  const table = (title, list) => `<h2>${escHtml(title)} (${list.length})</h2>
    <table><thead><tr><th>#</th><th>Grant ID</th><th>Founder</th><th>Startup / College</th><th>Stage</th><th>Round 1 (by attempt)</th><th>Round 2 (by attempt)</th><th>Status</th></tr></thead>
    <tbody>${rowsFor(list)}</tbody></table>`;

  win.document.open();
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8" />
    <title>${escHtml(reportTitle)} - CED Anna University</title>
    <style>
      body { font-family: "Segoe UI", Arial, sans-serif; margin: 22px 26px; color: #0f172a; font-size: 11.5px; }
      .head { border-bottom: 2.5px solid #0A2240; padding-bottom: 10px; margin-bottom: 14px; }
      .org { font-size: 16px; font-weight: 800; color: #0A2240; text-transform: uppercase; }
      h1 { font-size: 15px; margin: 6px 0 2px; } h2 { font-size: 13px; color: #0A2240; margin: 16px 0 6px; } .mut { color: #64748b; font-size: 10.5px; }
      .kpis { display: flex; gap: 10px; margin-bottom: 12px; }
      .kpi { border: 1px solid #e2e8f0; background: #f8fafc; border-radius: 6px; padding: 8px 12px; }
      .kpi b { display: block; font-size: 15px; }
      .chart { max-width: 640px; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px; margin-bottom: 6px; }
      table { width: 100%; border-collapse: collapse; }
      th { background: #0A2240; color: #fff; text-align: left; padding: 6px 7px; font-size: 10.5px; }
      td { border-bottom: 1px solid #e2e8f0; padding: 5px 7px; vertical-align: top; }
      tr:nth-child(even) td { background: #f8fafc; }
      thead { display: table-header-group; } tr { page-break-inside: avoid; }
      @media print { body { margin: 10mm; } @page { size: A4 landscape; } }
    </style></head><body>
    <div class="head"><div class="org">Centre for Entrepreneurship Development · Anna University</div>
      <h1>${escHtml(reportTitle)}</h1><div class="mut">Generated on ${today}${evaluator !== 'all' ? ` · Evaluated by ${escHtml(evaluator)}` : ''}</div></div>
    <div class="kpis">
      <div class="kpi"><b>${apps.length}</b>Startups</div>
      <div class="kpi"><b>${selected}</b>Selected</div>
      <div class="kpi"><b>${funded.length}</b>Funded</div>
      <div class="kpi"><b>${notFunded.length}</b>Not funded</div>
    </div>
    ${chart ? `<h2>Marks by attempt (average)</h2><div class="chart">${chart}</div><div class="mut" style="margin-bottom:8px">Graph covers the ${graphApps.length} startup(s) with 2 or more marks.</div>` : ''}
    ${table('Funded', funded)}
    ${table('Not funded', notFunded)}
    <script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };</script>
    </body></html>`);
  win.document.close();
  return true;
}


// One A4 page per startup: who, what, where they are, every pitching attempt with marks, grant.
export function printOnePageReports(apps, reportTitle = 'One-Page Startup Report') {
  if (!apps || !apps.length) return false;
  const win = window.open('', '_blank');
  if (!win) return false;
  const today = new Date().toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  const ord = (n) => ['First', 'Second', 'Third', 'Fourth', 'Fifth'][n - 1] || ('#' + n);

  const roundBlock = (title, reviewer, round) => {
    const att = getRoundAttempts(round);
    const body = att.length ? att.map((x, i) => `
      <tr><td>${ord(x.attemptNumber || i + 1)} attempt</td><td>${escHtml(x.date && x.date !== '—' ? fmtDate(x.date) : '')}</td>
      <td><b>${escHtml(x.scoreOutOf10 ?? '–')}/10</b> (${escHtml(x.total ?? '–')}/100)</td>
      <td>${escHtml(String(x.outcome || '').toUpperCase())}</td><td>${escHtml(x.remarks || '')}</td></tr>`).join('')
      : '<tr><td colspan="5" class="mut">Not evaluated yet</td></tr>';
    return `<div class="sec">${escHtml(title)} <span class="mut">· ${escHtml(reviewer)}</span></div>
      <table><thead><tr><th style="width:15%">Attempt</th><th style="width:14%">Date</th><th style="width:20%">Marks</th><th style="width:14%">Decision</th><th>Remarks</th></tr></thead><tbody>${body}</tbody></table>`;
  };

  const pages = apps.map(a => {
    const g = a.grant || {};
    return `<section class="page">
      <div class="head"><div class="org">Centre for Entrepreneurship Development · Anna University</div>
        <div class="mut">${escHtml(reportTitle)} · Generated ${today}</div></div>
      <h1>${escHtml(a.applicantName)} <span class="id">${escHtml(a.applicationId)}</span></h1>
      <div class="facts">
        <div><span>Startup / Idea</span><b>${escHtml(displayIdea(a) || '—')}</b></div>
        <div><span>Sector</span><b>${escHtml(a.sector || '—')}</b></div>
        <div><span>College</span><b>${escHtml(a.college || '—')}</b></div>
        <div><span>Phone</span><b>${escHtml(a.phone || '—')}</b></div>
        <div><span>Batch</span><b>${escHtml(a.batch || '—')}</b></div>
        <div><span>Current stage</span><b>${escHtml(stageLabel(a.stage))}</b></div>
        <div><span>Status</span><b>${escHtml(String(a.status || '').toUpperCase())}</b></div>
        <div><span>Funding</span><b>${isFunded(a) ? 'Funded' : 'Not funded'}</b></div>
      </div>
      ${a.problemStatement ? `<div class="sec">Problem</div><p>${escHtml(a.problemStatement).slice(0, 380)}</p>` : ''}
      ${a.proposedSolution ? `<div class="sec">Solution</div><p>${escHtml(a.proposedSolution).slice(0, 380)}</p>` : ''}
      ${roundBlock('Round 1 — Pitching', 'Arun Kumar R', a.rounds?.r1)}
      ${roundBlock('Round 2 — Final panel', 'Sakthivel S', a.rounds?.r2)}
      ${hasAttemptGraph(a) ? `<div class="sec">Marks across attempts</div>
      <div style="max-width: 520px;">${timelineChartSvg(attemptTimeline(a), { width: 560, height: 200 })}</div>` : ''}
      ${isFunded(a) ? `<div class="sec">Phase releases</div>
      <p>Phase 1: ${escHtml(g.phase1?.status || 'pending')} &nbsp;·&nbsp; Phase 2: ${escHtml(g.phase2?.status || 'pending')} &nbsp;·&nbsp; Phase 3: ${escHtml(g.phase3?.status || 'pending')}</p>` : ''}
    </section>`;
  }).join('');

  win.document.open();
  win.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8" /><title>${escHtml(reportTitle)} - CED Anna University</title>
    <style>
      body { font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; font-size: 12px; margin: 0; }
      .page { padding: 16mm 14mm; page-break-after: always; height: 267mm; box-sizing: border-box; overflow: hidden; }
      .page:last-child { page-break-after: auto; }
      .head { border-bottom: 2.5px solid #0A2240; padding-bottom: 8px; margin-bottom: 12px; }
      .org { font-size: 14px; font-weight: 800; color: #0A2240; text-transform: uppercase; }
      h1 { font-size: 20px; margin: 0 0 10px; } .id { font-size: 12px; color: #0B6E8A; font-family: monospace; margin-left: 8px; }
      .mut { color: #64748b; font-size: 11px; }
      .facts { display: grid; grid-template-columns: 1fr 1fr 1fr 1fr; gap: 8px; margin-bottom: 8px; }
      .facts div { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 6px 9px; }
      .facts span { display: block; font-size: 9.5px; text-transform: uppercase; color: #64748b; font-weight: 700; } .facts b { font-size: 12px; }
      .sec { font-weight: 800; font-size: 12.5px; color: #0A2240; margin: 12px 0 5px; border-left: 4px solid #0B6E8A; padding-left: 8px; }
      table { width: 100%; border-collapse: collapse; } th { background: #0A2240; color: #fff; text-align: left; padding: 5px 7px; font-size: 10.5px; }
      td { border-bottom: 1px solid #e2e8f0; padding: 5px 7px; vertical-align: top; } p { margin: 4px 0; line-height: 1.45; }
      @media print { @page { size: A4 portrait; margin: 0; } }
    </style></head><body>${pages}
    <script>window.onload = function () { setTimeout(function () { window.print(); }, 300); };</script></body></html>`);
  win.document.close();
  return true;
}
