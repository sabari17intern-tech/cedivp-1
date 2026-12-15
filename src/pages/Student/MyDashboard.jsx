import React from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { fmtMoney, stageLabel, stagePct, fmtDate, STAGES, stageIndex, fmtRelative, cleanCollegeName, isSameCollege, cleanAppId, resolveStudentApplication } from '../../services/utils';
import { STUDENT_DOCUMENT_SPECS, getDocLink } from '../Admin/DocumentsView';
import { getRoundAttempts } from '../../services/dbStore';

const STAGE_DETAILS = [
  {
    key: 'registration',
    step: 1,
    title: 'Registration & Initial Idea Submission',
    desc: 'Self-registration on CED portal and submission of your initial startup idea and problem statement.',
    actionPage: 'myApplication',
    actionText: 'Complete Application'
  },
  {
    key: 'bootcamp',
    step: 2,
    title: 'Ideation Bootcamp & Mentoring',
    desc: 'Participation in CED Anna University entrepreneurship bootcamp sessions, market validation, and business model design.',
    actionPage: 'myDashboard',
    actionText: 'Bootcamp Info'
  },
  {
    key: 'ced_evaluation',
    step: 3,
    title: 'Round 1: CED Technical Evaluation',
    desc: 'Online presentation and pitch deck review evaluated by Reviewer Arun Kumar R based on novelty, need, and technical feasibility.',
    actionPage: 'myDocuments',
    actionText: 'Update Pitch Deck'
  },
  {
    key: 'data_collection',
    step: 4,
    title: 'Data & Document Verification',
    desc: 'Submission and official verification of CED Consent Letter, Detailed Budget Template, MSME Udyam Certificate, and Bank Account Proof.',
    actionPage: 'myDocuments',
    actionText: 'Attach Drive Links'
  },
  {
    key: 'ced_final',
    step: 5,
    title: 'Round 2: Expert Final Evaluation',
    desc: 'Comprehensive pitch evaluation reviewed by Sakthivel S covering market potential, prototype readiness, and commercialisation strategy.',
    actionPage: 'myDashboard',
    actionText: 'View Round 2 Status'
  },
  {
    key: 'edi_evaluation',
    step: 6,
    title: 'Grant Review Committee',
    desc: 'State-level institutional review and sanction documentation clearance for Anna University incubator funding.',
    actionPage: 'myGrant',
    actionText: 'Review Status'
  },
  {
    key: 'approval',
    step: 7,
    title: 'Voucher 1 (Grant Sanction & Formal Approval)',
    desc: 'Official Sanction Letter issued and grant approval for your startup by CED Anna University.',
    actionPage: 'myGrant',
    actionText: 'View Grant Sanction'
  },
  {
    key: 'grant_phase1',
    step: 8,
    title: 'Phase 1: Initial Grant Release (40%)',
    desc: 'First tranche grant release (40% of sanctioned grant) for initial startup development and component procurement.',
    actionPage: 'myGrant',
    actionText: 'View Grant Status'
  },
  {
    key: 'grant_phase2',
    step: 9,
    title: 'Phase 2: Mid-term Grant Release (40%)',
    desc: 'Second tranche grant release (40% of sanctioned grant) for functional prototype development and testing.',
    actionPage: 'myGrant',
    actionText: 'View Grant Status'
  },
  {
    key: 'grant_phase3',
    step: 10,
    title: 'Phase 3: Final Grant Release (20%)',
    desc: 'Final tranche grant release (20% of sanctioned grant) upon completion and utilization submission.',
    actionPage: 'myGrant',
    actionText: 'View Grant Status'
  },
  {
    key: 'completed',
    step: 11,
    title: 'Voucher 2: Project Completion & Commercial Incubation',
    desc: 'Final grant release and formal graduation into Anna University startup incubator.',
    actionPage: 'myDashboard',
    actionText: 'View Incubation Certificate'
  }
];

