import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../common/Icon';
import { todayISO, stageLabel } from '../../services/utils';

const SanctionGrantModal = () => {
  const { db, updateDb, modalParams, closeModal, showToast } = useAuth();
  const app = modalParams ? modalParams.app : null;

  const [approvalDate, setApprovalDate] = useState(app && app.grant && app.grant.approvalDate ? app.grant.approvalDate : todayISO());

  if (!app) return null;

  const handleConfirm = () => {
    if (!approvalDate) {
      showToast('Please pick the date funding was approved.', 'warning');
      return;
    }

    const updatedApps = db.applications.map(a => {
      if (a.applicationId === app.applicationId) {
        const curGrant = a.grant || {};
        const grant = {
          ...curGrant,
          approved: true,
          approvalDate: approvalDate,
        };

        const now = todayISO();
        const history = [
          ...(a.history || []),
          {
            date: now,
            time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
            user: 'Admin',
            action: 'Funding Approved',
            from: stageLabel(a.stage),
            to: 'Funding Approved',
            remarks: `Approved on ${approvalDate}`
          }
        ];

        return {
          ...a,
          grant,
          history,
          stage: a.stage === 'registration' ? 'approval' : a.stage,
          lastUpdated: todayISO()
        };
      }
      return a;
    });

    const savedApp = updatedApps.find(a => a.applicationId === app.applicationId);
    updateDb({ ...db, applications: updatedApps }, { syncApp: savedApp, immediate: true });
    showToast(`Funding approval recorded for ${app.applicantName}`, 'success');
    closeModal();
  };

  return (
    <div>
      <div className="modal-head">
        <h3>Mark as Funded</h3>
        <button className="x" onClick={closeModal}><Icon name="x" /></button>
      </div>

      <div className="modal-body">
        <div className="callout callout-info" style={{ marginBottom: '16px' }}>
          <Icon name="info" />
          <span>Marking funding as approved for <b>{app.applicantName} ({app.applicationId})</b>. Releases are then tracked in 3 phases.</span>
        </div>

        <div className="form-grid">
          <div className="form-field">
            <label>Approval Date</label>
            <input
              type="date"
              value={approvalDate}
              onChange={(e) => setApprovalDate(e.target.value)}
            />
          </div>

        </div>

      </div>

      <div className="modal-foot">
        <button className="btn btn-secondary" onClick={closeModal}>Cancel</button>
        <button className="btn btn-primary" onClick={handleConfirm}>
          <Icon name="check" /> Mark as Funded
        </button>
      </div>
    </div>
  );
};

export default SanctionGrantModal;
