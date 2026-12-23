import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { SECTORS, todayISO, resolveStudentApplication, findTeamMembership, normalizePhone10 } from '../../services/utils';

const isPlaceholderName = (val) => {
  if (!val) return true;
  const s = String(val).trim();
  return /^Student\s*\(?\d*\)?$/i.test(s) || /^Student Founder$/i.test(s) || /^Student$/i.test(s);
};

const getCleanName = (val) => {
  return isPlaceholderName(val) ? '' : String(val).trim();
};

const MyDetails = () => {
  const { db, updateDb, currentUser, setCurrentUser, ensureStudentApplication, showToast } = useAuth();
  const applications = db.applications || [];

  const app = resolveStudentApplication(applications, currentUser, db.members || []);

  // A co-founder added under a team signs in with their own phone. Their personal details live in
  // their member record — never overwrite the team leader's name/phone on the application.
  const myPhone = normalizePhone10(currentUser?.phone) || normalizePhone10(currentUser?.username);
  const teamMember = (app && myPhone && normalizePhone10(app.phone) !== myPhone)
    ? (findTeamMembership(applications, db.members || [], myPhone)?.member || null)
    : null;
  const personalSource = teamMember
    ? { applicantName: teamMember.fullName, phone: teamMember.phone, email: teamMember.email, gender: teamMember.gender, dob: teamMember.dob, caste: teamMember.caste, district: teamMember.district, address: teamMember.address }
    : app;

  const [activeTab, setActiveTab] = useState('personal');

  // Personal state
  const [personalData, setPersonalData] = useState({
    name: personalSource ? getCleanName(personalSource.applicantName) : '',
    phone: personalSource ? personalSource.phone || '' : '',
    email: personalSource ? personalSource.email || '' : '',
    gender: personalSource ? personalSource.gender || '' : '',
    dob: personalSource ? personalSource.dob || '' : '',
    caste: personalSource ? personalSource.caste || '' : '',
    district: personalSource ? personalSource.district || '' : '',
    address: personalSource ? personalSource.address || '' : ''
  });

  // Academic state
  const [academicData, setAcademicData] = useState({
    college: app ? app.college || '' : '',
    dept: app ? app.department || '' : '',
    year: app ? app.year || '' : '',
    rollno: app ? app.rollNumber || '' : ''
  });

  // Startup Idea state
  const [ideaData, setIdeaData] = useState({
    ideaName: app ? app.ideaName || '' : '',
    problemStatement: app ? app.problemStatement || '' : '',
    proposedSolution: app ? app.proposedSolution || '' : '',
    sector: app ? app.sector || SECTORS[0] : SECTORS[0],
    fundingRequested: app ? app.fundingRequested || 200000 : 200000
  });

  // MSME / Registration state
  const [regData, setRegData] = useState({
    startupRegistered: app ? app.startupRegistered || 'No' : 'No',
    udyamNumber: (app && app.registration && app.registration.udyamNumber) || (app && app.data && app.data.msmeNumber) || '',
    gstNumber: (app && app.registration && app.registration.gstNumber) || '',
    panNumber: (app && app.registration && app.registration.panNumber) || ''
  });

  // Drive Links state

  // Keep form states synchronized with latest database record
  useEffect(() => {
    if (!app) return;
    const src = personalSource || app;
    setPersonalData({
      name: getCleanName(src.applicantName),
      phone: src.phone || '',
      email: src.email || '',
      gender: src.gender || '',
      dob: src.dob || '',
      caste: src.caste || '',
      district: src.district || '',
      address: src.address || ''
    });
    setAcademicData({
      college: app.college || '',
      dept: app.department || '',
      year: app.year || '',
      rollno: app.rollNumber || ''
    });
    setIdeaData({
      ideaName: app.ideaName || '',
      problemStatement: app.problemStatement || '',
      proposedSolution: app.proposedSolution || '',
      sector: app.sector || SECTORS[0],
      fundingRequested: app.fundingRequested || 200000
    });
    setRegData({
      startupRegistered: app.startupRegistered || 'No',
      udyamNumber: (app.registration && app.registration.udyamNumber) || (app.data && app.data.msmeNumber) || '',
      gstNumber: (app.registration && app.registration.gstNumber) || '',
      panNumber: (app.registration && app.registration.panNumber) || ''
    });
  }, [app?.applicationId, app?.lastUpdated, teamMember?.memberId, teamMember?.fullName, teamMember?.email]);

  if (!app) {
    return (
      <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
        <h3>No active application found</h3>
        <p style={{ color: 'var(--slate-500)', marginTop: '8px', marginBottom: '16px' }}>
          Click below to initialize your own student grant application profile.
        </p>
        <button
          className="btn btn-primary"
          onClick={() => {
            const created = ensureStudentApplication?.();
            if (created) {
              showToast(`Application ${created.applicationId} created!`, 'success');
            }
          }}
        >
          Create My Application Profile
        </button>
      </div>
    );
  }

  // Update Application Helper with immediate cloud sync
  const saveApplicationSection = (updatedFields, sectionName) => {
    let savedApp = null;
    const authorName = updatedFields.applicantName || app.applicantName || 'Student Founder';
    const nowIso = new Date().toISOString();
    const updatedApps = db.applications.map(a => {
      if (a.applicationId === app.applicationId) {
        savedApp = {
          ...a,
          ...updatedFields,
          lastUpdated: nowIso,
          history: [
            ...(a.history || []),
            {
              date: todayISO(),
              time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
              user: authorName,
              action: `Updated ${sectionName}`,
              from: '',
              to: 'Saved',
              remarks: 'Modified by student founder.'
            }
          ]
        };
        return savedApp;
      }
      return a;
    });

    // Also sync member if applicantName or phone changed
    let updatedMembers = [...(db.members || [])];
    if (updatedFields.applicantName || updatedFields.phone || updatedFields.email) {
      const cleanPhone = (updatedFields.phone || app.phone || '').replace(/\D/g, '').slice(-10);
      const mIdx = updatedMembers.findIndex(m => 
        (app.memberId && m.memberId === app.memberId) || 
        (cleanPhone && (m.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone)
      );
      if (mIdx >= 0) {
        updatedMembers[mIdx] = {
          ...updatedMembers[mIdx],
          fullName: updatedFields.applicantName || updatedMembers[mIdx].fullName,
          phone: cleanPhone || updatedMembers[mIdx].phone,
          email: updatedFields.email || updatedMembers[mIdx].email
        };
      } else {
        const newMemId = app.memberId || ('MEM-' + String((db.members || []).length + 1).padStart(3, '0'));
        updatedMembers.push({
          memberId: newMemId,
          fullName: updatedFields.applicantName || app.applicantName || 'Student Founder',
          phone: cleanPhone || app.phone || '',
          email: updatedFields.email || app.email || '',
          college: app.college || '',
          joinedDate: todayISO(),
          active: true
        });
        if (savedApp && !savedApp.memberId) {
          savedApp.memberId = newMemId;
        }
      }
    }

    // Also sync user if phone/name/email changed
    let updatedUsers = [...(db.users || [])];
    if (updatedFields.phone || updatedFields.applicantName || updatedFields.email) {
      const cleanPhone = (updatedFields.phone || app.phone || '').replace(/\D/g, '').slice(-10);
      let uIdx = cleanPhone
        ? updatedUsers.findIndex(u => (u.username || '').replace(/\D/g, '').slice(-10) === cleanPhone || (u.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone)
        : -1;
      if (uIdx === -1 && app.applicationId) {
        uIdx = updatedUsers.findIndex(u => u.linkedApplicationId === app.applicationId && (!cleanPhone || !(u.phone || '').replace(/\D/g, '').slice(-10)));
      }
      if (uIdx >= 0) {
        updatedUsers[uIdx] = {
          ...updatedUsers[uIdx],
          name: updatedFields.applicantName || updatedUsers[uIdx].name,
          username: cleanPhone || updatedUsers[uIdx].username,
          phone: cleanPhone || updatedUsers[uIdx].phone,
          email: updatedFields.email || updatedUsers[uIdx].email || '',
          password: updatedUsers[uIdx].password || (cleanPhone ? cleanPhone.slice(-3) + '@ced' : '')
        };
      } else if (cleanPhone) {
        updatedUsers.push({
          username: cleanPhone,
          password: cleanPhone.slice(-3) + '@ced',
          name: updatedFields.applicantName || app.applicantName || 'Student Founder',
          role: 'applicant',
          linkedApplicationId: app.applicationId,
          linkedMemberId: app.memberId || '',
          phone: cleanPhone,
          email: updatedFields.email || app.email || ''
        });
      }
    }

    if (updatedFields.applicantName && currentUser && currentUser.role === 'applicant') {
      const updatedCurr = { ...currentUser, name: updatedFields.applicantName };
      setCurrentUser?.(updatedCurr);
      try {
        localStorage.setItem('ced_user_session', JSON.stringify(updatedCurr));
      } catch (e) {}
    }

    updateDb(
      { ...db, applications: updatedApps, members: updatedMembers, users: updatedUsers },
      { syncApp: savedApp, immediate: true }
    );
    showToast(`${sectionName} saved successfully!`, 'success');
  };

  const handleSavePersonal = (e) => {
    e.preventDefault();
    const trimmedName = personalData.name.trim();
    if (!trimmedName) {
      showToast('Full name cannot be empty. Please enter your name.', 'danger');
      return;
    }
    const clean = personalData.phone.replace(/\D/g, '').slice(-10);
    if (teamMember) {
      // Co-founder: update only their own member record and account (phone stays as their sign-in).
      const updatedMembers = (db.members || []).map(m => m.memberId === teamMember.memberId ? {
        ...m,
        fullName: trimmedName,
        email: personalData.email.trim(),
        gender: personalData.gender,
        dob: personalData.dob,
        caste: personalData.caste,
        district: personalData.district,
        address: personalData.address
      } : m);
      const updatedUsers = (db.users || []).map(u =>
        normalizePhone10(u.username) === myPhone || normalizePhone10(u.phone) === myPhone
          ? { ...u, name: trimmedName, email: personalData.email.trim() || u.email || '' }
          : u
      );
      if (currentUser) {
        const updatedCurr = { ...currentUser, name: trimmedName };
        setCurrentUser?.(updatedCurr);
        try { localStorage.setItem('ced_user_session', JSON.stringify(updatedCurr)); } catch (e) {}
      }
      updateDb({ ...db, members: updatedMembers, users: updatedUsers }, { immediate: true });
      showToast('Your personal details were saved.', 'success');
      return;
    }
    saveApplicationSection({
      applicantName: trimmedName,
      phone: clean || personalData.phone,
      email: personalData.email.trim(),
      gender: personalData.gender,
      dob: personalData.dob,
      caste: personalData.caste,
      district: personalData.district,
      address: personalData.address
    }, 'Personal & Contact Details');
  };

  const handleSaveAcademic = (e) => {
    e.preventDefault();
    saveApplicationSection({
      college: academicData.college.trim(),
      department: academicData.dept.trim(),
      year: academicData.year,
      rollNumber: academicData.rollno.trim()
    }, 'Academic Information');
  };

  const handleSaveIdea = (e) => {
    e.preventDefault();
    saveApplicationSection({
      ideaName: ideaData.ideaName.trim(),
      problemStatement: ideaData.problemStatement.trim(),
      proposedSolution: ideaData.proposedSolution.trim(),
      sector: ideaData.sector,
      fundingRequested: Number(ideaData.fundingRequested) || 0
    }, 'Startup Innovation Details');
  };

  const handleSaveRegistration = (e) => {
    e.preventDefault();
    const curReg = app.registration || {};
    const curData = app.data || {};

    saveApplicationSection({
      startupRegistered: regData.startupRegistered,
      registration: {
        ...curReg,
        udyamNumber: regData.udyamNumber.trim(),
        gstNumber: regData.gstNumber.trim(),
        panNumber: regData.panNumber.trim()
      },
      data: {
        ...curData,
        msmeNumber: regData.udyamNumber.trim(),
        msmeRegistered: Boolean(regData.udyamNumber.trim())
      }
    }, 'Registration & MSME Details');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>My Application Details</h1>
          <div className="desc">
            Grant ID: <strong style={{ fontFamily: 'var(--font-mono)' }}>{app.applicationId}</strong> &middot; Fill in and update any missing student or startup information.
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div style={{
        display: 'flex',
        borderBottom: '1px solid var(--slate-200)',
        marginBottom: '22px',
        overflowX: 'auto',
        background: '#fff',
        padding: '0 8px',
        borderRadius: '8px 8px 0 0'
      }}>
        {[
          { id: 'personal', label: '1. Personal & Contact', isMissing: !app.email },
          { id: 'academic', label: '2. Academic Info', isMissing: !app.rollNumber },
          { id: 'idea', label: '3. Startup Innovation', isMissing: !app.problemStatement },
          { id: 'registration', label: '4. MSME & Registration', isMissing: false }
        ].map(tab => (
          <button
            key={tab.id}
            style={{
              padding: '12px 16px',
              border: 'none',
              background: 'transparent',
              fontSize: '13px',
              fontWeight: activeTab === tab.id ? 700 : 600,
              color: activeTab === tab.id ? 'var(--navy-900)' : 'var(--slate-500)',
              borderBottom: activeTab === tab.id ? '2.5px solid var(--navy-900)' : '2.5px solid transparent',
              cursor: 'pointer',
              whiteSpace: 'nowrap',
              display: 'flex',
              alignItems: 'center',
              gap: '6px'
            }}
            onClick={() => setActiveTab(tab.id)}
          >
            <span>{tab.label}</span>
            {tab.isMissing && (
              <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: 'var(--warning)' }} title="Missing details" />
            )}
          </button>
        ))}
      </div>

      {/* ── TAB 1: PERSONAL & CONTACT ── */}
      {activeTab === 'personal' && (
        <form className="card" style={{ padding: '24px', maxWidth: '720px', background: '#fff' }} onSubmit={handleSavePersonal}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--navy-900)', margin: '0 0 4px 0' }}>
              Personal &amp; Contact Information
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--slate-500)', margin: 0 }}>
              Ensure your active email and phone number are up to date to receive evaluation alerts.
            </p>
          </div>

          <div className="form-grid" style={{ marginBottom: '18px' }}>
            <div className="form-field span-2">
              <label>Full Name <span className="req">*</span></label>
              <input
                id="studentFullName"
                type="text"
                required
                value={personalData.name}
                onChange={e => setPersonalData({ ...personalData, name: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Mobile Number (10 digits) <span className="req">*</span></label>
              <input
                type="tel"
                required
                value={personalData.phone}
                onChange={e => setPersonalData({ ...personalData, phone: e.target.value })}
              />
              <div className="hint">Used for your portal sign-in and WhatsApp updates</div>
            </div>

            <div className="form-field">
              <label>Email Address <span className="req">*</span></label>
              <input
                type="email"
                required
                placeholder="e.g. founder@annauniv.edu"
                value={personalData.email}
                onChange={e => setPersonalData({ ...personalData, email: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Gender</label>
              <select value={personalData.gender} onChange={e => setPersonalData({ ...personalData, gender: e.target.value })}>
                <option value="">Select Gender</option>
                <option value="Male">Male</option>
                <option value="Female">Female</option>
                <option value="Other">Other</option>
              </select>
            </div>

            <div className="form-field">
              <label>Date of Birth</label>
              <input
                type="date"
                value={personalData.dob}
                onChange={e => setPersonalData({ ...personalData, dob: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Category / Caste</label>
              <input
                type="text"
                placeholder="e.g. OC, BC, MBC, SC, ST"
                value={personalData.caste}
                onChange={e => setPersonalData({ ...personalData, caste: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>District / Native City</label>
              <input
                type="text"
                placeholder="e.g. Chennai, Coimbatore, Madurai"
                value={personalData.district}
                onChange={e => setPersonalData({ ...personalData, district: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Icon name="save" size={14} /> Save Personal Information
            </button>
          </div>
        </form>
      )}

      {/* ── TAB 2: ACADEMIC INFO ── */}
      {activeTab === 'academic' && (
        <form className="card" style={{ padding: '24px', maxWidth: '720px', background: '#fff' }} onSubmit={handleSaveAcademic}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--navy-900)', margin: '0 0 4px 0' }}>
              Academic &amp; Institutional Details
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--slate-500)', margin: 0 }}>
              Information regarding your college, faculty department, and academic cohort.
            </p>
          </div>

          <div className="form-grid" style={{ marginBottom: '18px' }}>
            <div className="form-field span-2">
              <label>College / University / Institution Name <span className="req">*</span></label>
              <input
                type="text"
                required
                placeholder="e.g. College of Engineering Guindy, Anna University"
                value={academicData.college}
                onChange={e => setAcademicData({ ...academicData, college: e.target.value })}
              />
            </div>

            <div className="form-field span-2">
              <label>Department / Branch of Study</label>
              <input
                type="text"
                placeholder="e.g. Mechanical Engineering, Computer Science"
                value={academicData.dept}
                onChange={e => setAcademicData({ ...academicData, dept: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Year / Semester</label>
              <select value={academicData.year} onChange={e => setAcademicData({ ...academicData, year: e.target.value })}>
                <option value="">Select Year</option>
                <option value="1">1st Year</option>
                <option value="2">2nd Year</option>
                <option value="3">3rd Year</option>
                <option value="4">4th Year / Final</option>
                <option value="Postgraduate">Postgraduate / PhD</option>
              </select>
            </div>

            <div className="form-field">
              <label>Roll Number / Registration Number</label>
              <input
                type="text"
                placeholder="e.g. 2023103042"
                value={academicData.rollno}
                onChange={e => setAcademicData({ ...academicData, rollno: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Icon name="save" size={14} /> Save Academic Information
            </button>
          </div>
        </form>
      )}

      {/* ── TAB 3: STARTUP INNOVATION ── */}
      {activeTab === 'idea' && (
        <form className="card" style={{ padding: '24px', maxWidth: '720px', background: '#fff' }} onSubmit={handleSaveIdea}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--navy-900)', margin: '0 0 4px 0' }}>
              Startup Innovation, Problem &amp; Solution
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--slate-500)', margin: 0 }}>
              Evaluators review these details during Round 1 and Round 2 pitch evaluations.
            </p>
          </div>

          <div className="form-grid" style={{ marginBottom: '18px' }}>
            <div className="form-field span-2">
              <label>Startup / Idea Name <span className="req">*</span></label>
              <input
                type="text"
                required
                value={ideaData.ideaName}
                onChange={e => setIdeaData({ ...ideaData, ideaName: e.target.value })}
              />
            </div>

            <div className="form-field">
              <label>Sector / Domain</label>
              <select value={ideaData.sector} onChange={e => setIdeaData({ ...ideaData, sector: e.target.value })}>
                {SECTORS.map(s => (
                  <option key={s} value={s}>{s}</option>
                ))}
              </select>
            </div>

            <div className="form-field span-2">
              <label>Problem Statement (What real problem does your startup solve?) <span className="req">*</span></label>
              <textarea
                rows="3"
                required
                placeholder="Explain the real-world problem, customer pain point, and market need..."
                value={ideaData.problemStatement}
                onChange={e => setIdeaData({ ...ideaData, problemStatement: e.target.value })}
              />
            </div>

            <div className="form-field span-2">
              <label>Proposed Solution &amp; Technical Novelty <span className="req">*</span></label>
              <textarea
                rows="3"
                required
                placeholder="Describe your technical innovation, prototype, and how it improves over existing solutions..."
                value={ideaData.proposedSolution}
                onChange={e => setIdeaData({ ...ideaData, proposedSolution: e.target.value })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Icon name="save" size={14} /> Save Startup Details
            </button>
          </div>
        </form>
      )}

      {/* ── TAB 4: MSME & REGISTRATION ── */}
      {activeTab === 'registration' && (
        <form className="card" style={{ padding: '24px', maxWidth: '720px', background: '#fff' }} onSubmit={handleSaveRegistration}>
          <div style={{ marginBottom: '16px' }}>
            <h3 style={{ fontSize: '16px', fontWeight: 800, color: 'var(--navy-900)', margin: '0 0 4px 0' }}>
              MSME Udyam &amp; Legal Entity Registration
            </h3>
            <p style={{ fontSize: '12.5px', color: 'var(--slate-500)', margin: 0 }}>
              Government MSME Udyam registration is required before phase releases.
            </p>
          </div>

          <div className="form-grid" style={{ marginBottom: '18px' }}>
            <div className="form-field span-2">
              <label>Is your startup entity registered?</label>
              <select value={regData.startupRegistered} onChange={e => setRegData({ ...regData, startupRegistered: e.target.value })}>
                <option value="No">No / Under Incorporation</option>
                <option value="MSME Udyam">Registered under MSME Udyam</option>
                <option value="Private Limited">Private Limited Company</option>
                <option value="LLP">Limited Liability Partnership (LLP)</option>
                <option value="Partnership">Registered Partnership</option>
                <option value="Proprietorship">Sole Proprietorship</option>
              </select>
            </div>

            <div className="form-field span-2">
              <label>MSME Udyam Registration Number</label>
              <input
                type="text"
                placeholder="e.g. UDYAM-TN-01-0094435"
                value={regData.udyamNumber}
                onChange={e => setRegData({ ...regData, udyamNumber: e.target.value })}
              />
              <div className="hint">Free registration on udyamregistration.gov.in</div>
            </div>

            <div className="form-field">
              <label>GST Number (Optional)</label>
              <input
                type="text"
                placeholder="33AAAAA0000A1Z5"
                value={regData.gstNumber}
                onChange={e => setRegData({ ...regData, gstNumber: e.target.value.toUpperCase() })}
              />
            </div>

            <div className="form-field">
              <label>Company / Founder PAN (Optional)</label>
              <input
                type="text"
                placeholder="ABCDE1234F"
                value={regData.panNumber}
                onChange={e => setRegData({ ...regData, panNumber: e.target.value.toUpperCase() })}
              />
            </div>
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <button type="submit" className="btn btn-primary">
              <Icon name="save" size={14} /> Save Registration Details
            </button>
          </div>
        </form>
      )}

    </div>
  );
};

export default MyDetails;
