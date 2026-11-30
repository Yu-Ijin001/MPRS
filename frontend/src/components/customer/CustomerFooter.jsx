import React from 'react';

export function CustomerFooter({
  onNavigate,
  onOpenFAQs,
  onOpenTerms,
  onOpenStatusTracker,
  onOpenChatbot
}) {
  return (
    <footer className="customer-footer" style={{ background: '#041c2c', color: '#cbd5e1', padding: '48px 0 24px', marginTop: 48 }}>
      <div className="container">
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
            gap: 28,
            marginBottom: 32
          }}
        >
          <div>
            <h3 style={{ color: '#fff', marginBottom: 10 }}>🏝️ Michael’s Private Resort</h3>
            <p style={{ fontSize: '0.86rem', lineHeight: 1.6, opacity: 0.85 }}>
              Your exclusive 12-hour day-use sanctuary at Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City. Private swimming pool, videoke, kitchen with stove, and pavilion lounge for your family and events.
            </p>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginBottom: 10 }}>Quick Navigation</h4>
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
              <li>
                <a href="#home" onClick={(e) => { e.preventDefault(); onNavigate('home'); }} style={{ color: '#94a3b8' }}>
                  🏠 Resort Overview & Facilities
                </a>
              </li>
              <li>
                <a href="#book" onClick={(e) => { e.preventDefault(); onNavigate('book'); }} style={{ color: '#94a3b8' }}>
                  📅 Check Availability & Book
                </a>
              </li>
              <li>
                <a href="#reservations" onClick={(e) => { e.preventDefault(); onNavigate('reservations'); }} style={{ color: '#94a3b8' }}>
                  🧾 Manage My Reservations
                </a>
              </li>
              <li>
                <a href="#payments" onClick={(e) => { e.preventDefault(); onNavigate('payments'); }} style={{ color: '#94a3b8' }}>
                  💳 Payment History & Receipts
                </a>
              </li>
            </ul>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginBottom: 10 }}>Guest Help & Policies</h4>
            <ul style={{ listStyle: 'none', padding: 0, display: 'flex', flexDirection: 'column', gap: 8, fontSize: '0.88rem' }}>
              <li>
                <button
                  type="button"
                  onClick={onOpenFAQs}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, textAlign: 'left', fontSize: '0.88rem' }}
                >
                  ❓ FAQs (Common Questions)
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTerms}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, textAlign: 'left', fontSize: '0.88rem' }}
                >
                  📜 Terms & Conditions
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenTerms}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, textAlign: 'left', fontSize: '0.88rem' }}
                >
                  🏊 Resort Rules & Policies
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenStatusTracker}
                  style={{ background: 'none', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: 0, textAlign: 'left', fontSize: '0.88rem' }}
                >
                  🔎 Check Reservation Status
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenChatbot}
                  style={{ background: 'none', border: 'none', color: '#38bdf8', cursor: 'pointer', padding: 0, textAlign: 'left', fontSize: '0.88rem', fontWeight: 700 }}
                >
                  💬 Ask Virtual Concierge
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h4 style={{ color: '#fff', marginBottom: 10 }}>Contact & Location</h4>
            <p style={{ fontSize: '0.86rem', lineHeight: 1.7, color: '#94a3b8' }}>
              📍 Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City<br />
              📞 (0916) 520 3311<br />
              ✉️ michaels.privateresort@gmail.com<br />
              🕒 Check-In: 8:00 AM | Check-Out: 8:00 PM
            </p>
          </div>
        </div>

        <div
          style={{
            borderTop: '1px solid rgba(255,255,255,0.1)',
            paddingTop: 18,
            textAlign: 'center',
            fontSize: '0.8rem',
            color: '#64748b'
          }}
        >
          © {new Date().getFullYear()} Michael’s Private Resort Booking Management System (MPRBMS). All Rights Reserved.
        </div>
      </div>
    </footer>
  );
}

window.MPRCustomerFooter = { CustomerFooter };
