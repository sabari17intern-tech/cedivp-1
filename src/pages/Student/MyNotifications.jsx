import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { fmtRelative, fmtDate, resolveStudentApplication, notificationVisibleToStudent } from '../../services/utils';

const TYPES = {
  urgent: { label: 'Urgent', color: 'var(--danger)', bg: 'rgba(239, 68, 68, 0.1)' },
  warning: { label: 'Action needed', color: 'var(--warning)', bg: 'rgba(245, 158, 11, 0.12)' },
  success: { label: 'Update', color: 'var(--success)', bg: 'rgba(16, 185, 129, 0.1)' },
  info: { label: 'Announcement', color: 'var(--cyan-700)', bg: 'var(--cyan-50)' }
};
const typeOf = (n) => TYPES[n.type] || TYPES.info;
const hasAction = (n) => Boolean((n.link && n.link.page) || (typeof n.link === 'string' && /^https:\/\//i.test(n.link)));
const needsAction = (n) => n.type === 'urgent' || n.type === 'warning' || hasAction(n);

const MyNotifications = () => {
  const { db, currentUser, navigate, markNotificationRead } = useAuth();
  const [tab, setTab] = useState('all'); // all | unread | action
  const [openId, setOpenId] = useState(null);

  const userApp = resolveStudentApplication(db.applications, currentUser, db.members);
  const notifications = (db.notifications || [])
    .filter(n => notificationVisibleToStudent(n, userApp, currentUser))
    .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));

  const isRead = (n) => Array.isArray(n.readBy) && n.readBy.includes(currentUser?.username);
  const counts = {
    all: notifications.length,
    unread: notifications.filter(n => !isRead(n)).length,
    action: notifications.filter(needsAction).length
  };
  const shown = notifications.filter(n => tab === 'all' ? true : tab === 'unread' ? !isRead(n) : needsAction(n));

  const toggle = (n, key) => {
    setOpenId(openId === key ? null : key);
    if (!isRead(n)) markNotificationRead(n.notifId);
  };

  const tabStyle = (active) => ({
    padding: '8px 14px', border: 'none', background: 'none', cursor: 'pointer', fontSize: '13.5px',
    fontWeight: active ? 800 : 600, color: active ? 'var(--cyan-700)' : 'var(--slate-600)',
    borderBottom: active ? '3px solid var(--cyan-700)' : '3px solid transparent', marginBottom: '-1px'
  });
  const countPill = (n, active) => (
    <span style={{ marginLeft: '6px', fontSize: '11px', padding: '1px 7px', borderRadius: '999px',
      background: active ? 'var(--cyan-700)' : 'var(--slate-200)', color: active ? '#fff' : 'var(--slate-700)' }}>{n}</span>
  );

  return (
    <div>
      <div className="page-head">
        <div>
          <h1>Notifications</h1>
          <div className="desc">Messages from the CED Programme Office</div>
        </div>
        {counts.unread > 0 && (
          <div className="page-actions">
            <button className="btn btn-secondary btn-sm" onClick={() => notifications.filter(n => !isRead(n)).forEach(n => markNotificationRead(n.notifId))}>
              <Icon name="check" size={13} /> Mark all as read
            </button>
          </div>
        )}
      </div>

      <div className="card" style={{ background: '#fff', overflow: 'hidden' }}>
        <div role="tablist" style={{ display: 'flex', gap: '4px', borderBottom: '1px solid var(--slate-200)', padding: '0 12px', flexWrap: 'wrap' }}>
          {[['all', 'All'], ['unread', 'Unread'], ['action', 'Action needed']].map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} style={tabStyle(tab === k)} onClick={() => setTab(k)}>
              {label}{countPill(counts[k], tab === k)}
            </button>
          ))}
        </div>

        {shown.length === 0 ? (
          <div style={{ padding: '48px 20px', textAlign: 'center' }}>
            <div style={{ width: 44, height: 44, borderRadius: 22, margin: '0 auto 10px', background: 'var(--slate-100)', color: 'var(--slate-500)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="bell" size={20} />
            </div>
            <div style={{ fontWeight: 700, color: 'var(--navy-900)' }}>
              {tab === 'unread' ? 'No unread messages' : tab === 'action' ? 'Nothing needs your action' : 'No notifications yet'}
            </div>
            <div style={{ fontSize: '13px', color: 'var(--slate-500)', marginTop: '4px' }}>You're all caught up.</div>
          </div>
        ) : (
          <ul style={{ listStyle: 'none', margin: 0, padding: 0 }}>
            {shown.map((n, idx) => {
              const key = `${n.notifId || 'n'}-${idx}`;
              const t = typeOf(n);
              const read = isRead(n);
              const open = openId === key;
              return (
                <li key={key} style={{ borderTop: idx ? '1px solid var(--slate-100)' : 'none', background: open ? 'var(--slate-50)' : read ? '#fff' : '#f7fdff' }}>
                  <button type="button" onClick={() => toggle(n, key)} aria-expanded={open}
                    style={{ width: '100%', display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 18px', border: 'none', background: 'none', cursor: 'pointer', textAlign: 'left' }}>
                    <span aria-hidden style={{ width: 8, height: 8, borderRadius: 8, flex: '0 0 8px', background: read ? 'transparent' : 'var(--cyan-600, #0891b2)' }} />
                    <span style={{ fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '999px', color: t.color, background: t.bg, whiteSpace: 'nowrap' }}>{t.label}</span>
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontSize: '14px', fontWeight: read ? 600 : 800, color: 'var(--navy-900)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: open ? 'normal' : 'nowrap' }}>
                        {n.title || String(n.text || '').slice(0, 80)}
                      </span>
                      {!open && n.title && (
                        <span style={{ display: 'block', fontSize: '12.5px', color: 'var(--slate-500)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{n.text}</span>
                      )}
                    </span>
                    <span style={{ fontSize: '12px', color: 'var(--slate-400)', whiteSpace: 'nowrap' }} title={fmtDate(n.createdAt)}>{fmtRelative(n.createdAt)}</span>
                    <span style={{ color: 'var(--slate-400)', transform: open ? 'rotate(90deg)' : 'none', transition: 'transform .15s' }}><Icon name="arrowRight" size={14} /></span>
                  </button>

                  {open && (
                    <div style={{ padding: '0 18px 16px 38px' }}>
                      <div style={{ fontSize: '13.5px', color: 'var(--slate-800)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{n.text}</div>
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '10px', flexWrap: 'wrap', marginTop: '12px' }}>
                        <span style={{ fontSize: '11.5px', color: 'var(--slate-500)' }}>
                          From <b>{n.sender || 'CED Programme Office, Anna University'}</b> · {fmtDate(n.createdAt)}
                        </span>
                        <span style={{ display: 'flex', gap: '8px' }}>
                          {n.link && n.link.page && (
                            <button className="btn btn-primary btn-xs" onClick={() => navigate(n.link.page)}>
                              Open <Icon name="arrowRight" size={12} />
                            </button>
                          )}
                          {typeof n.link === 'string' && /^https:\/\//i.test(n.link) && (
                            <a className="btn btn-primary btn-xs" href={n.link} target="_blank" rel="noopener noreferrer">
                              Join meeting <Icon name="externalLink" size={12} />
                            </a>
                          )}
                        </span>
                      </div>
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
};

export default MyNotifications;
