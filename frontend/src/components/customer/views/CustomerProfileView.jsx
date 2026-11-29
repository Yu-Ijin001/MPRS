import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { formatPhilippinePhone, isValidPhilippinePhone } from '../../../services/utils.js';

export function CustomerProfileView({ onShowToast }) {
  const { currentUser, updateProfile, changePassword, requestLogout } = useAuth();

  const [name, setName] = useState(currentUser?.name || '');
  const [phone, setPhone] = useState(currentUser?.phone || '');
  const [email, setEmail] = useState(currentUser?.email || '');
  const [address, setAddress] = useState(currentUser?.address || '');

  const [curPw, setCurPw] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confPw, setConfPw] = useState('');
  const [pwMsg, setPwMsg] = useState(null);

  if (!currentUser) return null;

  const handleSaveProfile = (e) => {
    e.preventDefault();
    if (!name.trim()) {
      if (onShowToast) onShowToast('Full name is required.', '⚠️');
      return;
    }
    if (phone && !isValidPhilippinePhone(phone)) {
      if (onShowToast) onShowToast('Please enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).', '⚠️');
      return;
    }
    updateProfile({
      name: name.trim(),
      phone: formatPhilippinePhone(phone),
      email: email.trim(),
      address: address.trim()
    });
  };

  const handlePasswordChange = (e) => {
    e.preventDefault();
    setPwMsg(null);
    if (newPw.length < 6) {
      setPwMsg({ type: 'error', text: 'New password must be at least 6 characters.' });
      return;
    }
    if (newPw !== confPw) {
      setPwMsg({ type: 'error', text: 'New passwords do not match.' });
      return;
    }
    const res = changePassword(curPw, newPw);
    if (res.success) {
      setPwMsg({ type: 'success', text: 'Password updated successfully!' });
      setCurPw('');
      setNewPw('');
      setConfPw('');
    } else {
      setPwMsg({ type: 'error', text: res.message || 'Current password did not match.' });
    }
  };

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: 24 }}>
      <div className="card">
        <div className="card-header">
          <div>
            <h3>👤 Personal Account Information</h3>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Keep your contact details up to date for instant SMS and email confirmations
            </p>
          </div>
          <button type="button" className="btn btn-danger btn-sm" onClick={requestLogout}>
            🚪 Sign Out
          </button>
        </div>
        <div className="card-body">
          <form onSubmit={handleSaveProfile}>
            <div className="form-group">
              <label>Full Name *</label>
              <input
                type="text"
                className="form-control"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>PH Mobile Number *</label>
              <input
                type="tel"
                className="form-control"
                value={phone}
                onChange={(e) => setPhone(formatPhilippinePhone(e.target.value))}
                required
              />
            </div>
            <div className="form-group">
              <label>Email Address *</label>
              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>City / Home Address</label>
              <input
                type="text"
                className="form-control"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 8 }}>
              💾 Save Profile Changes
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h3>🔐 Change Account Password</h3>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Update your account security credentials
            </p>
          </div>
        </div>
        <div className="card-body">
          {pwMsg && (
            <div
              style={{
                padding: '10px 12px',
                borderRadius: 10,
                marginBottom: 14,
                fontSize: '0.84rem',
                fontWeight: 600,
                background: pwMsg.type === 'success' ? '#f0fdf4' : '#fef2f2',
                color: pwMsg.type === 'success' ? '#166534' : '#991b1b',
                border: pwMsg.type === 'success' ? '1px solid #bbf7d0' : '1px solid #fecaca'
              }}
            >
              {pwMsg.text}
            </div>
          )}
          <form onSubmit={handlePasswordChange}>
            <div className="form-group">
              <label>Current Password *</label>
              <input
                type="password"
                className="form-control"
                value={curPw}
                onChange={(e) => setCurPw(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>New Password (Min. 6 chars) *</label>
              <input
                type="password"
                className="form-control"
                value={newPw}
                onChange={(e) => setNewPw(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Confirm New Password *</label>
              <input
                type="password"
                className="form-control"
                value={confPw}
                onChange={(e) => setConfPw(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 8 }}>
              🔐 Update Password
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

window.CustomerProfileView = CustomerProfileView;
