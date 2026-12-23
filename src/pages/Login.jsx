import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import Icon from '../components/common/Icon';

const Login = () => {
  const { login, navigate } = useAuth();
  const [activeTab, setActiveTab] = useState('student'); // 'student' | 'admin'
  
  // Student login states
  const [phone, setPhone] = useState('');
  const [studentPassword, setStudentPassword] = useState('');
  const [showStudentPassword, setShowStudentPassword] = useState(false);

  // Admin login states
  const [adminUser, setAdminUser] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);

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
            Incubation management system supporting student founders through pitching, multi-stage evaluation and phased support.
          </p>
        </div>

        <div className="auth-stats-grid">
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ color: 'var(--cyan-400)', fontWeight: 700, fontSize: '18px' }}>2 Rounds</div>
            <div style={{ fontSize: '12px', color: 'var(--slate-300)', marginTop: '4px' }}>Pitching &amp; Final Evaluation</div>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.06)', padding: '16px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }}>
            <div style={{ color: 'var(--cyan-400)', fontWeight: 700, fontSize: '18px' }}>3 Phases</div>
            <div style={{ fontSize: '12px', color: 'var(--slate-300)', marginTop: '4px' }}>Phased Support</div>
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
                  <span style={{ fontSize: '11.5px', color: 'var(--slate-500)', fontWeight: 600 }}>
                    Password = last 3 digits of mobile + @ced
                  </span>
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
              <p style={{ fontSize: '12px', color: 'var(--slate-500)', marginTop: '10px', textAlign: 'center' }}>
                Team member? Sign in with your own mobile number — you will see your team's application.
              </p>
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

        <div style={{ marginTop: '24px', textAlign: 'center', fontSize: '13px', color: 'var(--slate-500)' }}>
          Don't have a Grant account yet?{' '}
          <span
            style={{ color: 'var(--cyan-700)', fontWeight: 700, cursor: 'pointer' }}
            onClick={() => navigate('register')}
          >
            Register Student Account
          </span>
        </div>

      </div>
    </div>
  );
};

export default Login;
