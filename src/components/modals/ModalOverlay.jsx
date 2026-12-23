import React from 'react';
import { useAuth } from '../../context/AuthContext';
import ExcelImportModal from './ExcelImportModal';
import SanctionGrantModal from './SanctionGrantModal';
import ScoreSheetModal from './ScoreSheetModal';
import AddApplicationModal from './AddApplicationModal';
import SendNotificationModal from './SendNotificationModal';
import MergeApplicationsModal from './MergeApplicationsModal';

const ModalOverlay = () => {
  const { activeModal, closeModal } = useAuth();
  if (!activeModal) return null;

  return (
    <div className="overlay show" onClick={closeModal}>
      <div
        className={`modal-box ${activeModal === 'excelImport' || activeModal === 'scoreSheet' || activeModal === 'addApp' || activeModal === 'sendNotification' || activeModal === 'mergeApps' ? 'wide' : ''}`}
        onClick={(e) => e.stopPropagation()}
      >
        {activeModal === 'excelImport' && <ExcelImportModal />}
        {activeModal === 'sanctionGrant' && <SanctionGrantModal />}
        {activeModal === 'scoreSheet' && <ScoreSheetModal />}
        {activeModal === 'addApp' && <AddApplicationModal />}
        {activeModal === 'sendNotification' && <SendNotificationModal />}
        {activeModal === 'mergeApps' && <MergeApplicationsModal />}
      </div>
    </div>
  );
};

export default ModalOverlay;
