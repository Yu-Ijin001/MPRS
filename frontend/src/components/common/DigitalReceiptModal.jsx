import React from 'react';
import { QRCodeSVG } from './QRCodeSVG.jsx';
import { formatPHP, formatDateDisplay, downloadReceiptHtmlFile } from '../../services/utils.js';

export function DigitalReceiptModal({ reservation, onClose }) {
  if (!reservation) return null;

  const r = reservation;
  const receiptId = r.receiptNo || `RCPT-${String(r.id).split('-').pop()}`;
  const isFullPaid = r.balanceRemaining === 0;

  return (
    <div className="modal-overlay open" onClick={onClose}>
      <div className="modal" style={{ maxWidth: 540 }} onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3>🧾 Official Digital Receipt</h3>
          <button className="modal-close" onClick={onClose}>✕</button>
        </div>

        <div className="modal-body" id="printable-receipt-area">
          <div className="receipt-box">
            <div className="receipt-header">
              <div className="resort-badge" style={{ marginBottom: 6 }}>OFFICIAL TRANSACTION RECEIPT</div>
              <h3>🏝️ Michael’s Private Resort</h3>
              <p style={{ fontSize: '0.78rem', opacity: 0.85 }}>
                Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City • 12-Hour Exclusive Day Use
              </p>
            </div>

            <div className="receipt-body">
              <div className="receipt-row">
                <span className="label">Receipt Number</span>
                <span className="value" style={{ color: 'var(--primary)' }}>{receiptId}</span>
              </div>
              <div className="receipt-row">
                <span className="label">Booking Reference</span>
                <span className="value">{r.id}</span>
              </div>
              <div className="receipt-row">
                <span className="label">Guest Name</span>
                <span className="value">{r.customerName}</span>
              </div>
              <div className="receipt-row">
                <span className="label">Contact Phone</span>
                <span className="value">{r.phone}</span>
              </div>
              <div className="receipt-row">
                <span className="label">Reserved Date</span>
                <span className="value">{formatDateDisplay(r.date)}</span>
              </div>
              <div className="receipt-row">
                <span className="label">Check-In / Out</span>
                <span className="value">8:00 AM – 8:00 PM (12 Hours)</span>
              </div>
              <div className="receipt-row">
                <span className="label">Number of Guests</span>
                <span className="value">{r.guests} Pax</span>
              </div>
              <div className="receipt-row">
                <span className="label">Reservation Status</span>
                <span className="value">
                  <span className={`badge ${r.status === 'Confirmed' ? 'badge-confirmed' : r.status === 'Pending' ? 'badge-pending' : 'badge-cancelled'}`}>
                    {r.status}
                  </span>
                </span>
              </div>

              <div
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: 10,
                  padding: '14px 16px',
                  margin: '14px 0'
                }}
              >
                <div className="receipt-row" style={{ borderBottom: 'none', padding: '4px 0' }}>
                  <span className="label">Total Package Rate</span>
                  <span className="value">{formatPHP(r.totalAmount)}</span>
                </div>
                <div className="receipt-row" style={{ borderBottom: 'none', padding: '4px 0' }}>
                  <span className="label">Amount Paid ({r.paymentMethod})</span>
                  <span className="value" style={{ color: '#059669' }}>{formatPHP(r.amountPaid)}</span>
                </div>
                <div
                  className="receipt-row"
                  style={{
                    borderTop: '1px dashed #cbd5e1',
                    borderBottom: 'none',
                    paddingTop: 8,
                    marginTop: 6
                  }}
                >
                  <span className="label" style={{ fontWeight: 700 }}>Balance Remaining</span>
                  <span
                    className="value"
                    style={{
                      color: isFullPaid ? '#059669' : '#d97706',
                      fontSize: '1.05rem'
                    }}
                  >
                    {formatPHP(r.balanceRemaining)} {isFullPaid ? '(FULLY PAID)' : '(Due upon Check-in)'}
                  </span>
                </div>
              </div>

              <div className="receipt-qr" style={{ textAlign: 'center' }}>
                <QRCodeSVG seed={`${r.id}-${receiptId}`} size={115} />
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 6 }}>
                  Present this QR Digital Pass upon arrival at Michael’s Private Resort
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="modal-footer" style={{ flexWrap: 'wrap', gap: 8 }}>
          <button className="btn btn-outline" onClick={onClose}>Close</button>
          <button
            className="btn btn-outline"
            onClick={() => downloadReceiptHtmlFile(r)}
          >
            ⬇️ Download Receipt (.HTML)
          </button>
          <button className="btn btn-primary" onClick={() => window.print()}>
            🖨️ Print Receipt
          </button>
        </div>
      </div>
    </div>
  );
}

window.MPRDigitalReceiptModal = { DigitalReceiptModal };
