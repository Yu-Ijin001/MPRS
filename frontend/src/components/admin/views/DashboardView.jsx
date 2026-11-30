import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatDateDisplay } from '../../../services/utils.js';

export function DashboardView({ onSelectSection, onOpenWalkIn, onSelectReservation }) {
  const { reservations, customers, isDateBooked, isDatePending } = useResortData();
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const todayReservations = reservations.filter((r) => r.date === todayStr && r.status !== 'Cancelled').length;
  const pendingReservations = reservations.filter((r) => r.status === 'Pending').length;
  const confirmedReservations = reservations.filter((r) => r.status === 'Confirmed').length;
  const totalCustomers = customers.length;
  const totalCollectedRevenue = reservations
    .filter((r) => r.status !== 'Cancelled')
    .reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);

  const recentList = [...reservations].slice(0, 6);

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();

  const changeMonth = (delta) => {
    let m = calMonth + delta;
    let y = calYear;
    if (m > 11) {
      m = 0;
      y += 1;
    } else if (m < 0) {
      m = 11;
      y -= 1;
    }
    setCalMonth(m);
    setCalYear(y);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Top Banner */}
      <div className="card">
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3>📊 Resort Executive Dashboard</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              Live overview of bookings, GCash downpayments, customer directory, and 12-hour day-use schedule
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button className="btn btn-outline btn-sm" onClick={() => onSelectSection('reservations')}>
              📋 All Bookings
            </button>
            <button className="btn btn-primary btn-sm" onClick={() => onOpenWalkIn()}>
              ➕ New Walk-In Booking
            </button>
          </div>
        </div>

        <div className="card-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))',
              gap: 16
            }}
          >
            <div style={{ padding: 16, borderRadius: 12, background: '#f8fafc', border: '1px solid #e2e8f0' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748b', fontWeight: 700 }}>TODAY'S CHECK-INS</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#0f172a', marginTop: 4 }}>{todayReservations}</div>
              <div style={{ fontSize: '0.75rem', color: '#64748b' }}>8:00 AM – 8:00 PM</div>
            </div>

            <div style={{ padding: 16, borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a', cursor: 'pointer' }} onClick={() => onSelectSection('reservations')}>
              <div style={{ fontSize: '0.78rem', color: '#92400e', fontWeight: 700 }}>PENDING VERIFICATION</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#d97706', marginTop: 4 }}>{pendingReservations}</div>
              <div style={{ fontSize: '0.75rem', color: '#92400e' }}>Awaiting GCash check</div>
            </div>

            <div style={{ padding: 16, borderRadius: 12, background: '#f0fdf4', border: '1px solid #bbf7d0', cursor: 'pointer' }} onClick={() => onSelectSection('reservations')}>
              <div style={{ fontSize: '0.78rem', color: '#166534', fontWeight: 700 }}>CONFIRMED BOOKINGS</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#059669', marginTop: 4 }}>{confirmedReservations}</div>
              <div style={{ fontSize: '0.75rem', color: '#166534' }}>Locked calendar dates</div>
            </div>

            <div style={{ padding: 16, borderRadius: 12, background: '#eff6ff', border: '1px solid #bfdbfe', cursor: 'pointer' }} onClick={() => onSelectSection('customers')}>
              <div style={{ fontSize: '0.78rem', color: '#1e40af', fontWeight: 700 }}>REGISTERED CUSTOMERS</div>
              <div style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1d4ed8', marginTop: 4 }}>{totalCustomers}</div>
              <div style={{ fontSize: '0.75rem', color: '#1e40af' }}>Active guest profiles</div>
            </div>

            <div style={{ padding: 16, borderRadius: 12, background: '#f0f9ff', border: '1px solid #bae6fd', cursor: 'pointer' }} onClick={() => onSelectSection('payments')}>
              <div style={{ fontSize: '0.78rem', color: '#0369a1', fontWeight: 700 }}>COLLECTED REVENUE</div>
              <div style={{ fontSize: '1.55rem', fontWeight: 800, color: '#0a4d68', marginTop: 4 }}>
                {formatPHP(totalCollectedRevenue)}
              </div>
              <div style={{ fontSize: '0.75rem', color: '#0369a1' }}>GCash & Cash ledger</div>
            </div>
          </div>
        </div>
      </div>

      {/* Mini Calendar + Recent Bookings */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: 24 }}>
        <div className="card">
          <div className="card-header">
            <h4>
              📅 {new Date(calYear, calMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </h4>
            <div style={{ display: 'flex', gap: 6 }}>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(-1)}>
                ←
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(1)}>
                →
              </button>
              <button type="button" className="btn btn-outline btn-sm" onClick={() => onSelectSection('calendar')}>
                Full Calendar
              </button>
            </div>
          </div>
          <div className="card-body">
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, fontSize: '0.78rem' }}>
              {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                <div key={d} style={{ fontWeight: 700, textAlign: 'center', color: '#64748b', padding: 4 }}>
                  {d}
                </div>
              ))}
              {Array.from({ length: firstDay }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }).map((_, i) => {
                const d = i + 1;
                const dStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                const booked = isDateBooked(dStr);
                const pending = isDatePending(dStr);
                return (
                  <div
                    key={dStr}
                    onClick={() => !booked && !pending && onOpenWalkIn(dStr)}
                    style={{
                      padding: '8px 4px',
                      textAlign: 'center',
                      borderRadius: 6,
                      fontWeight: 700,
                      cursor: booked || pending ? 'default' : 'pointer',
                      background: booked ? '#fee2e2' : pending ? '#fef3c7' : '#f0fdf4',
                      color: booked ? '#991b1b' : pending ? '#92400e' : '#166534'
                    }}
                    title={booked ? 'Booked' : pending ? 'Pending' : 'Click to create Walk-In Booking'}
                  >
                    {d}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h4>🧾 Recent Reservations</h4>
            <button className="btn btn-outline btn-sm" onClick={() => onSelectSection('reservations')}>
              View All →
            </button>
          </div>
          <div className="card-body">
            {recentList.length === 0 ? (
              <p className="text-muted">No reservations recorded yet.</p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {recentList.map((r) => (
                  <div
                    key={r.id}
                    style={{
                      padding: 12,
                      borderRadius: 10,
                      border: '1px solid #e2e8f0',
                      background: '#f8fafc',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: 10
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700 }}>
                        {r.id} — {r.customerName}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#64748b' }}>
                        📅 {formatDateDisplay(r.date)} • Paid: {formatPHP(r.amountPaid)}
                      </div>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span className={`badge ${r.status === 'Confirmed' ? 'badge-confirmed' : r.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                        {r.status}
                      </span>
                      <button className="btn btn-outline btn-sm" onClick={() => onSelectReservation(r)}>
                        Inspect
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

window.DashboardView = DashboardView;
