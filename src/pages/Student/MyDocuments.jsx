import React from 'react';
import { useAuth } from '../../context/AuthContext';
import PptPanel from '../../components/common/PptPanel';
import { resolveStudentApplication } from '../../services/utils';

// Students only upload their pitch deck; it is stored in the CED Google Drive folder.
const MyDocuments = () => {
  const { db, currentUser } = useAuth();
  const app = resolveStudentApplication(db.applications, currentUser, db.members);

  if (!app) {
    return (
      <div className="card" style={{ padding: '40px', textAlign: 'center' }}>
        <h3>No active application found</h3>
      </div>
    );
  }

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Pitch Deck</h1>
          <div className="desc">
            Grant ID: <strong style={{ fontFamily: 'var(--font-mono)' }}>{app.applicationId}</strong> &middot; Upload your startup presentation. Reviewers open it from here.
          </div>
        </div>
      </div>
      <div className="card" style={{ padding: '20px', maxWidth: '760px' }}>
        <PptPanel app={app} canUpload />
      </div>
    </div>
  );
};

export default MyDocuments;
