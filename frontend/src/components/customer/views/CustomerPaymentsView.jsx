import React from 'react';
import { useAuth } from '../../../context/AuthContext.jsx';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP, formatDateDisplay, downloadReceiptHtmlFile } from '../../../services/utils.js';

export function CustomerPaymentsView({ onStartBooking, onViewReceipt }) {
  const { currentUser } = useAuth();
  const { reservations } = useResortData();

  const myBookings = reservations.filter((r) => {
    if (!currentUser) return true;
    return (
      r.userId === currentUser.id ||
      (r.email && currentUser.email && r.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      (currentUser.phone && r.phone === currentUser.phone)
    );
  });

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h3>💳 Payment History & Official Digital Receipts</h3>
          <p className="text-muted" style={{ fontSize: '0.85rem' }}>
            View your GCash downpayments, check-in balance status, and download official HTML receipts
          </p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={onStartBooking}>
          ➕ New Booking
        </button>
      </div>

      <div className="card-body">
        {myBookings.length === 0 ? (
          <div style={{ textAlign: 'center', padding: 36 }}>
            <div style={{ fontSize: '2.4rem', marginBottom: 8 }}>🧾</div>
            <h4>No payment records found yet</h4>
            <p className="text-muted" style={{ margin: '6px 0 16px', fontSize: '0.88rem' }}>
              Once you submit a reservation, your official receipt and QR Gate Pass will appear here.
            </p>
            <button className="btn btn-primary" onClick={onStartBooking}>
              📅 Book Your Stay Now
            </button>
          </div>
        ) : (
          <div className="table-container">
            <table>
              <thead>
                <tr>
                  <th>Receipt No.</th>
                  <th>Booking Ref</th>
                  <th>Reserved Date</th>
                  <th>Method / GCash Ref</th>
                  <th>Amount Paid</th>
                  <th>Balance</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {myBookings.map((b) => {
                  const receiptNo = b.receiptNo || `RCPT-${String(b.id).split('-').pop()}`;
                  return (
                    <tr key={b.id}>
                      <td><strong style={{ color: 'var(--primary)' }}>{receiptNo}</strong></td>
                      <td>{b.id}</td>
                      <td>{formatDateDisplay(b.date)}</td>
                      <td>
                        <div>{b.paymentMethod}</div>
                        {b.gcashRefNumber && (
                          <div style={{ fontSize: '0.75rem', color: '#1d4ed8' }}>
                            Ref: <code>{b.gcashRefNumber}</code>
                          </div>
                        )}
                      </td>
                      <td style={{ color: '#059669', fontWeight: 700 }}>{formatPHP(b.amountPaid)}</td>
                      <td>
                        <span className={`badge ${b.balanceRemaining === 0 ? 'badge-confirmed' : 'badge-pending'}`}>
                          {b.balanceRemaining === 0 ? 'Fully Paid' : formatPHP(b.balanceRemaining)}
                        </span>
                      </td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          <button className="btn btn-outline btn-sm" onClick={() => onViewReceipt(b)}>
                            🧾 View Receipt
                          </button>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => downloadReceiptHtmlFile(b)}
                            title="Download Printable Receipt (.HTML)"
                          >
                            ⬇️ Download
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
    </div>
  );
}

window.CustomerPaymentsView = CustomerPaymentsView;
