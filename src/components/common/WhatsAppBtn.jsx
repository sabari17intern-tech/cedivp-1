import React from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from './Icon';
import { waLink, resolveStudentApplication, studentDisplayName } from '../../services/utils';
import { displayIdea } from '../../services/reportUtils';

const WhatsAppBtn = () => {
  const { db, currentUser } = useAuth();
  // Support chat is for students; admins would only be messaging their own office.
  if (currentUser && currentUser.role === 'admin') return null;

  let message = "Hi, I need help with my CED Grant Application.";
  if (currentUser && currentUser.role === 'applicant') {
    const app = resolveStudentApplication(db.applications, currentUser, db.members);
    if (app) {
      message = `Hi, I need help with my Grant Application.\nName: ${studentDisplayName(app, currentUser)}\nGrant ID: ${app.applicationId}${displayIdea(app) ? `\nIdea: ${displayIdea(app)}` : ''}`;
    }
  }

  const link = waLink('9443533619', message);

  return (
    <a
      href={link}
      target="_blank"
      rel="noopener noreferrer"
      className="whatsapp-float-btn"
      id="cedWhatsAppSupportBtn"
      title="Chat with CED Support on WhatsApp"
      style={{
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        background: '#25D366',
        color: '#ffffff',
        padding: '11px 18px',
        borderRadius: '50px',
        textDecoration: 'none',
        display: 'inline-flex',
        alignItems: 'center',
        gap: '8px',
        fontWeight: 600,
        boxShadow: '0 4px 16px rgba(37, 211, 102, 0.45), 0 2px 8px rgba(0,0,0,0.18)',
        zIndex: 90, /* above the page and sidebar, below the detail drawer (95) and pop-ups (100+) */
        fontSize: '13.5px',
        letterSpacing: '0.2px',
        transition: 'all 0.2s ease',
        cursor: 'pointer'
      }}
    >
      <Icon name="whatsapp" size={20} />
      <span className="whatsapp-btn-text">WhatsApp Support</span>
    </a>
  );
};

export default WhatsAppBtn;
