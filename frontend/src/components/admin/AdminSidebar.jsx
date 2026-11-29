import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResortData } from '../../context/ResortDataContext.jsx';

const MENU_ITEMS = [
  { id: 'dashboard', icon: '📊', label: 'Dashboard' },
  { id: 'reservations', icon: '📋', label: 'Reservations' },
  { id: 'calendar', icon: '📅', label: 'Calendar' },
  { id: 'customers', icon: '👥', label: 'Customers' },
  { id: 'payments', icon: '💳', label: 'Payments' },
  { id: 'receipts', icon: '🧾', label: 'Digital Receipts' },
  { id: 'notifications', icon: '📱', label: 'SMS & Live Chat' },
  { id: 'reports', icon: '📈', label: 'Reports' },
  { id: 'facilities', icon: '🏡', label: 'Facilities' },
  { id: 'settings', icon: '⚙️', label: 'Settings & Audit' }
];

export function AdminSidebar({ activeSection, onSelectSection, onSwitchToCustomer }) {
  const { currentUser, requestLogout } = useAuth();
  const { reservations, adminAlerts, liveChats } = useResortData();

  const pendingCount = reservations.filter((r) => r.status === 'Pending').length;
  const unreadAlerts = adminAlerts.filter((a) => !a.isRead).length;
  const unreadChats = liveChats.reduce((sum, c) => sum + (Number(c.unreadAdmin) || 0), 0);

  return (
    <aside className="admin-sidebar">
      <div className="sidebar-brand">
        <div className="logo-icon">🛡️</div>
        <div>
          <h2>MPRBMS Admin</h2>
          <span>Management Console</span>
        </div>
      </div>

      <nav className="sidebar-nav">
        {MENU_ITEMS.map((item) => {
          const notifBadge = unreadAlerts + unreadChats;
          return (
            <button
              key={item.id}
              className={`sidebar-link ${activeSection === item.id ? 'active' : ''}`}
              onClick={() => onSelectSection(item.id)}
            >
              <span className="icon">{item.icon}</span>
              <span>{item.label}</span>
              {item.id === 'reservations' && pendingCount > 0 && (
                <span className="badge badge-pending" style={{ marginLeft: 'auto', fontSize: '0.7rem' }}>
                  {pendingCount}
                </span>
              )}
              {item.id === 'notifications' && notifBadge > 0 && (
                <span className="badge badge-cancelled" style={{ marginLeft: 'auto', fontSize: '0.7rem' }}>
                  {notifBadge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      <div className="sidebar-footer" style={{ padding: 16, borderTop: '1px solid rgba(255,255,255,0.1)' }}>
        <div style={{ fontSize: '0.8rem', color: '#cbd5e1', marginBottom: 10 }}>
          Signed in as: <strong style={{ color: '#fff' }}>{currentUser?.name || 'Frances Claire'}</strong>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <button className="btn btn-outline btn-sm" style={{ color: '#fff', borderColor: 'rgba(255,255,255,0.3)' }} onClick={onSwitchToCustomer}>
            🌐 View Customer Portal
          </button>
          <button className="btn btn-danger btn-sm" onClick={requestLogout}>
            🚪 Log Out
          </button>
        </div>
      </div>
    </aside>
  );
}

window.MPRAdminSidebar = { AdminSidebar };
