import React from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../common/Icon';
import { resolveStudentApplication, getTeamMembers, normalizePhone10 } from '../../services/utils';
import { ADMIN_GROUPS, groupForPage } from './AdminTabs';


const APPLICANT_NAV = [
  { key: 'myDashboard', label: 'Home', icon: 'dashboard' },
  { key: 'myApplication', label: 'My Details', icon: 'applications' },
  { key: 'myDocuments', label: 'Pitch Deck', icon: 'documents' },
  { key: 'myGrant', label: 'Funding Status', icon: 'grants' },
  { key: 'myNotifications', label: 'Notifications', icon: 'bell' },
  { key: 'myProfile', label: 'My Account', icon: 'settings' },
];

const Sidebar = ({ isOpen, onClose }) => {
  const { db, currentUser, currentPage, navigate, logout } = useAuth();
  if (!currentUser) return null;

  const isAdmin = currentUser.role === 'admin';

  const activeGroup = isAdmin ? groupForPage(currentPage).key : null;

  const userApp = !isAdmin ? resolveStudentApplication(db?.applications, currentUser, db?.members) : null;
  const myPhone = normalizePhone10(currentUser.phone) || normalizePhone10(currentUser.username);
  const isTeamMemberLogin = Boolean(userApp && myPhone && normalizePhone10(userApp.phone) !== myPhone);
  const hasTeam = Boolean(userApp && getTeamMembers(userApp, db?.members || []).length > 0);
  const studentNav = hasTeam
    ? [...APPLICANT_NAV.slice(0, 2), { key: 'myTeam', label: 'My Team', icon: 'members' }, ...APPLICANT_NAV.slice(2)]
    : APPLICANT_NAV;
  const navItems = isAdmin ? ADMIN_GROUPS.map(g => ({ key: g.tabs[0].page, label: g.label, icon: g.icon, group: g.key })) : studentNav;

  const effectiveName = (!isAdmin && userApp?.applicantName && !isTeamMemberLogin) ? userApp.applicantName : (currentUser.name || 'User');
  const initials = effectiveName
    ? effectiveName.split(' ').filter(Boolean).map(w => w[0]).slice(0, 2).join('').toUpperCase()
    : 'U';

  return (
    <>
      <div 
        className={`sidebar-backdrop ${isOpen ? 'show' : ''}`}
        style={{
          display: isOpen ? 'block' : 'none',
          position: 'fixed',
          inset: 0,
          background: 'rgba(15, 23, 42, 0.5)',
          zIndex: 55
        }}
        onClick={onClose}
      />
      <aside id="sidebar" className={isOpen ? 'open' : ''}>
        <div className="sidebar-brand">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '8px' }}>
            <img src="/CEDlogo.png" alt="CED Logo" className="brand-logo" style={{ marginBottom: 0 }} />
            <button
              className="sidebar-close-btn"
              onClick={onClose}
              aria-label="Close menu"
            >
              <Icon name="x" size={18} />
            </button>
          </div>
          <div className="org">CED GRANT</div>
          <div className="sub">CED &middot; ANNA UNIVERSITY</div>
        </div>

        <nav className="sidebar-nav">
          <div className="sidebar-section-label">
            {isAdmin ? 'Grant Management' : 'My Portal'}
          </div>
          {navItems.map(item => (
            <button
              key={item.key}
              className={`nav-item ${(isAdmin ? activeGroup === item.group : currentPage === item.key) ? 'active' : ''}`}
              onClick={() => {
                navigate(item.key);
                onClose();
              }}
            >
              <Icon name={item.icon} />
              <span>{item.label}</span>
            </button>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div 
            className="sidebar-user" 
            onClick={() => {
              navigate(isAdmin ? 'settings' : 'myProfile');
              onClose();
            }}
          >
            <div className="avatar">{initials}</div>
            <div>
              <div className="name">{effectiveName}</div>
              <div className="role">{isAdmin ? (currentUser.title || 'Administrator') : (isTeamMemberLogin ? 'Team Member' : 'Grant Applicant')}</div>
            </div>
          </div>
          <button className="logout-btn" onClick={logout}>
            <Icon name="logout" />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
