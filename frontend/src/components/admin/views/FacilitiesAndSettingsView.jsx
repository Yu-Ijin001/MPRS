import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';

export function FacilitiesAndSettingsView({ mode = 'facilities' }) {
  const {
    facilities,
    resortInfo,
    auditHistory,
    retentionPolicy,
    retentionVault,
    sessionSecurityConfig,
    activeSessionInfo,
    toggleFacilityStatus,
    updateResortSettings,
    updateAuditHistoryStatus,
    saveRetentionPolicy,
    restoreFromRetentionVault,
    saveSessionSecurityConfig,
    forceRotateAllSessions
  } = useResortData();

  const [packagePrice, setPackagePrice] = useState(resortInfo.packagePrice || 5500);
  const [downpaymentPercent, setDownpaymentPercent] = useState(resortInfo.downpaymentPercent || 30);
  const [maxGuests, setMaxGuests] = useState(resortInfo.maxGuests || 20);
  const [financialRetDays, setFinancialRetDays] = useState(retentionPolicy?.financialRetentionDays ?? 3650);
  const [customersRetDays, setCustomersRetDays] = useState(retentionPolicy?.customersRetentionDays ?? 730);
  const [bookingsRetDays, setBookingsRetDays] = useState(retentionPolicy?.bookingsRetentionDays ?? 1095);
  const [pendingExpHours, setPendingExpHours] = useState(retentionPolicy?.pendingExpiryHours ?? 168);
  const [cancelledRetDays, setCancelledRetDays] = useState(retentionPolicy?.cancelledRetentionDays ?? 30);
  const [auditRetDays, setAuditRetDays] = useState(retentionPolicy?.auditLogsRetentionDays ?? 365);
  const [autoSaveDrafts, setAutoSaveDrafts] = useState(retentionPolicy?.autoSaveFormDrafts !== false);
  const [autoArchiveDeleted, setAutoArchiveDeleted] = useState(retentionPolicy?.autoArchiveDeletedRecords !== false);

  const [adminIdleMin, setAdminIdleMin] = useState(sessionSecurityConfig?.adminIdleMinutes ?? 15);
  const [custIdleMin, setCustIdleMin] = useState(sessionSecurityConfig?.customerIdleMinutes ?? 30);
  const [maxSessHours, setMaxSessHours] = useState(sessionSecurityConfig?.maxSessionHours ?? 12);
  const [tamperGuard, setTamperGuard] = useState(sessionSecurityConfig?.enforceTamperCheck !== false);

  // Audit history filters & note modal
  const [auditSearch, setAuditSearch] = useState('');
  const [auditCategory, setAuditCategory] = useState('all');
  const [noteModalItem, setNoteModalItem] = useState(null);
  const [noteText, setNoteText] = useState('');

  if (mode === 'facilities') {
    return (
      <div className="card">
        <div className="card-header">
          <div>
            <h3>🏡 Resort Facilities & Maintenance Status</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              Toggle facility availability between Available and Under Maintenance
            </p>
          </div>
        </div>
        <div className="card-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(270px, 1fr))',
              gap: 16
            }}
          >
            {facilities.map((f) => (
              <div
                key={f.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 12,
                  padding: 16,
                  background: '#f8fafc',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: 12
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <span style={{ fontSize: '1.6rem' }}>{f.icon}</span>
                    <span className={`badge ${f.status === 'Available' ? 'badge-confirmed' : 'badge-pending'}`}>
                      {f.status}
                    </span>
                  </div>
                  <h4>{f.name}</h4>
                  <p style={{ fontSize: '0.82rem', color: '#64748b', marginTop: 4 }}>{f.description}</p>
                </div>

                <button
                  className={`btn btn-sm ${f.status === 'Available' ? 'btn-outline' : 'btn-primary'}`}
                  onClick={() => toggleFacilityStatus(f.id)}
                >
                  {f.status === 'Available' ? '🔧 Mark Under Maintenance' : '✅ Mark Available'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  const handleSaveSettings = (e) => {
    e.preventDefault();
    updateResortSettings({
      packagePrice: Number(packagePrice) || 5500,
      downpaymentPercent: Number(downpaymentPercent) || 30,
      maxGuests: Number(maxGuests) || 20
    });
  };

  const filteredAudit = auditHistory.filter((h) => {
    const q = auditSearch.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (h.action && h.action.toLowerCase().includes(q)) ||
      (h.refId && h.refId.toLowerCase().includes(q)) ||
      (h.actor && h.actor.toLowerCase().includes(q)) ||
      (h.details && h.details.toLowerCase().includes(q));

    if (!matchesSearch) return false;
    if (auditCategory === 'all') return true;
    const act = (h.action || '').toLowerCase();
    if (auditCategory === 'bookings') return act.includes('booking') || act.includes('resched') || act.includes('status');
    if (auditCategory === 'payments') return act.includes('payment') || act.includes('balance') || act.includes('cash');
    if (auditCategory === 'customers') return act.includes('customer') || act.includes('account');
    if (auditCategory === 'security') return act.includes('password') || act.includes('login') || act.includes('reset');
    return true;
  });

  const handleSaveAuditNote = (e) => {
    e.preventDefault();
    if (!noteModalItem || !noteText.trim()) return;
    updateAuditHistoryStatus(noteModalItem.id, noteModalItem.status || 'Verified', noteText.trim());
    setNoteModalItem(null);
    setNoteText('');
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div className="card">
        <div className="card-header">
          <h3>⚙️ Package Rate & Booking Policy Settings</h3>
        </div>
        <div className="card-body">
          <form onSubmit={handleSaveSettings}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div className="form-group">
                <label>12-Hour Exclusive Day-Use Package Rate (PHP)</label>
                <input
                  type="number"
                  className="form-control"
                  value={packagePrice}
                  onChange={(e) => setPackagePrice(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Required Downpayment Percentage (%)</label>
                <input
                  type="number"
                  min={10}
                  max={100}
                  className="form-control"
                  value={downpaymentPercent}
                  onChange={(e) => setDownpaymentPercent(e.target.value)}
                  required
                />
              </div>
              <div className="form-group">
                <label>Maximum Standard Guests (Pax)</label>
                <input
                  type="number"
                  min={5}
                  max={50}
                  className="form-control"
                  value={maxGuests}
                  onChange={(e) => setMaxGuests(e.target.value)}
                  required
                />
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 14 }}>
              💾 Save Resort Settings
            </button>
          </form>
        </div>
      </div>

      {/* Data Retention Policy, Auto-Save Drafts & Recovery Vault */}
      <div className="card" style={{ borderTop: '3px solid var(--primary)' }}>
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3>🗄️ Data Retention Policy, Auto-Save Drafts &amp; Recovery Vault</h3>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Retains all customer and admin inputs, bookings, payments, and deleted records for one-click recovery
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => {
              if (!window.MPRStore || typeof window.MPRStore.exportFullBackupJson !== 'function') return;
              const jsonStr = window.MPRStore.exportFullBackupJson();
              const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
              const url = URL.createObjectURL(blob);
              const a = document.createElement('a');
              a.href = url;
              a.download = `MPRBMS_Data_Retention_Backup_${new Date().toISOString().split('T')[0]}.json`;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              setTimeout(() => URL.revokeObjectURL(url), 1000);
            }}
          >
            📥 Export Full Backup (.JSON)
          </button>
        </div>
        <div className="card-body">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (saveRetentionPolicy) {
                saveRetentionPolicy({
                  financialRetentionDays: Number(financialRetDays),
                  customersRetentionDays: Number(customersRetDays),
                  bookingsRetentionDays: Number(bookingsRetDays),
                  pendingExpiryHours: Number(pendingExpHours),
                  cancelledRetentionDays: Number(cancelledRetDays),
                  auditLogsRetentionDays: Number(auditRetDays),
                  autoSaveFormDrafts: Boolean(autoSaveDrafts),
                  autoArchiveDeletedRecords: Boolean(autoArchiveDeleted)
                });
              }
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
              <div className="form-group">
                <label>1. Financial &amp; Receipt Records (BIR)</label>
                <select
                  className="form-control"
                  value={financialRetDays}
                  onChange={(e) => setFinancialRetDays(Number(e.target.value))}
                >
                  <option value={1825}>5 Years (1,825 Days — BIR Electronic)</option>
                  <option value={3650}>10 Years (3,650 Days — Full BIR Audit)</option>
                  <option value={0}>Indefinite (Never Expire)</option>
                </select>
              </div>
              <div className="form-group">
                <label>2a. Inactive Customer Accounts (RA 10173)</label>
                <select
                  className="form-control"
                  value={customersRetDays}
                  onChange={(e) => setCustomersRetDays(Number(e.target.value))}
                >
                  <option value={365}>1 Year (365 Days)</option>
                  <option value={730}>2 Years (730 Days — Standard)</option>
                  <option value={1095}>3 Years (1,095 Days)</option>
                </select>
              </div>
              <div className="form-group">
                <label>2b. Past / Completed Booking Logs</label>
                <select
                  className="form-control"
                  value={bookingsRetDays}
                  onChange={(e) => setBookingsRetDays(Number(e.target.value))}
                >
                  <option value={365}>1 Year (365 Days)</option>
                  <option value={730}>2 Years (730 Days)</option>
                  <option value={1095}>3 Years (1,095 Days — Standard)</option>
                </select>
              </div>
              <div className="form-group">
                <label>3a. Unaccepted (Pending) Booking Expiry</label>
                <select
                  className="form-control"
                  value={pendingExpHours}
                  onChange={(e) => setPendingExpHours(Number(e.target.value))}
                >
                  <option value={24}>24 Hours (1 Day)</option>
                  <option value={48}>48 Hours (2 Days)</option>
                  <option value={72}>72 Hours (3 Days)</option>
                  <option value={168}>7 Days (168 Hours)</option>
                  <option value={720}>30 Days (720 Hours)</option>
                  <option value={0}>Manual Only</option>
                </select>
              </div>
              <div className="form-group">
                <label>3b. Cancelled / Abandoned Drafts</label>
                <select
                  className="form-control"
                  value={cancelledRetDays}
                  onChange={(e) => setCancelledRetDays(Number(e.target.value))}
                >
                  <option value={1}>24 Hours (1 Day)</option>
                  <option value={7}>7 Days</option>
                  <option value={15}>15 Days</option>
                  <option value={30}>30 Days (Standard Cleanup)</option>
                </select>
              </div>
              <div className="form-group">
                <label>4. System Audit &amp; Security Logs</label>
                <select
                  className="form-control"
                  value={auditRetDays}
                  onChange={(e) => setAuditRetDays(Number(e.target.value))}
                >
                  <option value={90}>90 Days (3 Months)</option>
                  <option value={180}>180 Days (6 Months)</option>
                  <option value={365}>1 Year (12 Months — Standard)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Auto-Save Customer &amp; Admin Form Drafts</label>
                <select
                  className="form-control"
                  value={autoSaveDrafts ? 'true' : 'false'}
                  onChange={(e) => setAutoSaveDrafts(e.target.value === 'true')}
                >
                  <option value="true">🟢 Enabled (Retain typed inputs)</option>
                  <option value="false">⚪ Disabled</option>
                </select>
              </div>
              <div className="form-group">
                <label>Auto-Archive Deleted Records to Vault</label>
                <select
                  className="form-control"
                  value={autoArchiveDeleted ? 'true' : 'false'}
                  onChange={(e) => setAutoArchiveDeleted(e.target.value === 'true')}
                >
                  <option value="true">🟢 Enabled (Restorable Vault)</option>
                  <option value="false">⚪ Disabled</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
              💾 Save Data Retention Policy
            </button>
          </form>

          {(retentionVault || []).length > 0 && (
            <div style={{ marginTop: 20, borderTop: '1px solid #e2e8f0', paddingTop: 16 }}>
              <h4 style={{ marginBottom: 10 }}>♻️ Recovery Vault ({(retentionVault || []).length} Archived Records)</h4>
              <div className="table-container">
                <table>
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th>Record ID</th>
                      <th>Customer / Label</th>
                      <th>Archived At</th>
                      <th>Retain Until</th>
                      <th>Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(retentionVault || []).slice(0, 12).map((v) => (
                      <tr key={v.archiveId}>
                        <td><span className="badge badge-reviewed">{v.category}</span></td>
                        <td><strong>{v.recordId}</strong></td>
                        <td>{v.label}</td>
                        <td>{v.archivedAt}</td>
                        <td>{v.retainUntil}</td>
                        <td>
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            onClick={() => restoreFromRetentionVault && restoreFromRetentionVault(v.archiveId)}
                          >
                            ♻️ Restore
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Active Session Security, Idle Auto-Lock & Anti-Hijacking Monitor */}
      <div className="card" style={{ borderTop: '3px solid #0284c7' }}>
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3>🔐 Session Security, Idle Auto-Lock &amp; Anti-Hijacking Monitor</h3>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Cryptographic session signatures, browser fingerprint binding, automatic inactivity timeout, and brute-force rate limiting
            </p>
          </div>
          <button
            type="button"
            className="btn btn-danger btn-sm"
            onClick={() => forceRotateAllSessions && forceRotateAllSessions()}
          >
            🔄 Rotate Signing Key
          </button>
        </div>
        <div className="card-body">
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(175px, 1fr))', gap: 12, padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 18, fontSize: '0.82rem' }}>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 700 }}>ACTIVE SESSION ID</div>
              <div style={{ fontWeight: 800, color: 'var(--primary)', fontFamily: 'monospace' }}>
                {activeSessionInfo?.sessionId || 'SESS-ACTIVE'}
              </div>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 700 }}>INTEGRITY SIGNATURE</div>
              <div style={{ fontWeight: 700, color: '#15803d', fontFamily: 'monospace' }}>
                🟢 {activeSessionInfo?.signature || 'Verified'}
              </div>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 700 }}>DEVICE FINGERPRINT</div>
              <div style={{ fontWeight: 700, color: '#0369a1', fontFamily: 'monospace' }}>
                FP-{activeSessionInfo?.deviceFp || 'BOUND'}
              </div>
            </div>
            <div>
              <div style={{ color: '#64748b', fontSize: '0.72rem', fontWeight: 700 }}>LAST ACTIVE</div>
              <div style={{ fontWeight: 700 }}>
                {activeSessionInfo?.lastActiveFormatted || 'Just now'}
              </div>
            </div>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (saveSessionSecurityConfig) {
                saveSessionSecurityConfig({
                  adminIdleMinutes: Number(adminIdleMin),
                  customerIdleMinutes: Number(custIdleMin),
                  maxSessionHours: Number(maxSessHours),
                  enforceTamperCheck: Boolean(tamperGuard),
                  enforceFingerprint: Boolean(tamperGuard)
                });
              }
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 16 }}>
              <div className="form-group">
                <label>Admin Idle Auto-Lock Timeout</label>
                <select className="form-control" value={adminIdleMin} onChange={(e) => setAdminIdleMin(Number(e.target.value))}>
                  <option value={5}>5 Minutes</option>
                  <option value={15}>15 Minutes (Recommended)</option>
                  <option value={30}>30 Minutes</option>
                  <option value={60}>60 Minutes (1 Hour)</option>
                  <option value={0}>Never (Disable Idle Lock)</option>
                </select>
              </div>
              <div className="form-group">
                <label>Customer Idle Timeout</label>
                <select className="form-control" value={custIdleMin} onChange={(e) => setCustIdleMin(Number(e.target.value))}>
                  <option value={15}>15 Minutes</option>
                  <option value={30}>30 Minutes (Recommended)</option>
                  <option value={60}>60 Minutes (1 Hour)</option>
                  <option value={0}>Never</option>
                </select>
              </div>
              <div className="form-group">
                <label>Max Session Lifetime</label>
                <select className="form-control" value={maxSessHours} onChange={(e) => setMaxSessHours(Number(e.target.value))}>
                  <option value={8}>8 Hours</option>
                  <option value={12}>12 Hours (Standard)</option>
                  <option value={24}>24 Hours</option>
                </select>
              </div>
              <div className="form-group">
                <label>Anti-Spoofing &amp; Fingerprint Guard</label>
                <select className="form-control" value={tamperGuard ? 'true' : 'false'} onChange={(e) => setTamperGuard(e.target.value === 'true')}>
                  <option value="true">🟢 Enabled (Block Role Spoofing)</option>
                  <option value="false">⚪ Disabled</option>
                </select>
              </div>
            </div>
            <button type="submit" className="btn btn-primary" style={{ marginTop: 12 }}>
              💾 Save Session Security Settings
            </button>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3>🛡️ System Audit History Log</h3>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Filter audit trail events, update verification status, or attach admin audit notes
            </p>
          </div>
          <span className="badge badge-info">{filteredAudit.length} Events</span>
        </div>
        <div className="card-body">
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
              {[
                { id: 'all', label: 'All Events' },
                { id: 'bookings', label: '📅 Bookings' },
                { id: 'payments', label: '💳 Payments' },
                { id: 'customers', label: '👥 Customers' },
                { id: 'security', label: '🔐 Security' }
              ].map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  className={`btn btn-sm ${auditCategory === cat.id ? 'btn-primary' : 'btn-outline'}`}
                  onClick={() => setAuditCategory(cat.id)}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <input
              type="text"
              className="form-control"
              style={{ maxWidth: 260 }}
              placeholder="🔎 Search audit log..."
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
            />
          </div>

          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Timestamp</th>
                  <th>Action</th>
                  <th>Ref ID</th>
                  <th>Actor</th>
                  <th>Details</th>
                  <th>Status / Note</th>
                </tr>
              </thead>
              <tbody>
                {filteredAudit.slice(0, 40).map((h) => (
                  <tr key={h.id}>
                    <td style={{ fontSize: '0.78rem', whiteSpace: 'nowrap' }}>{h.timestamp}</td>
                    <td><strong>{h.action}</strong></td>
                    <td><code>{h.refId}</code></td>
                    <td>{h.actor}</td>
                    <td style={{ fontSize: '0.82rem' }}>{h.details}</td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <select
                          className={`audit-status-select badge badge-${(h.status || 'success').toLowerCase()}`}
                          value={h.status || 'Success'}
                          onChange={(e) => updateAuditHistoryStatus(h.id, e.target.value)}
                        >
                          <option value="Success">🟢 Success</option>
                          <option value="Verified">🟢 Verified</option>
                          <option value="Confirmed">🟢 Confirmed</option>
                          <option value="Completed">🟣 Completed</option>
                          <option value="Pending">🟡 Pending</option>
                          <option value="Reviewed">🔵 Reviewed</option>
                          <option value="Resolved">🩵 Resolved</option>
                          <option value="Flagged">🔴 Flagged</option>
                          <option value="Warning">🔴 Warning</option>
                          <option value="Cancelled">🔴 Cancelled</option>
                          <option value="Archived">⚪ Archived</option>
                        </select>
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            setNoteModalItem(h);
                            setNoteText('');
                          }}
                          title="Append Admin Verification Note"
                        >
                          📝 Note
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* Audit Note Modal */}
      {noteModalItem && (
        <div className="modal-overlay open" onClick={() => setNoteModalItem(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📝 Add Audit Note — {noteModalItem.refId}</h3>
              <button className="modal-close" onClick={() => setNoteModalItem(null)}>✕</button>
            </div>
            <form onSubmit={handleSaveAuditNote}>
              <div className="modal-body">
                <p className="text-muted" style={{ fontSize: '0.84rem', marginBottom: 10 }}>
                  Event: <strong>{noteModalItem.action}</strong> ({noteModalItem.timestamp})
                </p>
                <div className="form-group">
                  <label>Admin Verification / Audit Note *</label>
                  <textarea
                    className="form-control"
                    rows={3}
                    placeholder="Enter verification note or remark..."
                    value={noteText}
                    onChange={(e) => setNoteText(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setNoteModalItem(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">💾 Append Note</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

window.MPRFacilitiesAndSettingsView = { FacilitiesAndSettingsView };
