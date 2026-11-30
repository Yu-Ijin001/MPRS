import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatDateDisplay } from '../../../services/utils.js';

export function ReservationDetailModal({ reservation, onClose, onViewReceipt, onOpenLightbox }) {
  const { updateReservationStatus, collectCashBalance, rescheduleBooking, isDateBooked } = useResortData();
  const [showRejectPrompt, setShowRejectPrompt] = useState(false);
  const [rejectReason, setRejectReason] = useState('Unverified GCash Reference Number');
  const [showRescheduleForm, setShowRescheduleForm] = useState(false);
  const [newRescheduleDate, setNewRescheduleDate] = useState('');
  const [rescheduleError, setRescheduleError] = useState('');

  if (!reservation) return null;
  const r = reservation;

  const handleConfirmReject = () => {
    updateReservationStatus(r.id, 'Cancelled', rejectReason);
    setShowRejectPrompt(false);
    onClose();
  };

  const handleAdminReschedule = (e) => {
    e.preventDefault();
    setRescheduleError('');
    if (!newRescheduleDate) return;
    if (isDateBooked(newRescheduleDate)) {
      setRescheduleError('Selected date is already booked.');
      return;
    }
    const res = rescheduleBooking(r.id, newRescheduleDate, 'Admin');
    if (res.success) {
      setShowRescheduleForm(false);
      onClose();
    } else {
      setRescheduleError(res.message || 'Could not reschedule.');
    }
  };

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>📋 Reservation Details — {r.id}</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body" style={{ maxHeight: '72vh', overflowY: 'auto' }}>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14, marginBottom: 16 }}>
            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Guest Information</div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 4 }}>{r.customerName}</div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>📞 {r.phone}</div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>✉️ {r.email}</div>
            </div>

            <div style={{ background: '#f8fafc', padding: 14, borderRadius: 10, border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.75rem', color: '#64748b', textTransform: 'uppercase', fontWeight: 700 }}>Stay Schedule</div>
              <div style={{ fontWeight: 800, fontSize: '1.05rem', marginTop: 4, color: 'var(--primary)' }}>
                {formatDateDisplay(r.date)}
              </div>
              <div style={{ fontSize: '0.85rem', color: '#475569' }}>👥 {r.guests} Guests • 12-Hour Day Use (8:00 AM – 8:00 PM)</div>
              <div style={{ marginTop: 6 }}>
                <span className={`badge ${r.status === 'Confirmed' ? 'badge-confirmed' : r.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                  {r.status}
                </span>
              </div>
            </div>
          </div>

          <div style={{ background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: 10, padding: 14, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span>Total Package Price:</span>
              <strong>{formatPHP(r.totalAmount)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span>Amount Paid ({r.paymentMethod}):</span>
              <strong style={{ color: '#059669' }}>{formatPHP(r.amountPaid)}</strong>
            </div>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 6 }}>
              <span>Balance Remaining:</span>
              <strong style={{ color: r.balanceRemaining > 0 ? '#d97706' : '#059669' }}>
                {formatPHP(r.balanceRemaining)}
              </strong>
            </div>
            {r.gcashRefNumber && (
              <div style={{ fontSize: '0.82rem', color: '#166534', marginTop: 6, paddingTop: 6, borderTop: '1px dashed #86efac' }}>
                GCash Reference No: <strong><code>{r.gcashRefNumber}</code></strong> • Valid ID: <strong>{r.validIdType || 'Provided'}</strong>
              </div>
            )}
          </div>

          {/* Verification Documents (GCash Screenshot & Valid ID Photo) */}
          {(r.proofOfPaymentData || r.validIdData) && (
            <div style={{ background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 12, padding: 14, marginBottom: 16 }}>
              <div style={{ fontSize: '0.78rem', fontWeight: 800, color: '#0f172a', textTransform: 'uppercase', marginBottom: 10 }}>
                🔍 Uploaded Verification Documents (Click to Zoom)
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
                {r.proofOfPaymentData && (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>GCash Payment Proof</div>
                    <img
                      src={r.proofOfPaymentData}
                      alt="GCash Proof"
                      style={{ maxHeight: 130, borderRadius: 8, border: '1px solid #94a3b8', cursor: 'pointer' }}
                      onClick={() =>
                        onOpenLightbox &&
                        onOpenLightbox([{ img: r.proofOfPaymentData, title: `GCash Proof — ${r.id}`, sub: `Ref: ${r.gcashRefNumber || 'N/A'}` }], 0)
                      }
                    />
                  </div>
                )}
                {r.validIdData && (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.76rem', fontWeight: 700, marginBottom: 4 }}>
                      Valid ID ({r.validIdType || 'Government ID'})
                    </div>
                    <img
                      src={r.validIdData}
                      alt="Valid ID"
                      style={{ maxHeight: 130, borderRadius: 8, border: '1px solid #94a3b8', cursor: 'pointer' }}
                      onClick={() =>
                        onOpenLightbox &&
                        onOpenLightbox([{ img: r.validIdData, title: `Valid ID — ${r.customerName}`, sub: r.validIdType }], 0)
                      }
                    />
                  </div>
                )}
              </div>
            </div>
          )}

          {r.notes && (
            <div style={{ fontSize: '0.85rem', color: '#475569', background: '#f8fafc', padding: 12, borderRadius: 8, marginBottom: 12 }}>
              <strong>Special Notes:</strong> {r.notes}
            </div>
          )}

          {/* Optional Reschedule Form */}
          {showRescheduleForm && (
            <form onSubmit={handleAdminReschedule} style={{ background: '#eff6ff', border: '1px solid #bfdbfe', padding: 14, borderRadius: 10, marginTop: 10 }}>
              <h4 style={{ fontSize: '0.9rem', color: '#1e40af', marginBottom: 8 }}>📅 Reschedule Reservation Date</h4>
              {rescheduleError && <div style={{ color: '#dc2626', fontSize: '0.8rem', marginBottom: 6 }}>{rescheduleError}</div>}
              <div style={{ display: 'flex', gap: 8 }}>
                <input
                  type="date"
                  className="form-control"
                  min={new Date().toISOString().split('T')[0]}
                  value={newRescheduleDate}
                  onChange={(e) => setNewRescheduleDate(e.target.value)}
                  required
                />
                <button type="submit" className="btn btn-primary btn-sm">Save Date</button>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowRescheduleForm(false)}>Cancel</button>
              </div>
            </form>
          )}

          {/* Optional Reject Prompt */}
          {showRejectPrompt && (
            <div style={{ background: '#fef2f2', border: '1px solid #fecaca', padding: 14, borderRadius: 10, marginTop: 10 }}>
              <h4 style={{ fontSize: '0.9rem', color: '#991b1b', marginBottom: 8 }}>❌ Select Rejection / Cancellation Reason</h4>
              <select
                className="form-control"
                style={{ marginBottom: 10 }}
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
              >
                <option value="Unverified GCash Reference Number">Unverified GCash Reference Number</option>
                <option value="Blurred or Unclear Payment Screenshot">Blurred or Unclear Payment Screenshot</option>
                <option value="Insufficient Downpayment Amount">Insufficient Downpayment Amount</option>
                <option value="Customer Requested Cancellation">Customer Requested Cancellation</option>
                <option value="Emergency Facility Maintenance">Emergency Facility Maintenance</option>
              </select>
              <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                <button type="button" className="btn btn-outline btn-sm" onClick={() => setShowRejectPrompt(false)}>Back</button>
                <button type="button" className="btn btn-danger btn-sm" onClick={handleConfirmReject}>Confirm Cancellation</button>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer" style={{ flexWrap: 'wrap', gap: 8 }}>
          <button className="btn btn-outline btn-sm" onClick={() => onViewReceipt(r)}>
            🧾 View Receipt
          </button>

          {r.status !== 'Cancelled' && (
            <button
              className="btn btn-outline btn-sm"
              onClick={() => {
                setShowRescheduleForm(!showRescheduleForm);
                setShowRejectPrompt(false);
              }}
            >
              📅 Reschedule
            </button>
          )}

          {r.status === 'Pending' && (
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                updateReservationStatus(r.id, 'Confirmed');
                onClose();
              }}
            >
              ✅ Approve & Confirm
            </button>
          )}

          {r.balanceRemaining > 0 && r.status !== 'Cancelled' && (
            <button
              className="btn btn-accent btn-sm"
              onClick={() => {
                collectCashBalance(r.id, r.balanceRemaining);
                onClose();
              }}
            >
              💵 Collect Balance ({formatPHP(r.balanceRemaining)})
            </button>
          )}

          {r.status !== 'Cancelled' && (
            <button
              className="btn btn-danger btn-sm"
              onClick={() => {
                setShowRejectPrompt(!showRejectPrompt);
                setShowRescheduleForm(false);
              }}
            >
              ❌ Reject / Cancel
            </button>
          )}

          <button className="btn btn-outline btn-sm" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

window.MPRReservationDetailModal = { ReservationDetailModal };
