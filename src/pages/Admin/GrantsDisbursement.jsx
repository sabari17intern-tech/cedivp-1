import React from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { todayISO, cleanAppId } from '../../services/utils';
import { isFunded } from '../../services/reportUtils';

const GrantsDisbursement = () => {
  const { db, updateDb, openModal, openDrawer, showToast } = useAuth();
  const applications = db.applications || [];

  const sanctionedApps = applications.filter(isFunded);

  const handleTogglePhase = (appId, phaseNum) => {
    const phKey = `phase${phaseNum}`;
    const updatedApps = db.applications.map(a => {
      if (a.applicationId === appId) {
        const curGrant = a.grant || {};
        const curPhase = curGrant[phKey] || {};
        const currentStatus = curPhase.status || 'pending';
        const newStatus = currentStatus === 'released' ? 'pending' : 'released';
        
        const grant = {
          ...curGrant,
          [phKey]: {
            ...curPhase,
            status: newStatus,
            releaseDate: newStatus === 'released' ? todayISO() : ''
          }
        };

        const history = [
          ...(a.history || []),
          {
            date: todayISO(),
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            user: 'Admin',
            action: `Phase ${phaseNum} ${newStatus === 'released' ? 'Released' : 'Set Pending'}`,
            from: currentStatus,
            to: newStatus,
            remarks: ''
          }
        ];

        return { ...a, grant, history };
      }
      return a;
    });

    updateDb({ ...db, applications: updatedApps });
    showToast(`Updated Phase ${phaseNum} status`, 'success');
  };

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Funded Startups &amp; Phase Releases</h1>
          <div className="desc">{sanctionedApps.length} funded student(s)</div>
        </div>
      </div>

      <div className="table-card">
        <div className="table-toolbar">
          <h3>Funded Startups ({sanctionedApps.length})</h3>
        </div>
        <div className="tbl-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Grant ID</th>
                <th>Applicant Name</th>
                <th>Approved On</th>
                <th>Phase 1</th>
                <th>Phase 2</th>
                <th>Phase 3</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {sanctionedApps.length > 0 ? (
                sanctionedApps.map(app => {
                  const p1 = app.grant?.phase1 || { status: 'pending', amount: 0 };
                  const p2 = app.grant?.phase2 || { status: 'pending', amount: 0 };
                  const p3 = app.grant?.phase3 || { status: 'pending', amount: 0 };
                  return (
                    <tr key={app.applicationId}>
                      <td className="cell-id">{cleanAppId(app.applicationId)}</td>
                      <td className="cell-strong">{app.applicantName}</td>
                      <td>{app.grant?.approvalDate || '—'}</td>
                      <td>
                        <button
                          className={`btn btn-sm ${p1.status === 'released' ? 'btn-accent' : 'btn-secondary'}`}
                          onClick={() => handleTogglePhase(app.applicationId, 1)}
                        >
                          {(p1.status || 'pending').toUpperCase()}
                        </button>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${p2.status === 'released' ? 'btn-accent' : 'btn-secondary'}`}
                          onClick={() => handleTogglePhase(app.applicationId, 2)}
                        >
                          {(p2.status || 'pending').toUpperCase()}
                        </button>
                      </td>
                      <td>
                        <button
                          className={`btn btn-sm ${p3.status === 'released' ? 'btn-accent' : 'btn-secondary'}`}
                          onClick={() => handleTogglePhase(app.applicationId, 3)}
                        >
                          {(p3.status || 'pending').toUpperCase()}
                        </button>
                      </td>
                      <td>
                        <button className="btn btn-ghost btn-sm" onClick={() => openModal('sanctionGrant', { app })}>
                          <Icon name="edit" /> Edit
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" className="table-empty">
                    No funded startups yet. Open a startup and record its funding approval.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default GrantsDisbursement;
