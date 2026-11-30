import React, { useState } from 'react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatDateDisplay, downloadReceiptHtmlFile } from '../../../services/utils.js';

export function MyReservationsView({ onStartBooking, onViewReceipt, onShowToast }) {
  const { currentUser } = useAuth();
  const { reservations, isDateBooked, rescheduleBooking, updateReservationStatus } = useResortData();

  const [lookupQuery, setLookupQuery] = useState('');
  const [rescheduleTarget, setRescheduleTarget] = useState(null);
  const [newDate, setNewDate] = useState('');
  const [cancelTarget, setCancelTarget] = useState(null);
  const [cancelReason, setCancelReason] = useState('Change of family schedule');

  const myBookings = reservations.filter((r) => {
    if (lookupQuery.trim()) {
      const q = lookupQuery.trim().toLowerCase();
      return (
        (r.id && r.id.toLowerCase().includes(q)) ||
        (r.phone && r.phone.includes(q)) ||
        (r.email && r.email.toLowerCase().includes(q)) ||
        (r.customerName && r.customerName.toLowerCase().includes(q))
      );
    }
    if (currentUser) {
      return (
        r.userId === currentUser.id ||
        (r.email && currentUser.email && r.email.toLowerCase() === currentUser.email.toLowerCase()) ||
        (currentUser.phone && r.phone === currentUser.phone)
      );
    }
    return true;
  });

  const handleConfirmReschedule = (e) => {
    e.preventDefault();
    if (!rescheduleTarget || !newDate) return;
    if (isDateBooked(newDate)) {
      if (onShowToast) onShowToast('That date is already booked. Please choose another available date.', '⚠️');
      return;
    }
    const res = rescheduleBooking(rescheduleTarget.id, newDate, 'Customer');
    if (res.success) {
      setRescheduleTarget(null);
      setNewDate('');
    } else if (onShowToast) {
      onShowToast(res.message || 'Could not reschedule booking.', '⚠️');
    }
  };

  const handleConfirmCancel = () => {
    if (!cancelTarget) return;
    updateReservationStatus(cancelTarget.id, 'Cancelled', cancelReason);
    setCancelTarget(null);
  };

  return (
    <div className="card">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3>🧾 My Resort Reservations</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            View your reservation status, download your official receipt, reschedule, or cancel an upcoming stay
          </p>
        </div>

        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="text"
            className="form-control"
            style={{ maxWidth: 260 }}
            placeholder="🔎 Filter by Ref ID or Phone..."
            value={lookupQuery}
            onChange={(e) => setLookupQuery(e.target.value)}
          />
          <button className="btn btn-primary btn-sm" onClick={onStartBooking}>
            ➕ Book Another Stay
          </button>
        </div>
      </div>

      <div className="card-body">
        {myBookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: '40px 20px' }}>
            <div style={{ fontSize: '2.6rem', marginBottom: 8 }}>🏝️</div>
            <h4>No reservations found</h4>
            <p className="text-muted" style={{ margin: '6px 0 18px', fontSize: '0.88rem' }}>
              Reserve your 12-hour exclusive day use at Michael’s Private Resort today!
            </p>
            <button className="btn btn-primary" onClick={onStartBooking}>
              📅 Check Available Dates
            </button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {myBookings.map((r) => (
              <div
                key={r.id}
                style={{
                  border: '1px solid var(--border)',
                  borderRadius: 14,
                  padding: 18,
                  background: '#f8fafc',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: 14
                }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 4 }}>
                    <strong style={{ fontSize: '1.05rem', color: 'var(--primary)' }}>{r.id}</strong>
                    <span className={`badge ${r.status === 'Confirmed' ? 'badge-confirmed' : r.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                      {r.status}
                    </span>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.95rem', color: '#0f172a' }}>
                    📅 {formatDateDisplay(r.date)} • 👥 {r.guests} Guests
                  </div>
                  <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 4 }}>
                    Guest: <strong>{r.customerName}</strong> ({r.phone}) • Paid:{' '}
                    <strong style={{ color: '#059669' }}>{formatPHP(r.amountPaid)}</strong> • Balance:{' '}
                    <strong>{formatPHP(r.balanceRemaining)}</strong>
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <button className="btn btn-outline btn-sm" onClick={() => onViewReceipt(r)}>
                    🧾 View Receipt
                  </button>
                  <button className="btn btn-outline btn-sm" onClick={() => downloadReceiptHtmlFile(r)}>
                    ⬇️ Download
                  </button>
                  {r.status !== 'Cancelled' && (
                    <>
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setRescheduleTarget(r);
                          setNewDate(r.date);
                        }}
                      >
                        📅 Reschedule
                      </button>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => setCancelTarget(r)}
                      >
                        ✕ Cancel
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Reschedule Modal */}
      {rescheduleTarget && (
        <div className="modal-overlay open" onClick={() => setRescheduleTarget(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>📅 Reschedule Booking ({rescheduleTarget.id})</h3>
              <button className="modal-close" onClick={() => setRescheduleTarget(null)}>✕</button>
            </div>
            <form onSubmit={handleConfirmReschedule}>
              <div className="modal-body">
                <p className="text-muted" style={{ fontSize: '0.86rem', marginBottom: 12 }}>
                  Current Reserved Date: <strong>{formatDateDisplay(rescheduleTarget.date)}</strong>
                </p>
                <div className="form-group">
                  <label>Select New Stay Date *</label>
                  <input
                    type="date"
                    className="form-control"
                    min={new Date().toISOString().split('T')[0]}
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-outline" onClick={() => setRescheduleTarget(null)}>
                  Close
                </button>
                <button type="submit" className="btn btn-primary">
                  ✅ Confirm New Date
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Cancel Modal */}
      {cancelTarget && (
        <div className="modal-overlay open" onClick={() => setCancelTarget(null)}>
          <div className="modal" style={{ maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>❌ Cancel Reservation ({cancelTarget.id})</h3>
              <button className="modal-close" onClick={() => setCancelTarget(null)}>✕</button>
            </div>
            <div className="modal-body">
              <p style={{ fontSize: '0.88rem', marginBottom: 12 }}>
                Are you sure you want to cancel your reservation for <strong>{formatDateDisplay(cancelTarget.date)}</strong>?
              </p>
              <div className="form-group">
                <label>Reason for Cancellation</label>
                <select
                  className="form-control"
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                >
                  <option value="Change of family schedule">Change of family schedule</option>
                  <option value="Weather / Travel concern">Weather / Travel concern</option>
                  <option value="Booking a different date">Booking a different date</option>
                  <option value="Personal emergency">Personal emergency</option>
                </select>
              </div>
            </div>
            <div className="modal-footer">
              <button className="btn btn-outline" onClick={() => setCancelTarget(null)}>
                Keep Booking
              </button>
              <button className="btn btn-danger" onClick={handleConfirmCancel}>
                ❌ Confirm Cancellation
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

window.MyReservationsView = MyReservationsView;
