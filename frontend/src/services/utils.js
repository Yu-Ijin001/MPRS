export function formatPHP(amount) {
  return '₱' + Number(amount || 0).toLocaleString('en-PH');
}

export function formatDateDisplay(dateStr) {
  if (!dateStr || dateStr === 'N/A') return 'N/A';
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  });
}

export function formatPhilippinePhone(rawValue) {
  let raw = String(rawValue || '').replace(/[^\d+]/g, '');
  if (raw.startsWith('+')) {
    raw = '+' + raw.slice(1).replace(/\+/g, '');
  } else {
    raw = raw.replace(/\+/g, '');
  }
  if (raw.startsWith('+63')) {
    raw = raw.slice(0, 13);
  } else {
    raw = raw.replace(/\+/g, '').slice(0, 11);
  }
  return raw;
}

export function isValidPhilippinePhone(phone) {
  if (!phone) return false;
  const clean = String(phone).trim().replace(/[\s-]/g, '');
  return /^(09\d{9}|\+639\d{9})$/.test(clean);
}

export function resolveAssetPath(path) {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) {
    return path;
  }
  const cleanPath = path.replace(/^(\.\.\/|\.\/)+/, '');
  const isInsideFrontendFolder = window.location.pathname.includes('/frontend/');
  return isInsideFrontendFolder ? `../${cleanPath}` : cleanPath;
}

export function downloadReceiptHtmlFile(r) {
  if (!r) return;
  const receiptId = r.receiptNo || `RCPT-${String(r.id).split('-').pop()}`;
  const isFullPaid = r.balanceRemaining === 0;

  const htmlContent = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>Official Receipt ${receiptId} - ${r.customerName}</title>
  <style>
    body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; background: #f1f5f9; padding: 40px 20px; color: #0f172a; }
    .receipt-box { max-width: 560px; margin: 0 auto; background: #ffffff; border-radius: 16px; overflow: hidden; box-shadow: 0 10px 30px rgba(0,0,0,0.1); border: 1px solid #cbd5e1; }
    .header { background: linear-gradient(135deg, #062238 0%, #0a4d68 100%); color: #fff; padding: 28px 24px; text-align: center; }
    .header h1 { margin: 8px 0 4px; font-size: 22px; }
    .header p { margin: 0; font-size: 12px; opacity: 0.85; }
    .badge { display: inline-block; background: rgba(255,255,255,0.18); padding: 4px 12px; border-radius: 99px; font-size: 11px; font-weight: 700; letter-spacing: 1px; text-transform: uppercase; }
    .body { padding: 24px 28px; }
    .row { display: flex; justify-content: space-between; padding: 8px 0; border-bottom: 1px solid #f1f5f9; font-size: 14px; }
    .row strong { color: #0f172a; }
    .label { color: #64748b; }
    .finance { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 16px; margin: 18px 0; }
    .paid { color: #059669; font-weight: 800; font-size: 16px; }
    .bal { color: ${isFullPaid ? '#059669' : '#d97706'}; font-weight: 700; }
    .footer { text-align: center; font-size: 12px; color: #64748b; padding-top: 12px; border-top: 1px dashed #cbd5e1; }
    @media print { body { background: #fff; padding: 0; } .no-print { display: none; } }
  </style>
</head>
<body>
  <div class="receipt-box">
    <div class="header">
      <span class="badge">Official Digital Receipt</span>
      <h1>Michael’s Private Resort</h1>
      <p>Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City • 12-Hour Exclusive Day Use</p>
    </div>
    <div class="body">
      <div class="row"><span class="label">Receipt Number</span><strong>${receiptId}</strong></div>
      <div class="row"><span class="label">Booking Reference</span><strong>${r.id}</strong></div>
      <div class="row"><span class="label">Guest Name</span><strong>${r.customerName}</strong></div>
      <div class="row"><span class="label">Contact Phone</span><strong>${r.phone || 'N/A'}</strong></div>
      <div class="row"><span class="label">Reserved Date</span><strong>${formatDateDisplay(r.date)}</strong></div>
      <div class="row"><span class="label">Check-in / Out</span><strong>8:00 AM – 8:00 PM (12 Hours)</strong></div>
      <div class="row"><span class="label">Number of Guests</span><strong>${r.guests} Pax</strong></div>
      <div class="row"><span class="label">Booking Status</span><strong>${r.status}</strong></div>
      <div class="finance">
        <div class="row"><span class="label">Total Package Rate</span><strong>${formatPHP(r.totalAmount)}</strong></div>
        <div class="row"><span class="label">Amount Paid (${r.paymentMethod})</span><span class="paid">${formatPHP(r.amountPaid)}</span></div>
        <div class="row" style="border:none;"><span class="label">Balance Remaining</span><span class="bal">${formatPHP(r.balanceRemaining)} ${isFullPaid ? '(FULLY PAID)' : '(Due upon Check-in)'}</span></div>
      </div>
      <div class="footer">
        <p>Present this Official Receipt at the resort entrance upon arrival.<br/>Thank you for choosing Michael’s Private Resort!</p>
        <button class="no-print" onclick="window.print()" style="margin-top:10px;padding:8px 18px;background:#0a4d68;color:#fff;border:none;border-radius:8px;cursor:pointer;font-weight:600;">🖨️ Print / Save as PDF</button>
      </div>
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Receipt_${receiptId}_${r.id}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

window.MPRUtils = {
  formatPHP,
  formatDateDisplay,
  formatPhilippinePhone,
  isValidPhilippinePhone,
  resolveAssetPath,
  downloadReceiptHtmlFile
};
