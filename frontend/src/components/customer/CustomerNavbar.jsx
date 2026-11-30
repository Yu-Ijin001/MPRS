import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';

export function CustomerNavbar({ activeTab, onNavigate, onSwitchToAdmin, onOpenStatusTracker }) {
  const { currentUser, isAdmin, openAuthModal, requestLogout } = useAuth();

  return (
    <header className="customer-header">
      <div className="container customer-nav">
        <a
          href="#home"
          className="brand-logo"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('home');
          }}
        >
          <div className="logo-icon">🏝️</div>
          <div className="brand-text">
            <h1>Michael’s Private Resort</h1>
            <span>Exclusive 22-Hour Resort Stay • Rodriguez, Rizal</span>
          </div>
        </a>

        <nav className="customer-nav-links">
          <button
            className={`nav-tab ${activeTab === 'home' ? 'active' : ''}`}
            onClick={() => onNavigate('home')}
          >
            🏠 Resort Overview
          </button>
          <button
            className={`nav-tab ${activeTab === 'book' ? 'active' : ''}`}
            onClick={() => onNavigate('book')}
          >
            📅 Book a Stay
          </button>
          <button
            className={`nav-tab ${activeTab === 'reservations' ? 'active' : ''}`}
            onClick={() => onNavigate('reservations')}
          >
            🧾 My Reservations
          </button>
          <button
            className={`nav-tab ${activeTab === 'payments' ? 'active' : ''}`}
            onClick={() => onNavigate('payments')}
          >
            💳 Payment History
          </button>
          {currentUser && (
            <button
              className={`nav-tab ${activeTab === 'profile' ? 'active' : ''}`}
              onClick={() => onNavigate('profile')}
            >
              👤 My Profile
            </button>
          )}
          {onOpenStatusTracker && (
            <button
              className="nav-tab"
              onClick={onOpenStatusTracker}
              title="Check Booking Status by Reference ID"
            >
              🔎 Track Status
            </button>
          )}
        </nav>

        <div className="nav-auth-area" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {currentUser ? (
            <>
              {isAdmin && (
                <button
                  className="btn btn-accent btn-sm"
                  onClick={onSwitchToAdmin}
                  title="Open Admin Management Console"
                >
                  🛡️ Admin Console
                </button>
              )}
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: 8,
                  background: 'rgba(255,255,255,0.12)',
                  padding: '6px 12px',
                  borderRadius: 99,
                  color: '#fff',
                  fontSize: '0.82rem',
                  cursor: 'pointer'
                }}
                onClick={() => onNavigate('profile')}
              >
                <span>👤</span>
                <strong>{currentUser.name.split(' ')[0]}</strong>
              </div>
              <button className="btn btn-outline btn-sm" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.35)' }} onClick={requestLogout}>
                Sign Out
              </button>
            </>
          ) : (
            <>
              <button className="btn btn-outline btn-sm" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.4)' }} onClick={() => openAuthModal('login')}>
                🔐 Sign In
              </button>
              <button className="btn btn-accent btn-sm" onClick={() => openAuthModal('register')}>
                ✨ Register
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}

window.MPRCustomerNavbar = { CustomerNavbar };
