import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { formatPhilippinePhone, isValidPhilippinePhone } from '../../services/utils.js';

export function AuthModal() {
  const {
    authModalOpen,
    authModalTab,
    closeAuthModal,
    login,
    register,
    loginWithSocial,
    findUserByIdentity,
    resetPassword
  } = useAuth();

  const [tab, setTab] = useState(authModalTab || 'login');
  const [errorMsg, setErrorMsg] = useState('');
  const [infoMsg, setInfoMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Login state
  const [loginId, setLoginId] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);

  // Register state
  const [regName, setRegName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');

  // Forgot Password 2-step state
  const [fpStep, setFpStep] = useState(1);
  const [fpIdentity, setFpIdentity] = useState('');
  const [fpGeneratedOtp, setFpGeneratedOtp] = useState('');
  const [fpEnteredOtp, setFpEnteredOtp] = useState('');
  const [fpNewPassword, setFpNewPassword] = useState('');
  const [fpConfirmPassword, setFpConfirmPassword] = useState('');

  useEffect(() => {
    setTab(authModalTab || 'login');
    setErrorMsg('');
    setInfoMsg('');
    setFpStep(1);
  }, [authModalTab, authModalOpen]);

  if (!authModalOpen) return null;

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setLoading(true);
    const res = await login(loginId, loginPassword, rememberMe);
    setLoading(false);
    if (!res.success) {
      setErrorMsg(res.message || 'Invalid credentials.');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (!isValidPhilippinePhone(regPhone)) {
      setErrorMsg('Please enter a valid Philippine mobile number (09XXXXXXXXX or +639XXXXXXXXX).');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    const res = await register({
      name: regName,
      email: regEmail,
      phone: regPhone,
      address: regAddress || 'Metro Manila / Rizal',
      password: regPassword
    });
    setLoading(false);
    if (!res.success) {
      setErrorMsg(res.message || 'Registration failed.');
    }
  };

  const handleSocialLogin = async (provider) => {
    setErrorMsg('');
    setLoading(true);
    const res = await loginWithSocial(provider);
    setLoading(false);
    if (!res.success && res.message) {
      setErrorMsg(res.message);
    }
  };

  const handleForgotStep1 = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setInfoMsg('');
    const clean = fpIdentity.trim();
    if (!clean) {
      setErrorMsg('Please enter your registered email, username, or mobile number.');
      return;
    }
    const foundUser = findUserByIdentity(clean);
    if (!foundUser) {
      setErrorMsg('No account found matching that email, username, or mobile number.');
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    setFpGeneratedOtp(code);
    setFpEnteredOtp('');
    setFpStep(2);
    setInfoMsg(`Security code generated for ${foundUser.email || foundUser.name}.`);

    if (window.MPRApi && typeof window.MPRApi.sendEmail === 'function' && foundUser.email) {
      window.MPRApi.sendEmail({
        recipientEmail: foundUser.email,
        recipientName: foundUser.name,
        subject: `Password Reset Code: ${code} - Michael's Private Resort`,
        body: `Hello ${foundUser.name},\n\nYour 6-digit password reset verification code is: ${code}\n\nMichael's Private Resort`
      }).catch(() => {});
    }
  };

  const handleForgotStep2 = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    if (fpEnteredOtp.trim() !== fpGeneratedOtp) {
      setErrorMsg('Invalid 6-digit security verification code.');
      return;
    }
    if (fpNewPassword.length < 6) {
      setErrorMsg('New password must be at least 6 characters.');
      return;
    }
    if (fpNewPassword !== fpConfirmPassword) {
      setErrorMsg('Passwords do not match.');
      return;
    }
    setLoading(true);
    const res = await resetPassword(fpIdentity, fpNewPassword);
    setLoading(false);
    if (!res.success) {
      setErrorMsg(res.message || 'Failed to reset password.');
    }
  };

  return (
    <div className="modal-overlay open" onClick={closeAuthModal}>
      <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>
            {tab === 'login' && '🔐 Sign In to Your Account'}
            {tab === 'register' && '✨ Create Customer Account'}
            {tab === 'forgot' && '🔑 Account Password Recovery'}
          </h3>
          <button className="modal-close" onClick={closeAuthModal}>✕</button>
        </div>

        <div className="modal-body">
          {tab !== 'forgot' && (
            <div style={{ display: 'flex', gap: 8, marginBottom: 18 }}>
              <button
                type="button"
                className={`btn ${tab === 'login' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1 }}
                onClick={() => { setTab('login'); setErrorMsg(''); }}
              >
                Login
              </button>
              <button
                type="button"
                className={`btn ${tab === 'register' ? 'btn-primary' : 'btn-outline'}`}
                style={{ flex: 1 }}
                onClick={() => { setTab('register'); setErrorMsg(''); }}
              >
                Create Account
              </button>
            </div>
          )}

          {errorMsg && (
            <div
              style={{
                background: '#fef2f2',
                border: '1px solid #fecaca',
                color: '#b91c1c',
                padding: '10px 14px',
                borderRadius: 10,
                fontSize: '0.84rem',
                marginBottom: 14,
                fontWeight: 600
              }}
            >
              ⚠️ {errorMsg}
            </div>
          )}

          {infoMsg && (
            <div
              style={{
                background: '#f0fdf4',
                border: '1px solid #bbf7d0',
                color: '#166534',
                padding: '10px 14px',
                borderRadius: 10,
                fontSize: '0.84rem',
                marginBottom: 14,
                fontWeight: 600
              }}
            >
              ✅ {infoMsg}
            </div>
          )}

          {tab === 'login' && (
            <form onSubmit={handleLoginSubmit}>
              <div className="form-group">
                <label>Email, Username, or Mobile Number</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="e.g. francesclaire or 09171234567"
                  value={loginId}
                  onChange={(e) => setLoginId(e.target.value)}
                  required
                />
              </div>

              <div className="form-group">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label>Password</label>
                  <button
                    type="button"
                    onClick={() => {
                      setTab('forgot');
                      setFpStep(1);
                      setFpIdentity(loginId);
                      setErrorMsg('');
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      color: '#088395',
                      fontSize: '0.78rem',
                      fontWeight: 700,
                      cursor: 'pointer'
                    }}
                  >
                    Forgot Password?
                  </button>
                </div>
                <div style={{ position: 'relative' }}>
                  <input
                    type={showLoginPw ? 'text' : 'password'}
                    className="form-control"
                    placeholder="Enter your password"
                    value={loginPassword}
                    onChange={(e) => setLoginPassword(e.target.value)}
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPw(!showLoginPw)}
                    style={{
                      position: 'absolute',
                      right: 10,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      background: 'none',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: '0.95rem'
                    }}
                    title="Toggle Password Visibility"
                  >
                    {showLoginPw ? '🙈' : '👁️'}
                  </button>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: '0.84rem', cursor: 'pointer' }}>
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                  />
                  Keep me signed in
                </label>

                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ fontSize: '0.75rem', padding: '4px 10px' }}
                  onClick={() => {
                    setLoginId('admin');
                    setLoginPassword('admin');
                  }}
                >
                  ⚡ Fill Admin Demo
                </button>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={loading}>
                {loading ? 'Signing In...' : '🔓 Sign In'}
              </button>

              <div style={{ textAlign: 'center', margin: '14px 0 10px', fontSize: '0.78rem', color: '#64748b' }}>
                — OR CONTINUE WITH SOCIAL ACCOUNT —
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => handleSocialLogin('google')}
                  disabled={loading}
                >
                  🌐 Google
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  onClick={() => handleSocialLogin('facebook')}
                  disabled={loading}
                >
                  📘 Facebook
                </button>
              </div>
            </form>
          )}

          {tab === 'register' && (
            <form onSubmit={handleRegisterSubmit}>
              <div className="form-group">
                <label>Full Name *</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Juan Dela Cruz"
                  value={regName}
                  onChange={(e) => setRegName(e.target.value)}
                  required
                />
              </div>

              <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    placeholder="juan@gmail.com"
                    value={regEmail}
                    onChange={(e) => setRegEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>PH Mobile Number *</label>
                  <input
                    type="tel"
                    className="form-control"
                    placeholder="09171234567"
                    value={regPhone}
                    onChange={(e) => setRegPhone(formatPhilippinePhone(e.target.value))}
                    required
                  />
                </div>
              </div>

              <div className="form-group">
                <label>City / Address</label>
                <input
                  type="text"
                  className="form-control"
                  placeholder="Quezon City / Rodriguez, Rizal"
                  value={regAddress}
                  onChange={(e) => setRegAddress(e.target.value)}
                />
              </div>

              <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div className="form-group">
                  <label>Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Min. 6 characters"
                    value={regPassword}
                    onChange={(e) => setRegPassword(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Confirm Password *</label>
                  <input
                    type="password"
                    className="form-control"
                    placeholder="Re-enter password"
                    value={regConfirmPassword}
                    onChange={(e) => setRegConfirmPassword(e.target.value)}
                    required
                  />
                </div>
              </div>

              <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: 8 }} disabled={loading}>
                {loading ? 'Creating Account...' : '🎉 Register & Sign In'}
              </button>
            </form>
          )}

          {tab === 'forgot' && (
            <div>
              {fpStep === 1 ? (
                <form onSubmit={handleForgotStep1}>
                  <p className="text-muted" style={{ fontSize: '0.86rem', marginBottom: 14 }}>
                    Enter your registered <strong>Email Address</strong>, <strong>Username</strong>, or <strong>Mobile Number</strong> to receive a 6-digit password reset code.
                  </p>
                  <div className="form-group">
                    <label>Registered Account Identifier *</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. francesclaire or email@gmail.com"
                      value={fpIdentity}
                      onChange={(e) => setFpIdentity(e.target.value)}
                      required
                    />
                  </div>
                  <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                    <button type="button" className="btn btn-outline" onClick={() => setTab('login')}>
                      ← Back to Login
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>
                      📩 Send 6-Digit Reset Code
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleForgotStep2}>
                  <div
                    style={{
                      background: '#eff6ff',
                      border: '1px solid #bfdbfe',
                      borderRadius: 10,
                      padding: 12,
                      marginBottom: 14,
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center'
                    }}
                  >
                    <div style={{ fontSize: '0.82rem', color: '#1e40af' }}>
                      Security Verification Code: <strong style={{ fontSize: '1rem', letterSpacing: 2 }}>{fpGeneratedOtp}</strong>
                    </div>
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => setFpEnteredOtp(fpGeneratedOtp)}
                    >
                      ⚡ Auto-Fill Code
                    </button>
                  </div>

                  <div className="form-group">
                    <label>6-Digit Verification Code *</label>
                    <input
                      type="text"
                      maxLength={6}
                      className="form-control"
                      placeholder="Enter 6-digit code"
                      value={fpEnteredOtp}
                      onChange={(e) => setFpEnteredOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      required
                    />
                  </div>

                  <div className="form-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                    <div className="form-group">
                      <label>New Password *</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="Min. 6 characters"
                        value={fpNewPassword}
                        onChange={(e) => setFpNewPassword(e.target.value)}
                        required
                      />
                    </div>
                    <div className="form-group">
                      <label>Confirm Password *</label>
                      <input
                        type="password"
                        className="form-control"
                        placeholder="Repeat password"
                        value={fpConfirmPassword}
                        onChange={(e) => setFpConfirmPassword(e.target.value)}
                        required
                      />
                    </div>
                  </div>

                  <div style={{ display: 'flex', gap: 8, marginTop: 14 }}>
                    <button type="button" className="btn btn-outline" onClick={() => setFpStep(1)}>
                      ← Back
                    </button>
                    <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={loading}>
                      {loading ? 'Updating...' : '✅ Reset Password & Login'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

window.MPRAuthModal = { AuthModal };
