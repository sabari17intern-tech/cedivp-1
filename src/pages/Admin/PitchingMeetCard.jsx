import React, { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import Icon from '../../components/common/Icon';
import { MEET_ROUNDS, MEET_AUDIENCES, meetAudienceMatch, meetIsPast, fmtDate } from '../../services/utils';

const DEFAULT_R1_LINK = 'https://meet.google.com/vhm-gqno-jtd';
const DEFAULT_AUDIENCE = { r1: 'r1_waiting', r2: 'r2_waiting' };

const isMeetUrl = (u) => /^https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}(\?.*)?$/i.test(String(u || '').trim());
const isHttpsUrl = (u) => /^https:\/\/\S+$/i.test(String(u || '').trim());

const RoundForm = ({ roundKey }) => {
  const { db, updateDb, showToast } = useAuth();
  const saved = db.meta?.meetLinks?.[roundKey] || null;
  const [form, setForm] = useState(() => ({
    url: saved?.url || (roundKey === 'r1' ? DEFAULT_R1_LINK : ''),
    date: saved?.date || '',
    time: saved?.time || '',
    audience: saved?.audience || DEFAULT_AUDIENCE[roundKey],
    note: saved?.note || '',
    active: saved ? saved.active !== false : true
  }));
  const [notify, setNotify] = useState(!saved);
  const round = MEET_ROUNDS[roundKey];
  const reach = (db.applications || []).filter(a => meetAudienceMatch(form.audience, a)).length;
  const set = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const handleSave = () => {
    const url = form.url.trim();
    if (!isHttpsUrl(url)) {
      showToast('Paste the full meeting link starting with https://', 'warning');
      return;
    }
    const link = { ...form, url, updatedAt: new Date().toISOString() };
    const meta = { ...(db.meta || {}), meetLinks: { ...(db.meta?.meetLinks || {}), [roundKey]: link } };
    let notifications = db.notifications || [];
    if (notify && link.active) {
      const when = [link.date ? fmtDate(link.date) : '', link.time].filter(Boolean).join(' at ');
      notifications = [{
        notifId: 'NOTIF-' + Date.now() + '-' + Math.floor(Math.random() * 1000),
        title: `${round.label} — Google Meet`,
        text: `${round.label} with ${round.reviewer}${when ? ' on ' + when : ''}. Open your Home page and tap "Join pitching" to join.${link.note ? ' ' + link.note : ''}`,
        type: 'info',
        targetType: 'meet',
        targetValue: link.audience,
        sender: 'CED Administration',
        createdAt: Date.now(),
        read: false,
        readBy: [],
        link: url
      }, ...notifications];
    }
    updateDb({ ...db, meta, notifications }, { immediate: true });
    setNotify(false);
    showToast(`${round.label} link saved${notify && link.active ? ' and notice sent' : ''}.`, 'success');
  };

  const handleRemove = () => {
    if (!saved) return;
    const meetLinks = { ...(db.meta?.meetLinks || {}) };
    delete meetLinks[roundKey];
    updateDb({ ...db, meta: { ...(db.meta || {}), meetLinks } }, { immediate: true });
    showToast(`${round.label} link removed. Students no longer see it.`, 'info');
  };

  const status = !saved ? { t: 'Not saved yet', c: 'badge-neutral' }
    : saved.active === false ? { t: 'Hidden', c: 'badge-neutral' }
    : meetIsPast(saved) ? { t: 'Date passed — hidden', c: 'badge-warning' }
    : { t: 'Live for students', c: 'badge-success' };

  return (
    <div style={{ border: '1px solid var(--slate-200)', borderRadius: '10px', padding: '14px', minWidth: 0 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px', flexWrap: 'wrap', marginBottom: '10px' }}>
        <div style={{ fontWeight: 800, fontSize: '14px' }}>{round.label} <span style={{ color: 'var(--slate-500)', fontWeight: 600 }}>· {round.reviewer}</span></div>
        <span className={`badge ${status.c}`}>{status.t}</span>
      </div>

      <div className="form-field" style={{ marginBottom: '10px' }}>
        <label>Google Meet link</label>
        <input value={form.url} onChange={e => set('url', e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" />
        {form.url && !isMeetUrl(form.url) && isHttpsUrl(form.url) && (
          <div className="hint">This doesn't look like a Google Meet link — it will still work if it's another meeting link.</div>
        )}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(140px, 100%), 1fr))', gap: '10px', marginBottom: '10px' }}>
        <div className="form-field">
          <label>Date</label>
          <input type="date" value={form.date} onChange={e => set('date', e.target.value)} />
        </div>
        <div className="form-field">
          <label>Time</label>
          <input type="time" value={form.time} onChange={e => set('time', e.target.value)} />
        </div>
      </div>
      <div className="form-field" style={{ marginBottom: '10px' }}>
        <label>Who sees the Join button</label>
        <select value={form.audience} onChange={e => set('audience', e.target.value)}>
          {MEET_AUDIENCES.map(a => <option key={a.key} value={a.key}>{a.label}</option>)}
        </select>
        <div className="hint">{reach} application{reach !== 1 ? 's' : ''} (and their team members) will see it.</div>
      </div>
      <div className="form-field" style={{ marginBottom: '10px' }}>
        <label>Note for students (optional)</label>
        <input value={form.note} onChange={e => set('note', e.target.value)} placeholder="e.g. Keep your pitch deck ready. 5 minutes per team." />
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: '13px', marginBottom: '12px' }}>
        <label style={{ display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer' }}>
          <input type="checkbox" checked={form.active} onChange={e => set('active', e.target.checked)} />
          Show the Join button to students
        </label>
        <label style={{ display: 'flex', gap: '8px', alignItems: 'center', cursor: 'pointer' }}>
          <input type="checkbox" checked={notify} onChange={e => setNotify(e.target.checked)} />
          Also send a notice to these students
        </label>
      </div>
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        <button className="btn btn-primary btn-sm" onClick={handleSave}><Icon name="save" /> Save link</button>
        {form.url && isHttpsUrl(form.url) && (
          <a className="btn btn-secondary btn-sm" href={form.url.trim()} target="_blank" rel="noopener noreferrer">Test link</a>
        )}
        {saved && <button className="btn btn-ghost btn-sm" style={{ color: 'var(--danger)' }} onClick={handleRemove}>Remove</button>}
      </div>
    </div>
  );
};

const PitchingMeetCard = () => {
  const [open, setOpen] = useState(true);
  return (
    <div className="card" style={{ padding: '18px', marginBottom: '22px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '10px', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <h3 style={{ fontSize: '16px', margin: '0 0 4px' }}>Pitching on Google Meet</h3>
          <p style={{ fontSize: '13px', color: 'var(--slate-500)', margin: 0 }}>
            Create the meeting in Google Meet or Google Calendar, paste the link here, and students get a
            <b> Join pitching</b> button on their Home page.
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={() => setOpen(o => !o)}>{open ? 'Hide' : 'Show'}</button>
      </div>
      {open && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: '14px', marginTop: '14px' }}>
          <RoundForm roundKey="r1" />
          <RoundForm roundKey="r2" />
        </div>
      )}
    </div>
  );
};

export default PitchingMeetCard;
