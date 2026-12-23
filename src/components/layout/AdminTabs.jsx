import React from 'react';
import { useAuth } from '../../context/AuthContext';

// The 6 admin menu items. Each one groups the pages that used to be separate menu entries.
export const ADMIN_GROUPS = [
  { key: 'applications', label: 'Applications', icon: 'applications', tabs: [
    { page: 'applications', label: 'All Applications' },
    { page: 'startups', label: 'Startups' },
    { page: 'workflow', label: 'Pipeline' }
  ] },
  { key: 'evaluations', label: 'Evaluations', icon: 'evaluations', tabs: [
    { page: 'evaluations', label: 'Evaluations' },
    { page: 'reviewers', label: 'Reviewer Activity' }
  ] },
  { key: 'grants', label: 'Grants', icon: 'grants', tabs: [
    { page: 'grants', label: 'Disbursement' },
    { page: 'edi', label: 'Grant Review' }
  ] },
  { key: 'documents', label: 'Pitch Decks', icon: 'documents', tabs: [{ page: 'documents', label: 'Pitch Decks' }] },
  { key: 'reports', label: 'Reports', icon: 'reports', tabs: [
    { page: 'reports', label: 'Download Reports' },
    { page: 'analytics', label: 'Analytics' }
  ] },
  { key: 'settings', label: 'Settings', icon: 'settings', tabs: [{ page: 'settings', label: 'Settings' }] }
];

export const groupForPage = (page) =>
  ADMIN_GROUPS.find(g => g.tabs.some(t => t.page === page)) || ADMIN_GROUPS[0];

const AdminTabs = () => {
  const { currentPage, navigate } = useAuth();
  const group = groupForPage(currentPage);
  if (group.tabs.length < 2) return null;
  return (
    <div role="tablist" style={{ display: 'flex', gap: '6px', borderBottom: '1px solid var(--slate-200)', marginBottom: '18px', flexWrap: 'wrap' }}>
      {group.tabs.map(t => {
        const active = t.page === currentPage;
        return (
          <button key={t.page} role="tab" aria-selected={active} onClick={() => navigate(t.page)}
            style={{
              padding: '9px 16px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '13.5px',
              fontWeight: active ? 800 : 600, color: active ? 'var(--cyan-700)' : 'var(--slate-600)',
              borderBottom: active ? '3px solid var(--cyan-700)' : '3px solid transparent', marginBottom: '-1px'
            }}>
            {t.label}
          </button>
        );
      })}
    </div>
  );
};

export default AdminTabs;