const MyDashboard = () => {
  const { db, currentUser, navigate, markNotificationRead } = useAuth();
  const applications = db.applications || [];

  const app = resolveStudentApplication(applications, currentUser);

  if (!app) {
    return (
      <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
        <h3>No active grant application found</h3>
        <p style={{ color: 'var(--slate-500)', marginTop: '8px' }}>
          Please register your application details to get started.
        </p>
        <button className="btn btn-primary" style={{ marginTop: '14px' }} onClick={() => navigate('myApplication')}>
          Submit Application Details
        </button>
      </div>
    );
  }

  const currentStageIdx = stageIndex(app.stage);
  const currentStageDetail = STAGE_DETAILS.find(s => s.key === app.stage) || STAGE_DETAILS[0];
  const r1 = app.rounds && app.rounds.r1;
  const r2 = app.rounds && app.rounds.r2;
  const r1Attempts = getRoundAttempts(r1);
  const r2Attempts = getRoundAttempts(r2);

  // Filter notifications for this student
  const relevantNotifs = (db.notifications || []).filter(n => {
    if (!n.targetType || n.targetType === 'all') return true;
    if (n.targetType === 'batch' && (app.batch === n.targetValue || String(app.createdDate).slice(0, 4) === n.targetValue)) return true;
    if (n.targetType === 'stage') {
      if (n.targetValue === 'completed_ced_evaluation') {
        return app.rounds?.r1?.status === 'selected' || currentStageIdx > stageIndex('ced_evaluation');
      }
      return app.stage === n.targetValue;
    }
    if (n.targetType === 'individual') {
      return n.targetValue === app.applicationId || n.targetValue === app.phone || n.targetValue === currentUser?.username;
    }
    return true;
  });

  const unreadNotifs = relevantNotifs.filter(n => {
    const readBy = Array.isArray(n.readBy) ? n.readBy : [];
    return !readBy.includes(currentUser?.username);
  });

  // Check missing profile data
  const missingFields = [];
  if (!app.email) missingFields.push({ label: 'Email Address', tab: 'personal' });
  if (!app.rollNumber) missingFields.push({ label: 'Roll Number', tab: 'academic' });
  if (!app.problemStatement) missingFields.push({ label: 'Problem Statement', tab: 'idea' });
  if (!app.proposedSolution) missingFields.push({ label: 'Proposed Solution', tab: 'idea' });

  // Missing documents
  const missingDocs = STUDENT_DOCUMENT_SPECS.filter(d => !getDocLink(app, d.key));

  // College & same-college cohort metrics
  const applicantCollege = app.college ? app.college.trim() : '';
  const collegeDisplayName = cleanCollegeName(applicantCollege);
  const sameCollegeApps = (applications || []).filter(a => isSameCollege(a.college, applicantCollege));

  return (
    <div>
      {/* ── Top Header ── */}
      <div className="page-head">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '4px' }}>
            <span style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--cyan-700)', fontWeight: 700 }}>
              {cleanAppId(app.applicationId)}
            </span>
            <span className="badge badge-info">Batch {app.batch || '2026-27'}</span>
            <span className="badge badge-success">{stageLabel(app.stage)}</span>
          </div>
          <h1>Welcome, {app.applicantName}</h1>
          <div className="desc">CED Anna University Student Founder Portal &middot; Incubation Roadmap</div>
        </div>

        <div className="page-actions" style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('myDocuments')}>
            <Icon name="upload" size={13} /> Attach Drive Links
          </button>
          <button className="btn btn-primary btn-sm" onClick={() => navigate('myApplication')}>
            <Icon name="edit" size={13} /> Edit My Application Details
          </button>
        </div>
      </div>

      {/* ── Unread Notification Alert Banner (If Any) ── */}
      {unreadNotifs.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, #0A2240, #0B6E8A)',
          color: '#fff',
          padding: '16px 20px',
          borderRadius: '12px',
          marginBottom: '22px',
          boxShadow: '0 4px 16px rgba(11, 110, 138, 0.25)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '40px', height: '40px', borderRadius: '50%',
              background: 'rgba(255,255,255,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center'
            }}>
              <Icon name="megaphone" size={20} />
            </div>
            <div>
              <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cyan-300)', fontWeight: 800 }}>
                Important Notice from CED Administration ({unreadNotifs.length} new)
              </div>
              <div style={{ fontWeight: 800, fontSize: '15px', marginTop: '2px' }}>
                {unreadNotifs[0].title || 'Action Required'}
              </div>
              <div style={{ fontSize: '12.5px', color: 'rgba(255,255,255,0.85)', marginTop: '2px' }}>
                {unreadNotifs[0].text}
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              className="btn btn-xs"
              style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', border: 'none' }}
              onClick={() => markNotificationRead(unreadNotifs[0].notifId)}
            >
              Dismiss
            </button>
            <button
              className="btn btn-xs"
              style={{ background: '#fff', color: 'var(--navy-900)', border: 'none', fontWeight: 700 }}
              onClick={() => {
                markNotificationRead(unreadNotifs[0].notifId);
                if (unreadNotifs[0].link && unreadNotifs[0].link.page) navigate(unreadNotifs[0].link.page);
                else navigate('myNotifications');
              }}
            >
              View Notice →
            </button>
          </div>
        </div>
      )}

      {/* ── Main Status & Progress Banner ── */}
      <div
        className="card"
        style={{
          padding: '24px',
          marginBottom: '22px',
          background: 'linear-gradient(135deg, var(--navy-900) 0%, var(--navy-800) 100%)',
          color: '#fff',
          boxShadow: 'var(--shadow-md)'
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ fontFamily: 'var(--font-mono)', fontSize: '13px', color: 'var(--cyan-300)', fontWeight: 700 }}>
              GRANT APPLICATION: #{cleanAppId(app.applicationId)}
            </div>
            <h2 style={{ color: '#fff', fontSize: '24px', fontWeight: 800, marginTop: '4px', letterSpacing: '-0.3px' }}>
              {app.ideaName || 'Student Startup Idea'}
            </h2>
            <div style={{ fontSize: '13px', color: 'var(--slate-300)', marginTop: '4px' }}>
              Sector: <strong>{app.sector || 'Agritech / Deep-Tech'}</strong> &middot; Batch: <strong>{app.batch || '2026-27'}</strong> &middot; Founder: <strong>{app.applicantName}</strong>
            </div>
          </div>

          <div style={{
            background: 'rgba(255,255,255,0.08)',
            border: '1px solid rgba(255,255,255,0.15)',
            padding: '14px 20px',
            borderRadius: '12px',
            textAlign: 'right'
          }}>
            <div style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cyan-300)', fontWeight: 800 }}>
              Current Incubation Stage
            </div>
            <div style={{ fontSize: '18px', fontWeight: 800, color: '#fff', marginTop: '2px' }}>
              {stageLabel(app.stage)}
            </div>
            <div style={{ fontSize: '12px', color: 'var(--slate-300)', marginTop: '2px' }}>
              {stagePct(app.stage)}% of Incubation Completed
            </div>
          </div>
        </div>

        {/* Progress Bar */}
        <div style={{ marginTop: '22px' }}>
          <div className="progress-track" style={{ background: 'rgba(255,255,255,0.15)', height: '8px' }}>
            <div className="progress-fill" style={{ width: `${stagePct(app.stage)}%` }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--slate-400)', marginTop: '6px' }}>
            <span>Stage 1: Registration</span>
            <span>Stage 7: Voucher 1</span>
            <span>Stage 11: Voucher 2</span>
          </div>
        </div>
      </div>

      {/* ── Grant Lifecycle: Student Current Stage Only ── */}
      <div className="pipeline-wrap" style={{
        background: '#fff',
        border: '1.5px solid var(--slate-200)',
        borderRadius: '14px',
        padding: '22px 24px',
        marginBottom: '22px',
        boxShadow: 'var(--shadow-sm)'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '8px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '11px', textTransform: 'uppercase', color: 'var(--cyan-700)', fontWeight: 800, letterSpacing: '0.5px' }}>
                GRANT LIFECYCLE
              </span>
              <span className="badge badge-info" style={{ fontSize: '10.5px', fontWeight: 800 }}>
                ● CURRENT ACTIVE STAGE
              </span>
            </div>
            <h3 style={{ margin: '4px 0 0', fontSize: '18px', fontWeight: 800, color: 'var(--navy-900)' }}>
              Stage {currentStageDetail.step}: {currentStageDetail.title}
            </h3>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span className="badge badge-info" style={{ fontSize: '11.5px', fontWeight: 700, padding: '4px 10px' }}>
              Step {currentStageIdx + 1} of {STAGES.length} &middot; {stagePct(app.stage)}% Incubation Completed
            </span>
          </div>
        </div>

        {/* Current Stage Highlight Box */}
        <div style={{
          background: 'linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 50%, #EFF6FF 100%)',
          border: '1.5px solid #A7F3D0',
          borderRadius: '12px',
          padding: '20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div style={{ flex: 1, minWidth: '280px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
              <div style={{
                width: '40px',
                height: '40px',
                borderRadius: '50%',
                background: 'var(--navy-900)',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontFamily: 'var(--font-mono)',
                fontWeight: 800,
                fontSize: '16px',
                boxShadow: '0 0 0 4px rgba(20, 155, 192, 0.25)'
              }}>
                {currentStageDetail.step}
              </div>
              <div>
                <div style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-500)', textTransform: 'uppercase' }}>
                  Your Active Status
                </div>
                <div style={{ fontSize: '15px', fontWeight: 800, color: 'var(--navy-900)' }}>
                  {stageLabel(app.stage)}
                </div>
              </div>
            </div>

            <p style={{ fontSize: '13.5px', color: 'var(--slate-700)', margin: '8px 0', lineHeight: 1.5 }}>
              {currentStageDetail.desc}
            </p>

            {/* Current Stage Specific Details & Highlights */}
            {currentStageDetail.key === 'ced_evaluation' && r1 && (
              <div style={{ fontSize: '12.5px', marginTop: '10px', color: 'var(--cyan-800)', background: 'rgba(6, 182, 212, 0.1)', padding: '8px 12px', borderRadius: '6px', fontWeight: 600 }}>
                Score: <strong>{r1.scoreOutOf10 || 0}/10</strong> &middot; Status: <strong>{r1.status ? r1.status.toUpperCase() : 'UNDER REVIEW'}</strong>
                {r1.remarks && <span> &middot; Remarks: "{r1.remarks}"</span>}
              </div>
            )}

            {currentStageDetail.key === 'ced_final' && r2 && (
              <div style={{ fontSize: '12.5px', marginTop: '10px', color: 'var(--violet)', background: 'rgba(139, 92, 246, 0.1)', padding: '8px 12px', borderRadius: '6px', fontWeight: 600 }}>
                Score: <strong>{r2.scoreOutOf10 || 0}/10</strong> &middot; Status: <strong>{r2.status ? r2.status.toUpperCase() : 'UNDER REVIEW'}</strong>
                {r2.remarks && <span> &middot; Remarks: "{r2.remarks}"</span>}
              </div>
            )}

            {currentStageDetail.key === 'approval' && app.grant?.approvedAmount > 0 && (
              <div style={{ fontSize: '12.5px', marginTop: '10px', color: 'var(--success)', background: 'rgba(16, 185, 129, 0.1)', padding: '8px 12px', borderRadius: '6px', fontWeight: 700 }}>
                Sanctioned Amount: <strong>{fmtMoney(app.grant.approvedAmount)}</strong> &middot; Sanction Letter: <strong>{app.grant.sanctionLetterNo || 'Issued'}</strong>
              </div>
            )}

            {['grant_phase1', 'grant_phase2', 'grant_phase3'].includes(currentStageDetail.key) && (
              <div style={{ fontSize: '12.5px', marginTop: '10px', color: 'var(--navy-900)', background: 'rgba(15, 23, 42, 0.05)', padding: '8px 12px', borderRadius: '6px', fontWeight: 600 }}>
                Grant Tranche Disbursement: Track progress and tranche disbursement status in Grant Money.
              </div>
            )}
          </div>

          <div>
            <button
              className="btn btn-primary"
              onClick={() => navigate(currentStageDetail.actionPage)}
              style={{ padding: '10px 18px', fontWeight: 700, fontSize: '13px', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
            >
              <span>{currentStageDetail.actionText}</span>
              <span>→</span>
            </button>
          </div>
        </div>

        {/* Incubation Lifecycle Progress Bar */}
        <div style={{ marginTop: '16px' }}>
          <div className="progress-track" style={{ height: '7px', background: 'var(--slate-200)', borderRadius: '4px' }}>
            <div className="progress-fill" style={{ width: `${stagePct(app.stage)}%`, background: 'var(--cyan-600)', borderRadius: '4px' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: 'var(--slate-500)', marginTop: '6px' }}>
            <span>Stage 1: Registration</span>
            <span>Current: Stage {currentStageDetail.step} ({stageLabel(app.stage)})</span>
            <span>Stage 11: Completion</span>
          </div>
        </div>
      </div>

      {/* ── College & Same-College Applicants Banner ── */}
      <div
        className="card"
        style={{
          padding: '20px 24px',
          marginBottom: '22px',
          background: 'linear-gradient(135deg, #F0FDF4 0%, #ECFDF5 50%, #EFF6FF 100%)',
          border: '1.5px solid #A7F3D0',
          borderRadius: '14px',
          boxShadow: 'var(--shadow-sm)'
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <div style={{
              width: '46px',
              height: '46px',
              borderRadius: '12px',
              background: '#047857',
              color: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 4px 12px rgba(4, 120, 87, 0.25)'
            }}>
              <Icon name="college" size={24} />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{ fontSize: '11px', textTransform: 'uppercase', color: '#047857', fontWeight: 800, letterSpacing: '0.5px' }}>
                  YOUR INSTITUTION
                </span>
                <span className="badge badge-success" style={{ fontSize: '11.5px', fontWeight: 700 }}>
                  {sameCollegeApps.length} Applicants in Same College
                </span>
              </div>
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--navy-900)', marginTop: '2px', marginBottom: '4px' }}>
                {collegeDisplayName}
              </h3>
              <p style={{ fontSize: '13px', color: 'var(--slate-600)', margin: 0 }}>
                Logged-in applicant phone <strong>{app.phone}</strong> belongs to <strong>{collegeDisplayName}</strong> with <strong>{sameCollegeApps.length} applicant{sameCollegeApps.length === 1 ? '' : 's'}</strong> participating in the CED Grant.
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <button 
              className="btn btn-primary btn-sm"
              onClick={() => navigate('myCollege')}
              style={{ background: '#047857', border: 'none', padding: '9px 16px', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '6px' }}
            >
              <Icon name="college" size={15} />
              <span>Open College Portal ({sameCollegeApps.length}) →</span>
            </button>
          </div>
        </div>

        {/* Quick horizontal preview of fellow applicants from the same college */}
        {sameCollegeApps.length > 1 && (
          <div style={{ marginTop: '16px', paddingTop: '14px', borderTop: '1px solid rgba(16, 185, 129, 0.2)' }}>
            <div style={{ fontSize: '12px', color: 'var(--slate-500)', fontWeight: 700, marginBottom: '8px', textTransform: 'uppercase' }}>
              Fellow Applicants from {collegeDisplayName.split(',')[0]} (Showing top {Math.min(sameCollegeApps.length, 4)} of {sameCollegeApps.length}):
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: '10px' }}>
              {sameCollegeApps.slice(0, 4).map(item => {
                const isCurrent = item.applicationId === app.applicationId;
                return (
                  <div
                    key={item.applicationId}
                    onClick={() => navigate('myCollege')}
                    style={{
                      background: isCurrent ? '#fff' : 'rgba(255,255,255,0.7)',
                      border: isCurrent ? '1.5px solid #059669' : '1px solid var(--slate-200)',
                      borderRadius: '8px',
                      padding: '10px 12px',
                      cursor: 'pointer',
                      transition: 'all 0.15s ease'
                    }}
                  >
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontFamily: 'var(--font-mono)', fontSize: '11.5px', fontWeight: 700, color: 'var(--cyan-800)' }}>
                        {cleanAppId(item.applicationId)}
                      </span>
                      {isCurrent ? (
                        <span style={{ background: '#059669', color: '#fff', fontSize: '10px', padding: '1px 5px', borderRadius: '4px', fontWeight: 800 }}>YOU</span>
                      ) : (
                        <span className="badge badge-neutral" style={{ fontSize: '10px' }}>{item.status || 'Pending'}</span>
                      )}
                    </div>
                    <div style={{ fontWeight: 700, fontSize: '13px', color: 'var(--slate-900)', marginTop: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.applicantName}
                    </div>
                    <div style={{ fontSize: '11.5px', color: 'var(--slate-500)', marginTop: '2px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.ideaName || 'Startup Idea'}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Missing Data / Missing Docs Warning Callout (If Any) ── */}
      {(missingFields.length > 0 || missingDocs.length > 0) && (
        <div style={{
          background: '#fff',
          border: '1.5px solid var(--warning)',
          borderRadius: '12px',
          padding: '18px 20px',
          marginBottom: '22px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px'
        }}>
          <div>
            <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--navy-900)', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Icon name="warn" size={17} style={{ color: 'var(--warning)' }} />
              Action Recommended: Incomplete Application Details or Links
            </div>
            <div style={{ fontSize: '12.5px', color: 'var(--slate-600)', marginTop: '4px' }}>
              {missingFields.length > 0 && (
                <span>
                  Missing profile info: <strong>{missingFields.map(m => m.label).join(', ')}</strong>.{' '}
                </span>
              )}
              {missingDocs.length > 0 && (
                <span>
                  Pending Drive links: <strong>{missingDocs.map(d => d.shortName).join(', ')}</strong>.
                </span>
              )}
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            {missingFields.length > 0 && (
              <button className="btn btn-warning btn-sm" onClick={() => navigate('myApplication')}>
                Fill Missing Details →
              </button>
            )}
            {missingDocs.length > 0 && (
              <button className="btn btn-primary btn-sm" onClick={() => navigate('myDocuments')}>
                Attach Drive Links →
              </button>
            )}
          </div>
        </div>
      )}

      {/* ── Key Metrics Grid ── */}
      <div className="stat-grid" style={{ marginBottom: '24px' }}>
        <div className="stat-card">
          <div className="icn" style={{ background: 'var(--cyan-50)', color: 'var(--cyan-700)' }}>
            <Icon name="rupee" />
          </div>
          <div className="val">{fmtMoney(app.fundingRequested)}</div>
          <div className="lbl">Grant Funding Requested</div>
        </div>

        <div className="stat-card">
          <div className="icn" style={{ background: 'var(--success-bg)', color: 'var(--success)' }}>
            <Icon name="grants" />
          </div>
          <div className="val" style={{ color: app.grant?.approvedAmount > 0 ? 'var(--success)' : 'inherit' }}>
            {app.grant && app.grant.approvedAmount > 0 ? fmtMoney(app.grant.approvedAmount) : 'Pending Sanction'}
          </div>
          <div className="lbl">Sanctioned Grant Amount</div>
        </div>

        <div className="stat-card">
          <div className="icn" style={{ background: 'var(--violet-bg)', color: 'var(--violet)' }}>
            <Icon name="evaluations" />
          </div>
          <div className="val">{r1 ? `${r1.scoreOutOf10 || 0}/10` : 'Pending'}</div>
          <div className="lbl">
            Round 1 (Arun Kumar R){r1Attempts.length > 0 ? ` · ${r1Attempts.length} att` : ''}
          </div>
        </div>

        <div className="stat-card">
          <div className="icn" style={{ background: 'var(--warning-bg)', color: 'var(--warning)' }}>
            <Icon name="evaluations" />
          </div>
          <div className="val">{r2 ? `${r2.scoreOutOf10 || 0}/10` : 'Pending'}</div>
          <div className="lbl">
            Round 2 (Sakthivel S){r2Attempts.length > 0 ? ` · ${r2Attempts.length} att` : ''}
          </div>
        </div>
      </div>

      {/* ── 🌟 COMPLETE INCUBATION ROADMAP: All Stages Explained ── */}
      <div className="card" style={{ padding: '24px', marginBottom: '24px', background: '#fff' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
          <h3 style={{ fontSize: '18px', fontWeight: 800, color: 'var(--navy-900)', margin: 0 }}>
            Incubation &amp; Grant Stages Roadmap
          </h3>
          <span style={{ fontSize: '12px', color: 'var(--cyan-700)', fontWeight: 700 }}>
            Current Stage: {stageLabel(app.stage)} (Stage {currentStageIdx + 1} of {STAGE_DETAILS.length})
          </span>
        </div>
        <p style={{ fontSize: '13px', color: 'var(--slate-500)', marginBottom: '20px' }}>
          Track your progress through all {STAGE_DETAILS.length} stages of the CED Anna University Grant programme.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {STAGE_DETAILS.map((stage) => {
            const thisIdx = stageIndex(stage.key);
            const isCompleted = currentStageIdx > thisIdx;
            const isCurrent = app.stage === stage.key;
            const isUpcoming = currentStageIdx < thisIdx;

            return (
              <div
                key={stage.key}
                id={`roadmap-stage-${stage.key}`}
                style={{
                  padding: '16px 20px',
                  borderRadius: '10px',
                  border: isCurrent
                    ? '2px solid var(--cyan-600)'
                    : isCompleted
                    ? '1px solid var(--success)'
                    : '1px solid var(--slate-200)',
                  background: isCurrent
                    ? 'linear-gradient(135deg, #f0fdfa, #f8fafc)'
                    : isCompleted
                    ? '#f0fdf4'
                    : '#fafafa',
                  boxShadow: isCurrent ? '0 4px 14px rgba(6, 182, 212, 0.15)' : 'none',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '14px'
                }}
              >
                <div style={{ display: 'flex', gap: '14px', alignItems: 'flex-start', flex: 1, minWidth: '280px' }}>
                  {/* Step icon / number */}
                  <div style={{
                    width: '36px', height: '36px', borderRadius: '50%',
                    background: isCurrent
                      ? 'var(--cyan-600)'
                      : isCompleted
                      ? 'var(--success)'
                      : 'var(--slate-200)',
                    color: isUpcoming ? 'var(--slate-500)' : '#fff',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: '14px', fontWeight: 800, flexShrink: 0,
                    boxShadow: isCurrent ? '0 0 10px rgba(6, 182, 212, 0.5)' : 'none'
                  }}>
                    {isCompleted ? '✓' : stage.step}
                  </div>

                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '3px' }}>
                      <span style={{
                        fontSize: '15px',
                        fontWeight: 800,
                        color: isCurrent ? 'var(--navy-900)' : isCompleted ? 'var(--slate-800)' : 'var(--slate-500)'
                      }}>
                        Stage {stage.step}: {stage.title}
                      </span>

                      {isCurrent && (
                        <span className="badge badge-info" style={{ fontSize: '10.5px', fontWeight: 800, animation: 'pulse 2s infinite' }}>
                          ● YOU ARE HERE
                        </span>
                      )}

                      {isCompleted && (
                        <span className="badge badge-success" style={{ fontSize: '10.5px' }}>
                          ✓ COMPLETED
                        </span>
                      )}

                      {isUpcoming && (
                        <span className="badge badge-neutral" style={{ fontSize: '10.5px' }}>
                          UPCOMING
                        </span>
                      )}
                    </div>

                    <p style={{
                      fontSize: '12.5px',
                      color: isUpcoming ? 'var(--slate-400)' : 'var(--slate-600)',
                      margin: '0 0 4px 0',
                      lineHeight: 1.5
                    }}>
                      {stage.desc}
                    </p>

                    {/* Stage Specific Highlights */}
                    {stage.key === 'ced_evaluation' && r1 && (
                      <div style={{ fontSize: '12px', marginTop: '6px', color: 'var(--cyan-700)', fontWeight: 600 }}>
                        Score: {r1.scoreOutOf10 || 0}/10 &middot; Status: {r1.status ? r1.status.toUpperCase() : 'SCORED'}
                        {r1.remarks && <span> &middot; Remarks: "{r1.remarks}"</span>}
                      </div>
                    )}

                    {stage.key === 'ced_final' && r2 && (
                      <div style={{ fontSize: '12px', marginTop: '6px', color: 'var(--violet)', fontWeight: 600 }}>
                        Score: {r2.scoreOutOf10 || 0}/10 &middot; Status: {r2.status ? r2.status.toUpperCase() : 'SCORED'}
                        {r2.remarks && <span> &middot; Remarks: "{r2.remarks}"</span>}
                      </div>
                    )}

                    {stage.key === 'approval' && app.grant?.approvedAmount > 0 && (
                      <div style={{ fontSize: '12px', marginTop: '6px', color: 'var(--success)', fontWeight: 700 }}>
                        Sanctioned Amount: {fmtMoney(app.grant.approvedAmount)} &middot; Sanction Letter: {app.grant.sanctionLetterNo || 'Issued'}
                      </div>
                    )}
                  </div>
                </div>

                <div style={{ alignSelf: 'center' }}>
                  {isUpcoming ? (
                    <button
                      className="btn btn-xs btn-secondary"
                      disabled
                      style={{ fontSize: '11px', padding: '6px 12px', opacity: 0.5, cursor: 'not-allowed' }}
                      title="This stage will unlock once your current stage is completed"
                    >
                      🔒 Upcoming
                    </button>
                  ) : (
                    <button
                      className={`btn btn-xs ${isCurrent ? 'btn-primary' : 'btn-secondary'}`}
                      onClick={() => navigate(stage.actionPage)}
                      style={{ fontSize: '12px', padding: '6px 12px' }}
                    >
                      {stage.actionText} →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Timeline Audit History ── */}
      <div className="card" style={{ padding: '22px', background: '#fff' }}>
        <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--navy-900)', marginBottom: '16px' }}>
          Application Status Audit Trail
        </h3>
        <div className="timeline">
          {(app.history || []).map((h, idx) => (
            <div key={idx} className="tl-item done">
              <div className="tl-rail">
                <div className="tl-dot"><Icon name="check" size={12} /></div>
                <div className="tl-connector" />
              </div>
              <div className="tl-content">
                <div className="tl-title">{h.action}</div>
                <div className="tl-meta">{fmtDate(h.date)} {h.time || ''} by {h.user}</div>
                {h.remarks && <div className="tl-remarks">{h.remarks}</div>}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default MyDashboard;
