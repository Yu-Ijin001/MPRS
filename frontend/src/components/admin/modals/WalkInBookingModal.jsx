import React, { useState, useEffect } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatPhilippinePhone, isValidPhilippinePhone } from '../../../services/utils.js';

export function WalkInBookingModal({ isOpen, initialDate, onClose, onShowToast }) {
  const { customers, isDateBooked, isDatePending, addBooking, refreshLivePayments } = useResortData();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [date, setDate] = useState(initialDate || '');
  const [guests, setGuests] = useState(15);
  const [paymentType, setPaymentType] = useState('downpayment');
  const [paymentMethod, setPaymentMethod] = useState('Cash');
  const [gcashRefNumber, setGcashRefNumber] = useState('');
  const [notes, setNotes] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [dateAvailStatus, setDateAvailStatus] = useState(null);

  const packagePrice = 5500;
  const downpaymentAmount = 1000;

  useEffect(() => {
    if (initialDate) {
      setDate(initialDate);
    } else if (isOpen && !date) {
      const now = new Date();
      const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
      setDate(todayStr);
    }
  }, [initialDate, isOpen]);

  useEffect(() => {
    if (!isOpen || !date) {
      setDateAvailStatus(null);
      return;
    }
    if (isDateBooked(date) || isDatePending(date)) {
      setDateAvailStatus({ available: false, text: '🔴 Date Unavailable: Already booked or pending verification.' });
      return;
    }
    setDateAvailStatus({ available: true, text: '🟢 Date Available (8:00 AM – 8:00 PM Exclusive 12-Hour Session)' });

    if (window.MPRApi && typeof window.MPRApi.checkDateAvailable === 'function') {
      window.MPRApi.checkDateAvailable(date).then((res) => {
        if (res && res.ok && res.data && res.data.available === false) {
          setDateAvailStatus({
            available: false,
            text: `🔴 Database Conflict: ${date} is already booked in TiDB Cloud (${res.data.bookingRef || 'Reserved'}).`
          });
        }
      }).catch(() => {});
    }
  }, [date, isOpen, isDateBooked, isDatePending]);

  if (!isOpen) return null;

  const handleSelectExistingCustomer = (val) => {
    if (!val) {
      setSelectedUserId('');
      setCustomerName('');
      setPhone('');
      setEmail('');
      return;
    }
    const found = (customers || []).find((c) => (c.id || c.customerRef) === val);
    if (found) {
      setSelectedUserId(found.userId || found.id || '');
      setCustomerName(found.name || '');
      setPhone(found.phone || '');
      const cleanMail = found.email && !found.email.includes('@guest.michaelsresort.com') && found.email !== 'walkin@guest.com'
        ? found.email
        : '';
      setEmail(cleanMail);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!customerName.trim() || !phone.trim() || !date) {
      setErrorMsg('Customer name, phone number, and reservation date are required.');
      return;
    }
    if (!isValidPhilippinePhone(phone)) {
      setErrorMsg('Please enter a valid PH mobile number (09XXXXXXXXX or +639XXXXXXXXX).');
      return;
    }
    if (isDateBooked(date) || isDatePending(date) || (dateAvailStatus && !dateAvailStatus.available)) {
      setErrorMsg('That date is already booked or pending verification.');
      return;
    }

    const isFull = paymentType === 'full';
    const amountPaid = isFull ? packagePrice : downpaymentAmount;
    const balance = isFull ? 0 : packagePrice - downpaymentAmount;
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    const formattedPhone = formatPhilippinePhone(phone);
    const cleanDigits = formattedPhone.replace(/\D/g, '') || String(rand);

    const created = addBooking({
      id: `MPR-${year}-${rand}`,
      receiptId: `RCPT-${year}-${rand}`,
      userId: selectedUserId || `USR-WALKIN-${year}-${rand}`,
      customerName: customerName.trim(),
      phone: formattedPhone,
      email: email.trim() || `walkin.${cleanDigits}@guest.michaelsresort.com`,
      date,
      timeSlot: '8:00 AM – 8:00 PM (12 Hours)',
      guests: Number(guests) || 15,
      totalAmount: packagePrice,
      amountPaid,
      balance,
      paymentType: isFull ? 'full' : 'downpayment',
      paymentMethod,
      paymentStatus: isFull ? 'Paid' : 'Pending Balance',
      status: 'Confirmed',
      gcashRefNumber: paymentMethod === 'GCash' ? (gcashRefNumber.trim() || `GC-${Date.now()}`) : `CASH-${year}-${rand}`,
      notes: notes.trim() || 'Direct Staff / Walk-in booking'
    });

    if (created && onShowToast) {
      onShowToast(`Walk-in reservation ${created.id} confirmed & synced to database!`, '✅');
    }
    setSelectedUserId('');
    setCustomerName('');
    setPhone('');
    setEmail('');
    setGcashRefNumber('');
    setNotes('');
    onClose();
  };

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 520 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>➕ Add Walk-In / Phone Reservation</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {errorMsg && (
              <div
                style={{
                  background: '#fef2f2',
                  border: '1px solid #fecaca',
                  color: '#b91c1c',
                  padding: '10px 12px',
                  borderRadius: 8,
                  fontSize: '0.82rem',
                  marginBottom: 12,
                  fontWeight: 600
                }}
              >
                ⚠️ {errorMsg}
              </div>
            )}

            <div style={{ background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 10, padding: '10px 12px', marginBottom: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                <label style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--primary)', margin: 0 }}>
                  🔎 Select Registered Customer from Database (Optional)
                </label>
                <button
                  type="button"
                  className="btn btn-outline btn-sm"
                  style={{ padding: '2px 8px', fontSize: '0.72rem' }}
                  onClick={() => refreshLivePayments && refreshLivePayments()}
                >
                  🔄 Sync DB
                </button>
              </div>
              <select
                className="form-control"
                onChange={(e) => handleSelectExistingCustomer(e.target.value)}
                defaultValue=""
              >
                <option value="">— New Walk-in Guest (Enter details manually) —</option>
                {(customers || []).map((c) => (
                  <option key={c.id || c.customerRef} value={c.id || c.customerRef}>
                    {c.name} — {c.phone}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label>Customer Full Name *</label>
              <input
                type="text"
                className="form-control"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                placeholder="e.g. Maria Santos"
                required
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>PH Mobile Number *</label>
                <input
                  type="tel"
                  className="form-control"
                  value={phone}
                  onChange={(e) => setPhone(formatPhilippinePhone(e.target.value))}
                  placeholder="09171234567"
                  required
                />
              </div>

              <div className="form-group">
                <label>Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="guest@gmail.com"
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>Reserved Stay Date *</label>
                <input
                  type="date"
                  className="form-control"
                  min={new Date().toISOString().split('T')[0]}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
                {dateAvailStatus && (
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, marginTop: 4, color: dateAvailStatus.available ? '#15803d' : '#dc2626' }}>
                    {dateAvailStatus.text}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label>Guests (Max 30 Pax) *</label>
                <input
                  type="number"
                  min={1}
                  max={30}
                  className="form-control"
                  value={guests}
                  onChange={(e) => setGuests(e.target.value)}
                  required
                />
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div className="form-group">
                <label>Payment Amount Collected *</label>
                <select
                  className="form-control"
                  value={paymentType}
                  onChange={(e) => setPaymentType(e.target.value)}
                >
                  <option value="downpayment">
                    ₱1,500 Downpayment (₱4,000 Balance)
                  </option>
                  <option value="full">₱5,500 Full Payment (₱0 Balance)</option>
                </select>
              </div>

              <div className="form-group">
                <label>Payment Method *</label>
                <select
                  className="form-control"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                >
                  <option value="Cash">Cash at Frontdesk</option>
                  <option value="GCash">GCash Transfer</option>
                </select>
              </div>
            </div>

            {paymentMethod === 'GCash' && (
              <div className="form-group">
                <label>GCash Reference Number</label>
                <input
                  type="text"
                  className="form-control"
                  value={gcashRefNumber}
                  onChange={(e) => setGcashRefNumber(e.target.value)}
                  placeholder="Enter 13-digit GCash Ref No. (optional)"
                />
              </div>
            )}

            <div className="form-group">
              <label>Admin Notes (Optional)</label>
              <textarea
                className="form-control"
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Walk-in guest notes..."
              />
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn btn-outline" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              ✅ Confirm & Save Walk-In Booking
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

window.WalkInBookingModal = WalkInBookingModal;
