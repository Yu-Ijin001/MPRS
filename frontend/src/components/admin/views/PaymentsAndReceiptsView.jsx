import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatDateDisplay, downloadReceiptHtmlFile } from '../../../services/utils.js';

export function PaymentsAndReceiptsView({ mode = 'payments', onViewReceipt }) {
  const {
    reservations,
    collectCashBalance,
    updatePaymentStatus,
    deleteBooking,
    removeAllPaymentsAndReservations,
    refreshLivePayments,
    verifyAdminPassword
  } = useResortData();

  const getPayStatusClass = (status) => {
    const s = (status || '').toLowerCase().trim();
    if (s === 'unpaid') return 'unpaid';
    if (s.includes('refund') || s.includes('cancel')) return 'refunded';
    if (s.includes('partial')) return 'partially';
    if (s === 'paid' || s.includes('full') || s === 'paid (full)') return 'paid';
    if (s.includes('pending')) return 'pending';
    return 'pending';
  };

  const [search, setSearch] = useState('');
  const [collectTarget, setCollectTarget] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [clearAllOpen, setClearAllOpen] = useState(false);

  // Admin Password Security state
  const [adminPwInput, setAdminPwInput] = useState('');
  const [showAdminPw, setShowAdminPw] = useState(false);
  const [adminPwError, setAdminPwError] = useState('');

  const activeBookings = reservations.filter((r) => {
    const q = search.trim().toLowerCase();
    return (
      !q ||
      (r.id && r.id.toLowerCase().includes(q)) ||
      (r.customerName && r.customerName.toLowerCase().includes(q)) ||
      (r.gcashRefNumber && r.gcashRefNumber.toLowerCase().includes(q)) ||
      (r.receiptNo && r.receiptNo.toLowerCase().includes(q))
    );
  });

  const handleConfirmDeleteSingle = (e) => {
    if (e) e.preventDefault();
    if (!deleteTarget) return;
    const check = verifyAdminPassword(adminPwInput, `Delete Payment Record (${deleteTarget.id})`);
    if (!check.valid) {
      setAdminPwError(check.message);
      return;
    }
    deleteBooking(deleteTarget.id);
    setDeleteTarget(null);
    setAdminPwInput('');
    setAdminPwError('');
  };

  const handleConfirmClearAll = (e) => {
    if (e) e.preventDefault();
    const check = verifyAdminPassword(adminPwInput, 'Clear All Payment & Receipt Records');
    if (!check.valid) {
      setAdminPwError(check.message);
      return;
    }
    removeAllPaymentsAndReservations();
    setClearAllOpen(false);
    setAdminPwInput('');
    setAdminPwError('');
  };

  return (
    <div className="card">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3>{mode === 'receipts' ? '🧾 Official Digital Receipts Registry' : '💳 Payment Transactions & Balance Collection'}</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            {mode === 'receipts'
              ? 'View, print, or download standalone HTML digital receipts with QR verification codes'
              : 'Verify GCash reference numbers and collect remaining check-in cash balances'}
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: 240 }}
            placeholder="🔎 Search Ref, Guest, GCash..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
          <button type="button" className="btn btn-outline btn-sm" onClick={refreshLivePayments}>
            🔄 Refresh Live Data
          </button>
          {reservations.length > 0 && (
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={() => {
                setClearAllOpen(true);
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
        <div className="table-container">
          <table>
            <thead>
              <tr>
                <th>Receipt / Ref</th>
                <th>Guest</th>
                <th>Stay Date</th>
                <th>Method / GCash Ref</th>
                <th>Amount Paid</th>
                <th>Remaining Balance</th>
                <th>Payment Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {activeBookings.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: 24 }} className="text-muted">
                    No payment records found.
                  </td>
                </tr>
              ) : (
                activeBookings.map((r) => {
                  const currentPayStatus = r.paymentStatus || (r.balanceRemaining === 0 ? 'Paid' : 'Pending Balance');
                  return (
                  <tr key={r.id}>
                    <td>
                      <div style={{ fontWeight: 700, color: 'var(--primary)' }}>
                        {r.receiptNo || `RCPT-${String(r.id).split('-').pop()}`}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: '#64748b' }}>{r.id}</div>
                    </td>
                    <td>
                      <strong>{r.customerName}</strong>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{r.phone}</div>
                    </td>
                    <td>{formatDateDisplay(r.date)}</td>
                    <td>
                      <div>{r.paymentMethod}</div>
                      {r.gcashRefNumber && (
                        <div style={{ fontSize: '0.74rem', color: '#1d4ed8' }}>
                          Ref: <code>{r.gcashRefNumber}</code>
                        </div>
                      )}
                    </td>
                    <td style={{ color: '#059669', fontWeight: 700 }}>{formatPHP(r.amountPaid)}</td>
                    <td>
                      <span
                        className={`badge ${r.balanceRemaining === 0 ? 'badge-confirmed' : 'badge-pending'}`}
                      >
                        {r.balanceRemaining === 0 ? 'Fully Paid' : formatPHP(r.balanceRemaining)}
                      </span>
                    </td>
                    <td>
                      <select
                        className={`admin-status-dropdown admin-pay-status-${getPayStatusClass(currentPayStatus)}`}
                        value={
                          currentPayStatus.toLowerCase().includes('refund')
                            ? 'Refunded'
                            : currentPayStatus.toLowerCase().includes('unpaid')
                            ? 'Unpaid'
                            : currentPayStatus.toLowerCase().includes('partial')
                            ? 'Partially Paid'
                            : currentPayStatus === 'Paid' || r.balanceRemaining === 0
                            ? 'Paid'
                            : 'Pending Balance'
                        }
                        onChange={(e) => updatePaymentStatus && updatePaymentStatus(r.id, e.target.value)}
                      >
                        <option value="Paid">🟢 Paid (Full)</option>
                        <option value="Pending Balance">🟡 Pending Balance</option>
                        <option value="Partially Paid">🔵 Partially Paid</option>
                        <option value="Refunded">🔴 Refunded</option>
                        <option value="Unpaid">⚪ Unpaid</option>
                      </select>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        <button className="btn btn-outline btn-sm" onClick={() => onViewReceipt(r)}>
                          🧾 Receipt
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => downloadReceiptHtmlFile(r)}
                          title="Download Standalone Official Receipt (.HTML)"
                        >
                          ⬇️ Download
                        </button>
                        {r.balanceRemaining > 0 && r.status !== 'Cancelled' && (
                          <button
                            className="btn btn-accent btn-sm"
                            onClick={() => setCollectTarget(r)}
                          >
                            💵 Collect Cash
                          </button>
                        )}
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setDeleteTarget(r);
                            setAdminPwInput('');
                            setShowAdminPw(false);
                            setAdminPwError('');
                          }}
                          title="Delete Payment & Booking Record (Admin Password Required)"
                        >
                          🗑️
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Collect Cash Confirmation Modal */}
      {collectTarget && (
        <div className="modal-overlay open" onClick={() => setCollectTarget(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>💵 Collect Remaining Check-In Balance</h3>
              <button className="modal-close" onClick={() => setCollectTarget(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 12 }}>
                Confirm cash collection upon guest check-in:
              </p>
              <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 12, padding: 14, fontSize: '0.88rem', display: 'flex', flexDirection: 'column', gap: 6 }}>
                <div><strong>Booking Ref:</strong> {collectTarget.id}</div>
                <div><strong>Guest Name:</strong> {collectTarget.customerName}</div>
                <div><strong>Total Package Rate:</strong> {formatPHP(collectTarget.totalAmount)}</div>
                <div><strong>Previously Paid:</strong> {formatPHP(collectTarget.amountPaid)}</div>
                <div style={{ fontSize: '1rem', color: '#059669', fontWeight: 800, marginTop: 4 }}>
                  Cash Amount to Collect Now: {formatPHP(collectTarget.balanceRemaining)}
                </div>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setCollectTarget(null)}>Cancel</button>
              <button
                className="btn btn-accent"
                onClick={() => {
                  collectCashBalance(collectTarget.id, collectTarget.balanceRemaining);
                  setCollectTarget(null);
                }}
              >
                ✅ Mark {formatPHP(collectTarget.balanceRemaining)} Collected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Single Payment Confirmation Modal (Admin Password Protected) */}
      {deleteTarget && (
        <div className="modal-overlay open" onClick={() => setDeleteTarget(null)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🗑️ Remove Payment Record</h3>
              <button className="modal-close" onClick={() => setDeleteTarget(null)}>✕</button>
            </div>
            <form onSubmit={handleConfirmDeleteSingle}>
              <div className="modal-body">
                <p style={{ fontSize: '0.88rem', marginBottom: 12 }}>
                  Remove payment and reservation record <strong>{deleteTarget.id}</strong> for <strong>{deleteTarget.customerName}</strong>?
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
                <button type="button" className="btn btn-outline" onClick={() => setDeleteTarget(null)}>Cancel</button>
                <button type="submit" className="btn btn-danger">🔐 Authorize & Remove</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Clear All Payments Confirmation Modal (Admin Password Protected) */}
      {clearAllOpen && (
        <div className="modal-overlay open" onClick={() => setClearAllOpen(false)}>
          <div className="modal" style={{ maxWidth: 460 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>🧹 Clear All Payment & Receipt Records</h3>
              <button className="modal-close" onClick={() => setClearAllOpen(false)}>✕</button>
            </div>
            <form onSubmit={handleConfirmClearAll}>
              <div className="modal-body">
                <p style={{ color: '#991b1b', fontWeight: 600, fontSize: '0.88rem', marginBottom: 14 }}>
                  ⚠️ This will clear all payment transactions, digital receipts, and reservation records from the portal.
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
                <button type="button" className="btn btn-outline" onClick={() => setClearAllOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-danger">🔐 Authorize & Clear All</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

window.MPRPaymentsAndReceiptsView = { PaymentsAndReceiptsView };
