import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatDateDisplay, formatPhilippinePhone } from '../../../services/utils.js';

export function CustomersView({ onViewReceipt }) {
  const {
    customers,
    reservations,
    toggleCustomerSuspension,
    updateCustomerDetails,
    deleteCustomerAccount,
    removeAllCustomerAccounts,
    verifyAdminPassword
  } = useResortData();

  const [search, setSearch] = useState('');
  const [profileCustomer, setProfileCustomer] = useState(null);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [deletingCustomer, setDeletingCustomer] = useState(null);
  const [cancelBookingsOnDelete, setCancelBookingsOnDelete] = useState(true);
  const [clearAllModalOpen, setClearAllModalOpen] = useState(false);

  // Admin Password Security state for Delete & Clear All
  const [adminPwInput, setAdminPwInput] = useState('');
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [adminPwError, setAdminPwError] = useState('');

  // Edit form fields
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editStatus, setEditStatus] = useState('Active Customer');

  const filtered = customers.filter((c) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (c.name && c.name.toLowerCase().includes(q)) ||
      (c.email && c.email.toLowerCase().includes(q)) ||
      (c.phone && c.phone.includes(q)) ||
      (c.id && c.id.toLowerCase().includes(q))
    );
  });

  const openEditModal = (c) => {
    setEditingCustomer(c);
    setEditName(c.name || '');
    setEditPhone(c.phone || '');
    setEditEmail(c.email || '');
    setEditAddress(c.address || 'Metro Manila / Rizal');
    setEditStatus(c.status || 'Active Customer');
  };

  const handleSaveEdit = (e) => {
    e.preventDefault();
    if (!editingCustomer) return;
    updateCustomerDetails(editingCustomer.id, {
      name: editName.trim(),
      phone: editPhone.trim(),
      email: editEmail.trim(),
      address: editAddress.trim(),
      status: editStatus
    });
    setEditingCustomer(null);
  };

  const openDeleteCustomerWithSecurity = (c) => {
    setDeletingCustomer(c);
    setCancelBookingsOnDelete(true);
    setAdminPwInput('');
    setShowAdminPw(false);
    setAdminPwError('');
  };

  const handleConfirmDelete = (e) => {
    if (e) e.preventDefault();
    if (!deletingCustomer) return;
    const check = verifyAdminPassword(adminPwInput, `Delete Customer Account (${deletingCustomer.name})`);
    if (!check.valid) {
      setAdminPwError(check.message);
      return;
    }
    deleteCustomerAccount(deletingCustomer.id, { cancelBookings: cancelBookingsOnDelete, cancelUpcoming: cancelBookingsOnDelete });
    setDeletingCustomer(null);
    setAdminPwInput('');
    setAdminPwError('');
  };

  const handleConfirmClearAll = (e) => {
    if (e) e.preventDefault();
    const check = verifyAdminPassword(adminPwInput, 'Clear All Customer Accounts');
    if (!check.valid) {
      setAdminPwError(check.message);
      return;
    }
    removeAllCustomerAccounts();
    setClearAllModalOpen(false);
    setAdminPwInput('');
    setAdminPwError('');
  };

  const handleExportCustomersJson = () => {
    const payload = {
      exportedAt: new Date().toISOString(),
      totalCustomers: customers.length,
      customers
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `MPRBMS_Customers_${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const getCustomerBookings = (c) => {
    if (!c) return [];
    return reservations.filter(
      (r) =>
        (c.userId && r.userId === c.userId) ||
        (c.email && r.email && r.email.toLowerCase() === c.email.toLowerCase()) ||
        (c.phone && r.phone === c.phone)
    );
  };

  return (
    <div className="card">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3>👥 Customer Directory & Account Management</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            View guest booking history, edit profile details, export records, or manage account access
          </p>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: 260 }}
            placeholder="🔎 Search customers..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" className="btn btn-outline btn-sm" onClick={handleExportCustomersJson}>
            ⬇️ Export JSON
          </button>
          {customers.length > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                setClearAllModalOpen(true);
                setAdminPwInput('');
                setShowAdminPw(false);
                setAdminPwError('');
              }}
            >
              🧹 Clear All
            </button>
          )}
        </div>
      </div>

      <div className="card-body">
        {filtered.length === 0 ? (
          <p className="text-muted" style={{ textAlign: 'center', padding: 24 }}>
            No customer records found. Customers are automatically registered when they create an account or submit a booking.
          </p>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Customer ID</th>
                  <th>Full Name</th>
                  <th>Contact Info</th>
                  <th>Address</th>
                  <th>Bookings</th>
                  <th>Total Spent</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => {
                  const isSuspended = c.status === 'Suspended / Blocked';
                  return (
                    <tr key={c.id}>
                      <td><strong>{c.id}</strong></td>
                      <td><strong>{c.name}</strong></td>
                      <td>
                        <div>{c.phone}</div>
                        <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{c.email}</div>
                      </td>
                      <td>{c.address || 'Metro Manila / Rizal'}</td>
                      <td>{c.totalBookings || 0}</td>
                      <td><strong style={{ color: '#059669' }}>{formatPHP(c.totalSpent || 0)}</strong></td>
                      <td>
                        <span className={`badge ${isSuspended ? 'badge-cancelled' : 'badge-confirmed'}`}>
                          {c.status || 'Active Customer'}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => setProfileCustomer(c)}
                            title="View Customer Profile & Bookings"
                          >
                            👤 Profile
                          </button>
                          <button
                            type="button"
                            className="btn btn-outline btn-sm"
                            onClick={() => openEditModal(c)}
                            title="Edit Customer Details"
                          >
                            ✏️ Edit
                          </button>
                          <button
                            type="button"
                            className={`btn btn-sm ${isSuspended ? 'btn-primary' : 'btn-outline'}`}
                            onClick={() => toggleCustomerSuspension(c.id)}
                          >
                            {isSuspended ? 'Reactivate' : 'Suspend'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => openDeleteCustomerWithSecurity(c)}
                            title="Delete Customer Account (Admin Password Required)"
                          >
                            🗑️
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Customer Profile Modal */}
      {profileCustomer && (
        <div className="modal-overlay open" onClick={() => setProfileCustomer(null)}>
          <div className="modal" style={{ maxWidth: 600 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>👤 Customer Dossier — {profileCustomer.name}</h3>
              <button className="modal-close" onClick={() => setProfileCustomer(null)}>✕</button>
            </div>
            <div className="modal-body" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, background: '#f8fafc', padding: 14, borderRadius: 12, border: '1px solid #e2e8f0', marginBottom: 16, fontSize: '0.86rem' }}>
                <div><strong>Customer ID:</strong> {profileCustomer.id}</div>
                <div><strong>Status:</strong> {profileCustomer.status || 'Active Customer'}</div>
                <div><strong>Mobile Phone:</strong> {profileCustomer.phone}</div>
                <div><strong>Email:</strong> {profileCustomer.email}</div>
                <div><strong>Address:</strong> {profileCustomer.address || 'Metro Manila / Rizal'}</div>
                <div><strong>Total Lifetime Spend:</strong> <span style={{ color: '#059669', fontWeight: 700 }}>{formatPHP(profileCustomer.totalSpent || 0)}</span></div>
              </div>

              <h4 style={{ fontSize: '0.95rem', marginBottom: 10 }}>📋 Associated Reservations ({getCustomerBookings(profileCustomer).length})</h4>
              {getCustomerBookings(profileCustomer).length === 0 ? (
                <p className="text-muted" style={{ fontSize: '0.84rem' }}>No reservations linked to this customer yet.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {getCustomerBookings(profileCustomer).map((r) => (
                    <div key={r.id} style={{ padding: 12, borderRadius: 10, border: '1px solid #cbd5e1', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <div>
                        <div style={{ fontWeight: 700 }}>{r.id} • {formatDateDisplay(r.date)}</div>
                        <div style={{ fontSize: '0.8rem', color: '#475569' }}>
                          Paid: {formatPHP(r.amountPaid)} • Balance: {formatPHP(r.balanceRemaining)}
                        </div>
                      </div>
                      <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                        <span className={`badge ${r.status === 'Confirmed' ? 'badge-confirmed' : r.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                          {r.status}
                        </span>
                        {onViewReceipt && (
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setProfileCustomer(null);
                              onViewReceipt(r);
                            }}
                          >
                            🧾 Receipt
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
            <div className="modal-footer" style={{ justifyContent: 'space-between' }}>
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={() => {
                  const target = profileCustomer;
                  setProfileCustomer(null);
                  openDeleteCustomerWithSecurity(target);
                }}
              >
                🗑️ Delete Account
              </button>
              <div style={{ display: 'flex', gap: 8 }}>
                <button className="btn btn-outline" onClick={() => setProfileCustomer(null)}>Close</button>
                <button
                  className="btn btn-primary"
                  onClick={() => {
                    const target = profileCustomer;
                    setProfileCustomer(null);
                    openEditModal(target);
                  }}
                >
                  ✏️ Edit Details
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Edit Customer Modal */}
      {editingCustomer && (
        <div className="modal-overlay open" onClick={() => setEditingCustomer(null)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>✏️ Edit Customer — {editingCustomer.id}</h3>
              <button className="modal-close" onClick={() => setEditingCustomer(null)}>✕</button>
            </div>
            <form onSubmit={handleSaveEdit}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Full Name *</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Mobile Phone *</label>
                  <input
                    type="tel"
                    className="form-control"
                    value={editPhone}
                    onChange={(e) => setEditPhone(formatPhilippinePhone(e.target.value))}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Email Address *</label>
                  <input
                    type="email"
                    className="form-control"
                    value={editEmail}
                    onChange={(e) => setEditEmail(e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>City / Address</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editAddress}
                    onChange={(e) => setEditAddress(e.target.value)}
                  />
                </div>
                <div className="form-group">
                  <label>Account Status</label>
                  <select
                    className="form-control"
                    value={editStatus}
                    onChange={(e) => setEditStatus(e.target.value)}
                  >
                    <option value="Active Customer">Active Customer</option>
                    <option value="VIP / Repeat Guest">VIP / Repeat Guest</option>
                    <option value="Suspended / Blocked">Suspended / Blocked</option>
                  </select>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setEditingCustomer(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">💾 Save Changes</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Customer Confirmation Modal (Admin Password Protected) */}
      {deletingCustomer && (
        <div className="modal-overlay open" onClick={() => setDeletingCustomer(null)}>
          <div className="modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🗑️ Delete Customer Profile</h3>
              <button className="modal-close" onClick={() => setDeletingCustomer(null)}>✕</button>
            </div>
            <form onSubmit={handleConfirmDelete}>
              <div className="modal-body">
                <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: 12, marginBottom: 12, fontSize: '0.86rem' }}>
                  <div><strong>Customer Name:</strong> {deletingCustomer.name}</div>
                  <div><strong>Contact:</strong> {deletingCustomer.email || 'N/A'} • {deletingCustomer.phone || 'N/A'}</div>
                  <div><strong>Lifetime Bookings:</strong> {deletingCustomer.totalBookings || 0} • <strong>Spent:</strong> {formatPHP(deletingCustomer.totalSpent || 0)}</div>
                </div>

                <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.84rem', cursor: 'pointer', background: '#fffbeb', padding: 10, borderRadius: 8, border: '1px solid #fde68a', marginBottom: 14 }}>
                  <input
                    type="checkbox"
                    checked={cancelBookingsOnDelete}
                    onChange={(e) => setCancelBookingsOnDelete(e.target.checked)}
                  />
                  <span>Automatically release & cancel any active upcoming reservations for this customer</span>
                </label>

                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: 14 }}>
                  <label style={{ color: '#991b1b', fontWeight: 700, fontSize: '0.82rem', display: 'block', marginBottom: 6 }}>
                    🔐 Enter Administrator Password to Authorize Deletion *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showAdminPw ? 'text' : 'password'}
                      className="form-control"
                      placeholder="Enter admin password to confirm..."
                      value={adminPwInput}
                      onChange={(e) => {
                        setAdminPwInput(e.target.value);
                        setAdminPwError('');
                      }}
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPw(!showAdminPw)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.85rem'
                      }}
                    >
                      {showAdminPw ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {adminPwError && (
                    <div style={{ color: '#dc2626', fontSize: '0.78rem', fontWeight: 700, marginTop: 6 }}>
                      ⚠️ {adminPwError}
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setDeletingCustomer(null)}>Cancel</button>
                <button type="submit" className="btn btn-danger">🔐 Authorize & Delete Account</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clear All Customers Confirmation Modal (Admin Password Protected) */}
      {clearAllModalOpen && (
        <div className="modal-overlay open" onClick={() => setClearAllModalOpen(false)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🧹 Clear All Customer Accounts</h3>
              <button className="modal-close" onClick={() => setClearAllModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleConfirmClearAll}>
              <div className="modal-body">
                <p style={{ fontSize: '0.88rem', color: '#991b1b', fontWeight: 600, marginBottom: 14 }}>
                  ⚠️ This will permanently remove all {customers.length} customer accounts from the directory (Primary Administrator account is protected).
                </p>

                <div style={{ background: '#fef2f2', border: '1px solid #fecaca', borderRadius: 10, padding: 14 }}>
                  <label style={{ color: '#991b1b', fontWeight: 700, fontSize: '0.82rem', display: 'block', marginBottom: 6 }}>
                    🔐 Enter Administrator Password to Authorize *
                  </label>
                  <div style={{ position: 'relative' }}>
                    <input
                      type={showAdminPw ? 'text' : 'password'}
                      className="form-control"
                      placeholder="Enter admin password to confirm..."
                      value={adminPwInput}
                      onChange={(e) => {
                        setAdminPwInput(e.target.value);
                        setAdminPwError('');
                      }}
                      autoFocus
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowAdminPw(!showAdminPw)}
                      style={{
                        position: 'absolute',
                        right: 10,
                        top: '50%',
                        transform: 'translateY(-50%)',
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        fontSize: '0.85rem'
                      }}
                    >
                      {showAdminPw ? '🙈' : '👁️'}
                    </button>
                  </div>
                  {adminPwError && (
                    <div style={{ color: '#dc2626', fontSize: '0.78rem', fontWeight: 700, marginTop: 6 }}>
                      ⚠️ {adminPwError}
                    </div>
                  )}
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setClearAllModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger">🔐 Authorize & Clear All</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

window.MPRCustomersView = { CustomersView };
