import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';

export function CalendarView({ onOpenWalkIn, onSelectReservation }) {
  const { reservations } = useResortData();
  const now = new Date();
  const [calYear, setCalYear] = useState(now.getFullYear());
  const [calMonth, setCalMonth] = useState(now.getMonth());

  const firstDay = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const monthTitle = new Date(calYear, calMonth, 1).toLocaleDateString('en-US', {
    month: 'long',
    year: 'numeric'
  });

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
    <div className="card">
      <div className="card-header" style={{ flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3>📅 Master Occupancy & Availability Calendar</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            Click an occupied date to inspect guest details, or click an open date to create a Walk-In Booking
          </p>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(-1)}>
            ← Prev
          </button>
          <strong style={{ minWidth: 150, textAlign: 'center', fontSize: '1.05rem', color: 'var(--primary)' }}>
            {monthTitle}
          </strong>
          <button type="button" className="btn btn-outline btn-sm" onClick={() => changeMonth(1)}>
            Next →
          </button>
        </div>
      </div>

      <div className="card-body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 8 }}>
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
            <div key={d} style={{ textAlign: 'center', fontWeight: 700, fontSize: '0.8rem', color: '#64748b', padding: 6 }}>
              {d}
            </div>
          ))}

          {Array.from({ length: firstDay }).map((_, i) => (
            <div key={`empty-${i}`} style={{ minHeight: 92, background: '#f8fafc', borderRadius: 8 }} />
          ))}

          {Array.from({ length: daysInMonth }).map((_, i) => {
            const d = i + 1;
            const dayStr = `${calYear}-${String(calMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            const reservation = reservations.find((r) => r.date === dayStr && r.status !== 'Cancelled');

            return (
              <div
                key={dayStr}
                style={{
                  minHeight: 96,
                  padding: 10,
                  borderRadius: 10,
                  border: '1px solid #e2e8f0',
                  borderTop: reservation
                    ? reservation.status === 'Confirmed'
                      ? '4px solid #dc2626'
                      : '4px solid #d97706'
                    : '4px solid #16a34a',
                  background: '#fff',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <strong>{d}</strong>
                  <span
                    style={{
                      fontSize: '0.68rem',
                      fontWeight: 700,
                      color: reservation
                        ? reservation.status === 'Confirmed'
                          ? '#dc2626'
                          : '#d97706'
                        : '#16a34a'
                    }}
                  >
                    {reservation ? reservation.status : 'Open'}
                  </span>
                </div>

                {reservation ? (
                  <button
                    type="button"
                    onClick={() => onSelectReservation(reservation)}
                    style={{
                      textAlign: 'left',
                      background: reservation.status === 'Confirmed' ? '#fef2f2' : '#fffbeb',
                      border: '1px solid #cbd5e1',
                      borderRadius: 6,
                      padding: 6,
                      fontSize: '0.74rem',
                      cursor: 'pointer'
                    }}
                  >
                    <div style={{ fontWeight: 700 }}>{reservation.customerName}</div>
                    <div>{reservation.id}</div>
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => onOpenWalkIn(dayStr)}
                    className="btn btn-outline btn-sm"
                    style={{ fontSize: '0.72rem', padding: '4px 6px' }}
                  >
                    + Walk-In
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

window.CalendarView = CalendarView;
