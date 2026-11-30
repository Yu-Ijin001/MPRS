import React, { useState } from 'react';
import { formatPHP, formatDateDisplay, resolveAssetPath } from '../../services/utils.js';

export function FAQsModal({ isOpen, onClose, onBookNow }) {
  if (!isOpen) return null;

  const faqs = [
    {
      q: 'What is the check-in and check-out time?',
      a: 'Standard 12-hour exclusive day use: Check-in is at 8:00 AM and Check-out is at 8:00 PM (strictly day-use only, no overnight stays).'
    },
    {
      q: 'How much is the 12-Hour Exclusive Day-Use Package?',
      a: 'The all-inclusive package rate is ₱5,500 for up to 30 guests. Only one group is booked per day for 100% privacy.'
    },
    {
      q: 'How much downpayment is required to reserve a date?',
      a: 'A ₱1,500 downpayment via GCash is required to block and reserve your chosen date. The remaining ₱4,000 balance can be paid upon check-in.'
    },
    {
      q: 'Are we allowed to bring our own food and drinks?',
      a: 'Yes! There is NO corkage fee for bringing food, drinks, or using the outdoor charcoal grill, gas stove, refrigerator, and hot & cold water dispenser.'
    },
    {
      q: 'Can we reschedule our booking if there is an emergency?',
      a: 'Yes, confirmed reservations can be rescheduled to another available date subject to availability.'
    },
    {
      q: 'Where is Michael’s Private Resort located?',
      a: 'We are located at Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City — easily accessible via Waze and Google Maps.'
    }
  ];

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 640 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>❓ Frequently Asked Questions (FAQs)</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ maxHeight: '68vh', overflowY: 'auto' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {faqs.map((item, idx) => (
              <div
                key={idx}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 12,
                  padding: '14px 16px'
                }}
              >
                <div style={{ fontWeight: 700, color: '#0f172a', marginBottom: 6, fontSize: '0.95rem' }}>
                  Q{idx + 1}: {item.q}
                </div>
                <div style={{ fontSize: '0.88rem', color: '#475569', lineHeight: 1.5 }}>
                  {item.a}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Close</button>
          {onBookNow && (
            <button
              className="btn btn-primary"
              onClick={() => {
                onClose();
                onBookNow();
              }}
            >
              📅 Check Dates & Book Now
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function TermsModal({ isOpen, onClose, onAccept }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 660 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>📜 Terms, Conditions & Resort House Rules</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ maxHeight: '68vh', overflowY: 'auto', lineHeight: 1.6, fontSize: '0.9rem', color: '#334155' }}>
          <div style={{ marginBottom: 14, padding: 14, background: '#f0f9ff', borderRadius: 10, border: '1px solid #bae6fd' }}>
            <strong style={{ color: '#0369a1' }}>1. Reservation &amp; Downpayment Policy</strong>
            <p style={{ marginTop: 4 }}>
              A <strong>₱1,500 Downpayment</strong> via GCash or Cash is required to lock in your date. Upload a clear screenshot of your GCash receipt and a valid government-issued ID for verification.
            </p>
          </div>

          <div style={{ marginBottom: 14, padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
            <strong style={{ color: '#0f172a' }}>2. Check-In / Check-Out &amp; Exclusive Access</strong>
            <p style={{ marginTop: 4 }}>
              Check-in is strictly at <strong>8:00 AM</strong> and check-out is at <strong>8:00 PM</strong> (12-hour exclusive day use, no overnight stays). Remaining balance (₱4,000) must be settled upon check-in before keys are turned over.
            </p>
          </div>

          <div style={{ marginBottom: 14, padding: 14, background: '#f8fafc', borderRadius: 10, border: '1px solid #e2e8f0' }}>
            <strong style={{ color: '#0f172a' }}>3. Rescheduling &amp; Cancellation Policy</strong>
            <p style={{ marginTop: 4 }}>
              Downpayments are non-refundable if cancelled within 7 days of the booking date, except in cases of severe typhoon/flooding alerts in Caloocan City. Guests may reschedule to another open calendar date free of charge with advance notice.
            </p>
          </div>

          <div style={{ padding: 14, background: '#fffbeb', borderRadius: 10, border: '1px solid #fde68a' }}>
            <strong style={{ color: '#92400e' }}>4. Pool Safety & Resort House Rules</strong>
            <ul style={{ marginTop: 6, paddingLeft: 20 }}>
              <li>Children must be supervised by an adult in the swimming pool at all times.</li>
              <li>Videoke volume must be lowered after 10:00 PM in compliance with municipal quiet hours.</li>
              <li>No glass bottles or breakables inside the swimming pool area.</li>
              <li>Guests are responsible for any deliberate damage to resort facilities or appliances.</li>
            </ul>
          </div>
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Close</button>
          {onAccept && (
            <button
              className="btn btn-primary"
              onClick={() => {
                onAccept();
                onClose();
              }}
            >
              ✅ I Understand & Accept
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function StatusTrackerModal({ isOpen, onClose, reservations = [], onViewReceipt }) {
  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);

  if (!isOpen) return null;

  const cleanQ = query.trim().toLowerCase();
  const matches = cleanQ
    ? reservations.filter((r) => {
        const idMatch = (r.id || '').toLowerCase().includes(cleanQ);
        const phoneMatch = (r.phone || '').replace(/\D/g, '').includes(cleanQ.replace(/\D/g, '')) && cleanQ.replace(/\D/g, '').length >= 4;
        const emailMatch = (r.email || '').toLowerCase() === cleanQ;
        const gcashMatch = (r.gcashRefNumber || '').toLowerCase() === cleanQ;
        return idMatch || phoneMatch || emailMatch || gcashMatch;
      })
    : [];

  const handleSearch = (e) => {
    e.preventDefault();
    setSearched(true);
  };

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 580 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🔎 Check Reservation Status</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>
        <div className="modal-body">
          <p className="text-muted" style={{ fontSize: '0.88rem', marginBottom: 14 }}>
            Enter your <strong>Booking Reference ID</strong> (e.g., <code>RES-2026-101</code>), <strong>Mobile Number</strong>, or <strong>Email Address</strong> to check live approval status.
          </p>
          <form onSubmit={handleSearch} style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
            <input
              type="text"
              className="form-control"
              placeholder="Enter RES-2026-XXX, 09XXXXXXXXX, or email..."
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearched(true);
              }}
              required
            />
            <button type="submit" className="btn btn-primary">Search</button>
          </form>

          {searched && cleanQ && (
            <div style={{ maxHeight: 320, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 10 }}>
              {matches.length === 0 ? (
                <div style={{ padding: 20, textAlign: 'center', background: '#f8fafc', borderRadius: 12, color: '#64748b' }}>
                  No reservation found matching <strong>"{query}"</strong>.
                </div>
              ) : (
                matches.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      padding: 14,
                      borderRadius: 12,
                      border: '1px solid #cbd5e1',
                      background: '#f8fafc',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      flexWrap: 'wrap',
                      gap: 10
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 800, color: '#0a4d68' }}>
                        {r.id} • {r.customerName}
                      </div>
                      <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 2 }}>
                        📅 {formatDateDisplay(r.date)} • 👥 {r.guests} Guests
                      </div>
                      <div style={{ fontSize: '0.82rem', marginTop: 4 }}>
                        Paid: <strong style={{ color: '#059669' }}>{formatPHP(r.amountPaid)}</strong> • Balance: <strong>{formatPHP(r.balanceRemaining)}</strong>
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
                      <span className={`badge ${r.status === 'Confirmed' ? 'badge-confirmed' : r.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                        {r.status}
                      </span>
                      {onViewReceipt && (
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => {
                            onClose();
                            onViewReceipt(r);
                          }}
                        >
                          🧾 View Receipt
                        </button>
                      )}
                    </div>
                  </div>
                ))
              )}
            </div>
          )}
        </div>
        <div className="modal-footer">
          <button className="btn btn-outline" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

export function GalleryLightboxModal({ lightbox, onClose, onNavigate }) {
  if (!lightbox || !lightbox.isOpen) return null;

  const { images = [], index = 0 } = lightbox;
  const current = images[index] || {};

  return (
    <div className="modal-overlay open" style={{ background: 'rgba(6, 20, 35, 0.92)', zIndex: 9999 }} onClick={onClose}>
      <div
        className="modal"
        style={{ maxWidth: 860, background: '#0f172a', color: '#fff', border: '1px solid rgba(255,255,255,0.15)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header" style={{ borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <h3 style={{ color: '#fff' }}>📸 {current.title || 'Resort Photo Preview'}</h3>
          <button className="modal-close" style={{ color: '#fff' }} onClick={onClose}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center', padding: 20 }}>
          <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            {images.length > 1 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ position: 'absolute', left: 10, background: 'rgba(15,23,42,0.8)', color: '#fff' }}
                onClick={() => onNavigate((index - 1 + images.length) % images.length)}
              >
                ❮ Prev
              </button>
            )}
            <img
              src={resolveAssetPath(current.img || current.src)}
              alt={current.title || 'Preview'}
              style={{ maxHeight: '62vh', maxWidth: '100%', borderRadius: 12, objectFit: 'contain' }}
            />
            {images.length > 1 && (
              <button
                type="button"
                className="btn btn-outline btn-sm"
                style={{ position: 'absolute', right: 10, background: 'rgba(15,23,42,0.8)', color: '#fff' }}
                onClick={() => onNavigate((index + 1) % images.length)}
              >
                Next ❯
              </button>
            )}
          </div>
          {current.sub && (
            <p style={{ marginTop: 12, color: '#cbd5e1', fontSize: '0.9rem' }}>
              {current.sub} {images.length > 1 ? `(${index + 1} of ${images.length})` : ''}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export function LogoutConfirmModal({ isOpen, user, onCancel, onConfirm }) {
  if (!isOpen) return null;

  return (
    <div className="modal-overlay open" onClick={onCancel}>
      <div className="modal" style={{ maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🔒 Confirm Sign Out</h3>
          <button className="modal-close" onClick={onCancel}>✕</button>
        </div>
        <div className="modal-body" style={{ textAlign: 'center', padding: '20px 24px' }}>
          <div style={{ fontSize: '2.4rem', marginBottom: 10 }}>👋</div>
          <h4 style={{ marginBottom: 6 }}>Are you sure you want to log out?</h4>
          <p className="text-muted" style={{ fontSize: '0.88rem' }}>
            You are currently signed in as <strong>{user?.name || 'User'}</strong> ({user?.email || user?.role}).
          </p>
        </div>
        <div className="modal-footer" style={{ justifyContent: 'center', gap: 10 }}>
          <button className="btn btn-outline" onClick={onCancel}>Stay Logged In</button>
          <button className="btn btn-danger" onClick={onConfirm}>🚪 Yes, Log Out</button>
        </div>
      </div>
    </div>
  );
}

window.MPRInfoModals = {
  FAQsModal,
  TermsModal,
  StatusTrackerModal,
  GalleryLightboxModal,
  LogoutConfirmModal
};

