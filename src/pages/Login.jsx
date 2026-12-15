import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/common/Icon';

const Login = () => {
  const { login, resetPassword, navigate, db, supabaseStatus } = useAuth();
  const [activeTab, setActiveTab] = useState('student'); // 'student' | 'admin'
  
  // Student login states
  const [phone, setPhone] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [showStudentPassword, setShowStudentPassword] = useState(false);

  // Admin login states
  const [adminUser, setAdminUser] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

  // Forgot password dialog
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPhone, setForgotPhone] = useState('');
  const [newPasswordInput, setNewPasswordInput] = useState('');
  const [confirmPasswordInput, setConfirmPasswordInput] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');
  const [forgotError, setForgotError] = useState('');
  const [forgotLoading, setForgotLoading] = useState(false);

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  // Handle student mobile & password sign-in
  const handleStudentSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const trimmed = phone.trim();
    if (!trimmed) {
      setError('Please enter your 10-digit mobile number.');
      return;
    }

    if (trimmed.toLowerCase() === 'admin') {
      setActiveTab('admin');
      return;
    }

    const digitsOnly = trimmed.replace(/\D/g, '');
    const cleanInputPhone = digitsOnly.length >= 10 ? digitsOnly.slice(-10) : digitsOnly;
    const isAppOrMemId = trimmed.toUpperCase().startsWith('GRT-') || trimmed.toUpperCase().startsWith('MEM-');

    if (!isAppOrMemId && cleanInputPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    if (!studentPassword) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);
    try {
      const res = await login(trimmed, studentPassword);
      if (!res.success) {
        setError(res.error);
      }
    } catch (err) {
      setError('Failed to connect to database. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle reset password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    setForgotError('');
    setForgotSuccess('');

    const raw = forgotPhone.replace(/\D/g, '');
    const clean = raw.length >= 10 ? raw.slice(-10) : raw;
    if (!clean || clean.length < 10) {
      setForgotError('Please enter a valid 10-digit registered mobile number.');
      return;
    }
    if (!newPasswordInput || newPasswordInput.length < 6) {
      setForgotError('New password must be at least 6 characters.');
      return;
    }
    if (newPasswordInput !== confirmPasswordInput) {
      setForgotError('Passwords do not match. Please re-enter.');
      return;
    }

    setForgotLoading(true);
    try {
      const res = await resetPassword(clean, newPasswordInput);
      if (!res.success) {
        setForgotError(res.error || 'Failed to update password.');
      } else {
        setForgotSuccess('Password updated successfully! You can now sign in.');
        setPhone(clean);
        setStudentPassword(newPasswordInput);
        setTimeout(() => {
          setShowForgotPassword(false);
          setForgotSuccess('');
          setNewPasswordInput('');
          setConfirmPasswordInput('');
        }, 1200);
      }
    } catch (err) {
      setForgotError('An error occurred. Please try again.');
    } finally {
      setForgotLoading(false);
    }
  };

  // Handle admin sign-in
  const handleAdminSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await login(adminUser, adminPassword);
      if (!res.success) {
        setError(res.error);
      }
    } catch (err) {
      setError('Admin sign in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="auth-layout-wrap">
      {/* Left Branding Panel */}
      <div className="auth-branding-panel">
        <div>
          <img src="/CEDlogo.png" alt="CED Logo" style={{ height: '56px', background: '#fff', padding: '8px', borderRadius: '10px', marginBottom: '24px' }} />
          <h1 style={{ color: '#fff', fontSize: '32px', fontWeight: 800 }}>CED GRANT PROGRAMME</h1>
          <p style={{ color: 'var(--cyan-300)', marginTop: '8px', fontSize: '15px', fontWeight: 600 }}>
            Centre for Entrepreneurship Development &middot; Anna University
          </p>
          <p style={{ color: 'var(--slate-300)', marginTop: '16px', fontSize: '14px', maxWidth: '500px', lineHeight: 1.6 }}>
            Comprehensive incubation & grant management system supporting student founders with up to ₹3,00,000 grant funding, multi-stage evaluation, and grant releases.
          </p>
        </div>

        <div className="auth-stats-grid">
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ color: 'var(--cyan-400)', fontWeight: 700, fontSize: '18px' }}>₹3,00,000</div>
            <div style={{ fontSize: '12px', color: 'var(--slate-300)', marginTop: '4px' }}>Max Grant Sanction</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ color: 'var(--cyan-400)', fontWeight: 700, fontSize: '18px' }}>3 Phases</div>
            <div style={{ fontSize: '12px', color: 'var(--slate-300)', marginTop: '4px' }}>40% / 40% / 20% Release</div>
          </div>
        </div>
      </div>

      {/* Right Login Form Panel */}
      <div className="auth-form-panel">
        
        {/* Role Tab Switcher: Student vs Admin */}
        <div style={{ display: 'flex', background: 'var(--slate-100)', padding: '4px', borderRadius: '10px', marginBottom: '20px' }}>
          <button
            type="button"
            onClick={() => { setActiveTab('student'); setError(''); }}
            style={{
              flex: 1,
              padding: '10px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeTab === 'student' ? '#fff' : 'transparent',
              color: activeTab === 'student' ? 'var(--navy-900)' : 'var(--slate-500)',
              boxShadow: activeTab === 'student' ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            Student Sign-In
          </button>
          <button
            type="button"
            onClick={() => { setActiveTab('admin'); setError(''); }}
            style={{
              flex: 1,
              padding: '10px',
              border: 'none',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeTab === 'admin' ? '#fff' : 'transparent',
              color: activeTab === 'admin' ? 'var(--navy-900)' : 'var(--slate-500)',
              boxShadow: activeTab === 'admin' ? 'var(--shadow-sm)' : 'none',
              transition: 'all 0.2s ease'
            }}
          >
            Admin Sign-In
          </button>
        </div>

        {error && (
          <div className="callout callout-danger" style={{ marginBottom: '16px' }}>
            <Icon name="warn" />
            <span>{error}</span>
          </div>
        )}

        {/* Student Login Flow */}
        {activeTab === 'student' ? (
          <div>
            <div style={{ marginBottom: '18px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--navy-900)', margin: 0 }}>Student Sign In</h2>
              <p style={{ color: 'var(--slate-500)', fontSize: '13.5px', marginTop: '6px' }}>
                Access your grant application, status, and grant disbursement
              </p>
            </div>

            <form noValidate onSubmit={handleStudentSubmit}>
              <div className="form-field" style={{ marginBottom: '16px' }}>
                <label style={{ fontWeight: 600, fontSize: '13px', color: 'var(--slate-700)', marginBottom: '8px', display: 'block' }}>
                  Mobile Number / Member ID
                </label>
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  autoFocus
                  required
                
                  style={{
                    width: '100%',
                    padding: '13px 14px',
                    fontSize: '15px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--slate-300)',
                    fontFamily: 'var(--font-mono)',
                    letterSpacing: '0.5px'
                  }}
                />
              </div>

              <div className="form-field" style={{ marginBottom: '12px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <label style={{ fontWeight: 600, fontSize: '13px', color: 'var(--slate-700)', margin: 0 }}>
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setShowForgotPassword(true);
                      setForgotPhone(phone);
                      setForgotFoundPass('');
                      setForgotError('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: 'var(--cyan-700)',
                      fontSize: '12px',
                      fontWeight: 600,
                      cursor: 'pointer',
                      padding: 0
                    }}
                  >
                    Forgot password?
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showStudentPassword ? 'text' : 'password'}
                    value={studentPassword}
                    onChange={(e) => setStudentPassword(e.target.value)}
                    required
                
                    style={{
                      width: '100%',
                      padding: '13px 40px 13px 14px',
                      fontSize: '15px',
                      borderRadius: '8px',
                      border: '1.5px solid var(--slate-300)'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowStudentPassword(!showStudentPassword)}
                    aria-label="Toggle password visibility"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--slate-400)',
                      padding: '4px'
                    }}
                  >
                    <Icon name={showStudentPassword ? 'eyeOff' : 'eye'} size={18} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-block"
                style={{ padding: '13px', fontSize: '14.5px', fontWeight: 700 }}
              >
                {loading ? 'Connecting & Verifying...' : 'Sign In to Portal'}
              </button>
            </form>
          </div>
        ) : (
          /* Admin Login Form */
          <div>
            <div style={{ marginBottom: '24px' }}>
              <h2 style={{ fontSize: '24px', fontWeight: 800, color: 'var(--navy-900)', margin: 0 }}>Admin Sign In</h2>
              <p style={{ color: 'var(--slate-500)', fontSize: '13.5px', marginTop: '6px' }}>
                Authorized CED Programme Officers &amp; Reviewers
              </p>
            </div>

            <form noValidate onSubmit={handleAdminSubmit}>
              <div className="form-field" style={{ marginBottom: '16px' }}>
                <label style={{ fontWeight: 600, fontSize: '13px', color: 'var(--slate-700)', marginBottom: '6px', display: 'block' }}>
                  Admin Username
                </label>
                <input
                  type="text"
                  value={adminUser}
                  onChange={(e) => setAdminUser(e.target.value)}
                  required
                 
                  style={{
                    width: '100%',
                    padding: '12px 14px',
                    fontSize: '14.5px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--slate-300)'
                  }}
                />
              </div>

              <div className="form-field" style={{ marginBottom: '20px' }}>
                <label style={{ fontWeight: 600, fontSize: '13px', color: 'var(--slate-700)', marginBottom: '6px', display: 'block' }}>
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    required
                    
                    style={{
                      width: '100%',
                      padding: '12px 40px 12px 14px',
                      fontSize: '14.5px',
                      borderRadius: '8px',
                      border: '1.5px solid var(--slate-300)'
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    aria-label="Toggle password visibility"
                    style={{
                      position: 'absolute',
                      right: '12px',
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      color: 'var(--slate-400)',
                      padding: '4px'
                    }}
                  >
                    <Icon name={showAdminPassword ? 'eyeOff' : 'eye'} size={18} />
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="btn btn-primary btn-block"
                style={{ padding: '13px', fontSize: '14.5px', fontWeight: 700 }}
              >
                {loading ? 'Signing In...' : 'Sign In as Admin'}
              </button>
            </form>
          </div>
        )}

        {/* Reset Password Modal */}
        {showForgotPassword && (
          <div style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px'
          }}>
            <div className="card" style={{ maxWidth: '440px', width: '100%', padding: '24px', background: '#fff', borderRadius: '12px', boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                <h3 style={{ margin: 0, fontSize: '18px', color: 'var(--navy-900)' }}>Reset Password</h3>
                <button
                  type="button"
                  onClick={() => setShowForgotPassword(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--slate-400)' }}
                >
                  <Icon name="x" size={20} />
                </button>
              </div>

              <p style={{ fontSize: '13px', color: 'var(--slate-600)', lineHeight: 1.5, marginBottom: '16px' }}>
                Enter your registered 10-digit mobile number and create a new password for your account:
              </p>

              <form onSubmit={handleResetPassword}>
                <div style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-700)', display: 'block', marginBottom: '6px' }}>
                    Registered Mobile Number:
                  </label>
                  <input
                    type="tel"
                    value={forgotPhone}
                    onChange={(e) => setForgotPhone(e.target.value)}
                    placeholder="10-digit mobile"
                    required
                    style={{ width: '100%', padding: '9px 12px', fontSize: '13.5px', borderRadius: '6px', border: '1.5px solid var(--slate-300)', fontFamily: 'var(--font-mono)' }}
                  />
                </div>

                <div style={{ marginBottom: '12px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-700)', display: 'block', marginBottom: '6px' }}>
                    New Password:
                  </label>
                  <input
                    type="password"
                    value={newPasswordInput}
                    onChange={(e) => setNewPasswordInput(e.target.value)}
                    placeholder="At least 6 characters"
                    required
                    minLength={6}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '13.5px', borderRadius: '6px', border: '1.5px solid var(--slate-300)' }}
                  />
                </div>

                <div style={{ marginBottom: '16px' }}>
                  <label style={{ fontSize: '12px', fontWeight: 700, color: 'var(--slate-700)', display: 'block', marginBottom: '6px' }}>
                    Confirm New Password:
                  </label>
                  <input
                    type="password"
                    value={confirmPasswordInput}
                    onChange={(e) => setConfirmPasswordInput(e.target.value)}
                    placeholder="Re-enter new password"
                    required
                    minLength={6}
                    style={{ width: '100%', padding: '9px 12px', fontSize: '13.5px', borderRadius: '6px', border: '1.5px solid var(--slate-300)' }}
                  />
                </div>

                {forgotError && (
                  <div style={{ fontSize: '12.5px', color: 'var(--danger)', marginBottom: '12px' }}>
                    {forgotError}
                  </div>
                )}

                {forgotSuccess && (
                  <div style={{ background: 'var(--success-bg)', border: '1px solid rgba(16, 185, 129, 0.3)', padding: '10px 12px', borderRadius: '6px', marginBottom: '12px', fontSize: '12.5px', color: 'var(--success)', fontWeight: 600 }}>
                    {forgotSuccess}
                  </div>
                )}

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', paddingTop: '12px', borderTop: '1px solid var(--slate-100)' }}>
                  <button
                    type="button"
                    className="btn btn-secondary btn-sm"
                    onClick={() => setShowForgotPassword(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className="btn btn-primary btn-sm" disabled={forgotLoading}>
                    {forgotLoading ? 'Updating...' : 'Set New Password'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--slate-500)' }}>
          Don't have a Grant account yet?{' '}
          <span
            style={{ color: 'var(--cyan-700)', fontWeight: 700, cursor: 'pointer' }}
            onClick={() => navigate('register')}
          >
            Register Student Account
          </span>
        </div>

        {/* Live Supabase Status Indicator */}
        <div style={{ marginTop: '24px', paddingTop: '16px', borderTop: '1px solid var(--slate-200)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '11.5px', color: 'var(--slate-500)' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            
           
          </div>
        
        </div>
      </div>
    </div>
  );
};

export default Login;
