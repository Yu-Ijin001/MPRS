import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatDateDisplay } from '../../../services/utils.js';

export function ReservationsView({ onSelectReservation, onOpenWalkIn }) {
  const { reservations, updateReservationStatus, deleteBooking, verifyAdminPassword } = useResortData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Confirmation modal state for Approve / Reject / Delete
  const [actionModal, setActionModal] = useState(null); // { type: 'approve'|'reject'|'delete', res: r }
  const [rejectReason, setRejectReason] = useState('Unverified GCash Reference Number');
  const [adminPwInput, setAdminPwInput] = useState('');
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [adminPwError, setAdminPwError] = useState('');

  const filtered = reservations.filter((r) => {
    const matchesStatus = statusFilter === 'all' || r.status.toLowerCase() === statusFilter.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      (r.id && r.id.toLowerCase().includes(q)) ||
      (r.customerName && r.customerName.toLowerCase().includes(q)) ||
      (r.phone && r.phone.includes(q)) ||
      (r.date && r.date.includes(q));
    return matchesStatus && matchesSearch;
  });

  const openActionModal = (type, res) => {
    setActionModal({ type, res });
    setAdminPwInput('');
    setShowAdminPw(false);
    setAdminPwError('');
  };

  const handleConfirmAction = (e) => {
    if (e) e.preventDefault();
    if (!actionModal) return;
    const { type, res } = actionModal;
    if (type === 'approve') {
      updateReservationStatus(res.id, 'Confirmed');
    } else if (type === 'reject') {
      updateReservationStatus(res.id, 'Cancelled', rejectReason);
    } else if (type === 'delete') {
      const check = verifyAdminPassword(adminPwInput, `Delete Reservation (${res.id})`);
      if (!check.valid) {
        setAdminPwError(check.message);
        return;
      }
      deleteBooking(res.id);
    }
    setActionModal(null);
  };

  return (
    <div className="card">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3>📋 Manage All Resort Reservations</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            Search, filter, approve GCash downpayments, or record walk-in bookings
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onOpenWalkIn}>
          ➕ New Walk-In Booking
        </button>
      </div>

      <div className="card-body">
        {/* Filters */}
        <div style={{ display: 'flex', gap: 12, marginBottom: 18, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: 320 }}
            placeholder="🔎 Search by Ref ID, Guest Name, or Phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />

          <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
            {['all', 'Confirmed', 'Pending', 'Completed', 'Cancelled'].map((st) => (
              <button
                key={st}
                type="button"
                className={`btn btn-sm ${statusFilter === st ? 'btn-primary' : 'btn-outline'}`}
                onClick={() => setStatusFilter(st)}
              >
                {st === 'all' ? 'All Bookings' : st}
              </button>
            ))}
          </div>
        </div>

        {/* Table */}
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Ref ID</th>
                <th>Customer</th>
                <th>Stay Date</th>
                <th>Guests</th>
                <th>Paid / Balance</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: 24 }} className="text-muted">
                    No matching reservations found.
                  </td>
                </tr>
              ) : (
                filtered.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.id}</strong></td>
                    <td>
                      <div style={{ fontWeight: 700 }}>{r.customerName}</div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{r.phone}</div>
                    </td>
                    <td>{formatDateDisplay(r.date)}</td>
                    <td>{r.guests} Pax</td>
                    <td>
                      <div style={{ color: '#059669', fontWeight: 700 }}>{formatPHP(r.amountPaid)}</div>
                      <div style={{ fontSize: '0.75rem', color: r.balanceRemaining > 0 ? '#d97706' : '#64748b' }}>
                        Bal: {formatPHP(r.balanceRemaining)}
                      </div>
                    </td>
                    <td>
                      <select
                        className={`admin-status-dropdown admin-res-status-${(r.status || 'pending').toLowerCase()}`}
                        value={r.status || 'Pending'}
                        onChange={(e) => updateReservationStatus(r.id, e.target.value)}
                      >
                        <option value="Confirmed">🟢 Confirmed</option>
                        <option value="Pending">🟡 Pending</option>
                        <option value="Cancelled">🔴 Cancelled</option>
                        <option value="Completed">🟣 Completed</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => onSelectReservation(r)}>
                          Details
                        </button>
                        {r.status === 'Pending' && (
                          <>
                            <button
                              className="btn btn-primary btn-sm"
                              onClick={() => openActionModal('approve', r)}
                              title="Verify & Confirm Reservation"
                            >
                              ✓ Approve
                            </button>
                            <button
                              className="btn btn-danger btn-sm"
                              onClick={() => openActionModal('reject', r)}
                              title="Reject / Cancel Reservation"
                            >
                              ✕ Reject
                            </button>
                          </>
                        )}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => openActionModal('delete', r)}
                          title="Delete Reservation Record (Admin Password Required)"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Confirmation Modal */}
      {actionModal && (
        <div className="modal-overlay open" onClick={() => setActionModal(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                {actionModal.type === 'approve' && '✅ Confirm Reservation Approval'}
                {actionModal.type === 'reject' && '❌ Reject / Cancel Reservation'}
                {actionModal.type === 'delete' && '🗑️ Delete Reservation Record'}
              </h3>
              <button className="modal-close" onClick={() => setActionModal(null)}>✕</button>
            </div>
            <form onSubmit={handleConfirmAction}>
              <div className="modal-body">
                <div style={{ background: '#f8fafc', padding: 12, borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 12, fontSize: '0.86rem' }}>
                  <div><strong>Booking Ref:</strong> {actionModal.res.id}</div>
                  <div><strong>Customer:</strong> {actionModal.res.customerName} ({actionModal.res.phone})</div>
                  <div><strong>Date:</strong> {formatDateDisplay(actionModal.res.date)}</div>
                  <div><strong>Amount Paid:</strong> {formatPHP(actionModal.res.amountPaid)}</div>
                </div>

                {actionModal.type === 'approve' && (
                  <p className="text-muted" style={{ fontSize: '0.86rem' }}>
                    Approving this reservation will lock <strong>{formatDateDisplay(actionModal.res.date)}</strong> on the calendar and dispatch an automated SMS confirmation to the guest.
                  </p>
                )}

                {actionModal.type === 'reject' && (
                  <div className="form-group">
                    <label>Reason for Rejection / Cancellation *</label>
                    <select
                      className="form-control"
                      value={rejectReason}
                      onChange={(e) => setRejectReason(e.target.value)}
                    >
                      <option value="Unverified GCash Reference Number">Unverified GCash Reference Number</option>
                      <option value="Blurred or Invalid Payment Proof">Blurred or Invalid Payment Proof</option>
                      <option value="Customer Requested Cancellation">Customer Requested Cancellation</option>
                      <option value="Date Conflict / Maintenance">Date Conflict / Maintenance</option>
                    </select>
                  </div>
                )}

                {actionModal.type === 'delete' && (
                  <>
                    <p style={{ color: '#b91c1c', fontSize: '0.84rem', fontWeight: 600, marginBottom: 12 }}>
                      ⚠️ Permanently removing {actionModal.res.id} will delete the booking and its payment record.
                    </p>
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
                  </>
                )}
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setActionModal(null)}>Cancel</button>
                <button
                  type="submit"
                  className={`btn ${actionModal.type === 'approve' ? 'btn-primary' : 'btn-danger'}`}
                >
                  {actionModal.type === 'approve' ? '✅ Confirm Approval' : actionModal.type === 'reject' ? '❌ Confirm Rejection' : '🔐 Authorize & Delete'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

window.MPRReservationsView = { ReservationsView };
