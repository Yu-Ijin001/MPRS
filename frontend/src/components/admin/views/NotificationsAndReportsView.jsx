import React, { useState } from 'react';
import { useResortData } from '../../../context/ResortDataContext.jsx';
import { formatPHP } from '../../../services/utils.js';

export function NotificationsAndReportsView({ mode = 'notifications' }) {
  const {
    smsNotifications,
    smsGatewayConfig,
    adminAlerts,
    reservations,
    customers,
    liveChats,
    markAllAlertsRead,
    sendAdminChatMessage,
    dismissChat,
    deleteChat,
    markChatRead,
    sendCustomSms,
    saveSmsGatewayConfig
  } = useResortData();

  const [replyTexts, setReplyTexts] = useState({});
  const [showSmsConfig, setShowSmsConfig] = useState(false);
  const [smsProvider, setSmsProvider] = useState(smsGatewayConfig?.provider || 'Semaphore PH / TiDB Gateway');
  const [smsSender, setSmsSender] = useState(smsGatewayConfig?.senderName || 'MICHAELS');
  const [smsApiKey, setSmsApiKey] = useState(smsGatewayConfig?.apiKey || '');

  const [smsRecipient, setSmsRecipient] = useState('');
  const [smsPhone, setSmsPhone] = useState('');
  const [smsTemplate, setSmsTemplate] = useState('Custom SMS Notice');
  const [smsMessage, setSmsMessage] = useState('');
  const [smsBookingRef, setSmsBookingRef] = useState('');

  const handleSelectSmsGuest = (val) => {
    if (!val) {
      setSmsRecipient('');
      setSmsPhone('');
      setSmsBookingRef('');
      return;
    }
    try {
      const parsed = JSON.parse(val);
      setSmsRecipient(parsed.recipient || '');
      setSmsPhone(parsed.phone || '');
      setSmsBookingRef(parsed.bookingRef || '');
    } catch (e) {}
  };

  const handleApplyTemplate = (tpl) => {
    setSmsTemplate(tpl);
    const guest = smsRecipient || 'Valued Guest';
    const ref = smsBookingRef || 'MPR-2026';
    if (tpl === 'Booking Confirmation') {
      setSmsMessage(`MICHAEL'S PRIVATE RESORT: Hi ${guest}! Your reservation (${ref}) is CONFIRMED for 8:00 AM – 8:00 PM (12-Hr Exclusive Day Use). Present this SMS as your Gate Pass upon arrival.`);
    } else if (tpl === 'Check-In Reminder') {
      setSmsMessage(`MICHAEL'S PRIVATE RESORT: Friendly reminder for ${guest} (${ref}): Your exclusive day-use session starts at 8:00 AM. See you soon!`);
    } else if (tpl === 'Balance Reminder') {
      setSmsMessage(`MICHAEL'S PRIVATE RESORT: Hi ${guest}! Reminder for booking ${ref}: Your remaining check-in balance of ₱4,000 is payable upon arrival at the frontdesk.`);
    }
  };

  const handleSendDirectSms = (e) => {
    e.preventDefault();
    if (!smsRecipient.trim() || !smsPhone.trim() || !smsMessage.trim()) return;
    if (sendCustomSms) {
      sendCustomSms({
        recipient: smsRecipient.trim(),
        phone: smsPhone.trim(),
        type: smsTemplate,
        message: smsMessage.trim(),
        bookingRef: smsBookingRef
      });
      setSmsMessage('');
    }
  };

  const handleSaveGateway = (e) => {
    e.preventDefault();
    if (saveSmsGatewayConfig) {
      saveSmsGatewayConfig({ provider: smsProvider, senderName: smsSender, apiKey: smsApiKey });
      setShowSmsConfig(false);
    }
  };

  const handleQuickReply = (e, threadId) => {
    e.preventDefault();
    const text = (replyTexts[threadId] || '').trim();
    if (!text) return;
    sendAdminChatMessage(threadId, text, 'Frances Claire (Admin)');
    markChatRead(threadId, 'admin');
    setReplyTexts((prev) => ({ ...prev, [threadId]: '' }));
  };

  if (mode === 'reports') {
    const confirmed = reservations.filter((r) => r.status === 'Confirmed');
    const pending = reservations.filter((r) => r.status === 'Pending');
    const cancelled = reservations.filter((r) => r.status === 'Cancelled');
    const totalCollected = reservations
      .filter((r) => r.status !== 'Cancelled')
      .reduce((sum, r) => sum + (Number(r.amountPaid) || 0), 0);
    const totalReceivables = reservations
      .filter((r) => r.status !== 'Cancelled')
      .reduce((sum, r) => sum + (Number(r.balanceRemaining) || 0), 0);

    return (
      <div className="card">
        <div className="card-header">
          <div>
            <h3>📈 Financial & Occupancy Summary Report</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              Real-time revenue metrics and booking breakdown for Michael’s Private Resort
            </p>
          </div>
          <button className="btn btn-outline btn-sm" onClick={() => window.print()}>
            🖨️ Print Report
          </button>
        </div>

        <div className="card-body">
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
              gap: 16,
              marginBottom: 24
            }}
          >
            <div style={{ padding: 18, borderRadius: 12, background: '#f0fdf4', border: '1px solid #bbf7d0' }}>
              <div style={{ fontSize: '0.8rem', color: '#166534', fontWeight: 700 }}>Total Collected Revenue</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#059669', marginTop: 4 }}>
                {formatPHP(totalCollected)}
              </div>
            </div>

            <div style={{ padding: 18, borderRadius: 12, background: '#fffbeb', border: '1px solid #fde68a' }}>
              <div style={{ fontSize: '0.8rem', color: '#92400e', fontWeight: 700 }}>Pending Check-in Receivables</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#d97706', marginTop: 4 }}>
                {formatPHP(totalReceivables)}
              </div>
            </div>

            <div style={{ padding: 18, borderRadius: 12, background: '#eff6ff', border: '1px solid #bfdbfe' }}>
              <div style={{ fontSize: '0.8rem', color: '#1e40af', fontWeight: 700 }}>Confirmed / Pending / Cancelled</div>
              <div style={{ fontSize: '1.35rem', fontWeight: 800, color: '#1d4ed8', marginTop: 4 }}>
                {confirmed.length} Confirmed • {pending.length} Pending • {cancelled.length} Cancelled
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const activeLiveChats = liveChats.filter((c) => !c.dismissed);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      {/* Direct SMS Composer & Gateway Configuration */}
      <div className="card" style={{ borderTop: '3px solid var(--primary)' }}>
        <div className="card-header" style={{ flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3>📲 Direct SMS Composer &amp; Instant Guest Dispatch</h3>
            <p className="text-muted" style={{ fontSize: '0.84rem' }}>
              Input and dispatch custom SMS messages directly to any guest or configure your SMS Gateway API
            </p>
          </div>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setShowSmsConfig(!showSmsConfig)}
          >
            ⚙️ Configure SMS Gateway ({smsGatewayConfig?.provider || 'Active'})
          </button>
        </div>

        {showSmsConfig && (
          <div style={{ padding: 16, background: '#f8fafc', borderBottom: '1px solid #e2e8f0' }}>
            <form
              onSubmit={handleSaveGateway}
              style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(190px, 1fr))', gap: 12, alignItems: 'end' }}
            >
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>SMS Gateway Provider</label>
                <select className="form-control" value={smsProvider} onChange={(e) => setSmsProvider(e.target.value)}>
                  <option value="Semaphore PH / TiDB Gateway">Semaphore PH / TiDB Gateway</option>
                  <option value="PhilSMS">PhilSMS Gateway</option>
                  <option value="Movider PH">Movider PH</option>
                  <option value="Twilio SMS">Twilio Programmable SMS</option>
                  <option value="Next.js Server API (/api/sms/send)">Next.js Server API (/api/sms/send)</option>
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Sender ID / Mask</label>
                <input
                  type="text"
                  className="form-control"
                  maxLength={11}
                  value={smsSender}
                  onChange={(e) => setSmsSender(e.target.value)}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>API Key / Token (Optional)</label>
                <input
                  type="password"
                  className="form-control"
                  value={smsApiKey}
                  onChange={(e) => setSmsApiKey(e.target.value)}
                  placeholder="Paste API key..."
                />
              </div>
              <button type="submit" className="btn btn-primary">💾 Save Gateway</button>
            </form>
          </div>
        )}

        <div className="card-body">
          <form onSubmit={handleSendDirectSms}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))', gap: 12, marginBottom: 12 }}>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>🔎 Select Customer / Booking (Auto-Fill)</label>
                <select className="form-control" onChange={(e) => handleSelectSmsGuest(e.target.value)} defaultValue="">
                  <option value="">— Type manually below —</option>
                  {(reservations || []).map((r) => (
                    <option
                      key={r.id}
                      value={JSON.stringify({ recipient: r.customerName, phone: r.phone, bookingRef: r.id })}
                    >
                      {r.customerName} — {r.phone} ({r.id})
                    </option>
                  ))}
                  {(customers || []).map((c) => (
                    <option
                      key={`cust-${c.id || c.customerRef}`}
                      value={JSON.stringify({ recipient: c.name, phone: c.phone, bookingRef: '' })}
                    >
                      {c.name} — {c.phone}
                    </option>
                  ))}
                </select>
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Recipient Name *</label>
                <input
                  type="text"
                  className="form-control"
                  value={smsRecipient}
                  onChange={(e) => setSmsRecipient(e.target.value)}
                  placeholder="e.g. Maria Santos"
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>PH Mobile Number *</label>
                <input
                  type="tel"
                  className="form-control"
                  value={smsPhone}
                  onChange={(e) => setSmsPhone(e.target.value)}
                  placeholder="0917-123-4567"
                  required
                />
              </div>
              <div className="form-group" style={{ marginBottom: 0 }}>
                <label>Message Template</label>
                <select className="form-control" value={smsTemplate} onChange={(e) => handleApplyTemplate(e.target.value)}>
                  <option value="Custom SMS Notice">✍️ Custom Message</option>
                  <option value="Booking Confirmation">✅ Booking Confirmation</option>
                  <option value="Check-In Reminder">⏰ Check-In Reminder</option>
                  <option value="Balance Reminder">💳 Balance Reminder</option>
                </select>
              </div>
            </div>

            <div className="form-group">
              <label>SMS Message Content *</label>
              <textarea
                className="form-control"
                rows={3}
                value={smsMessage}
                onChange={(e) => setSmsMessage(e.target.value)}
                placeholder="Type your SMS message to the guest..."
                required
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button type="submit" className="btn btn-primary">
                📨 Send SMS Now
              </button>
            </div>
          </form>
        </div>
      </div>

      {/* Live Customer Inquiries & Direct Chat */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>💬 Live Customer Inquiries & Direct Chat</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              Reply directly to customer inquiries sent from the Resort Concierge Chat widget
            </p>
          </div>
          <span className="badge badge-info">{activeLiveChats.length} Active Threads</span>
        </div>
        <div className="card-body">
          {activeLiveChats.length === 0 ? (
            <p className="text-muted" style={{ textAlign: 'center', padding: 18 }}>
              No active customer chat inquiries right now.
            </p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {activeLiveChats.map((thread) => (
                <div
                  key={thread.id}
                  style={{
                    padding: 16,
                    borderRadius: 12,
                    border: thread.unreadAdmin > 0 ? '2px solid #088395' : '1px solid #cbd5e1',
                    background: '#f8fafc'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, flexWrap: 'wrap', gap: 8 }}>
                    <div>
                      <strong style={{ fontSize: '0.96rem', color: '#0f172a' }}>{thread.customerName}</strong>{' '}
                      <span style={{ fontSize: '0.8rem', color: '#64748b' }}>({thread.customerEmail})</span>
                      {thread.unreadAdmin > 0 && (
                        <span className="badge badge-pending" style={{ marginLeft: 8 }}>
                          {thread.unreadAdmin} New
                        </span>
                      )}
                    </div>
                    <div style={{ display: 'flex', gap: 6 }}>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => dismissChat(thread.id)}
                      >
                        ✅ Mark Resolved
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => deleteChat(thread.id)}
                      >
                        🗑️ Delete
                      </button>
                    </div>
                  </div>

                  {/* Recent messages */}
                  <div style={{ maxHeight: 160, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10, padding: 10, background: '#fff', borderRadius: 8, border: '1px solid #e2e8f0' }}>
                    {(thread.messages || []).map((m) => (
                      <div key={m.id} style={{ fontSize: '0.83rem' }}>
                        <strong style={{ color: m.sender === 'admin' ? '#0a4d68' : '#059669' }}>
                          {m.senderName}:
                        </strong>{' '}
                        <span>{m.text}</span>
                      </div>
                    ))}
                  </div>

                  {/* Quick Reply Form */}
                  <form onSubmit={(e) => handleQuickReply(e, thread.id)} style={{ display: 'flex', gap: 8 }}>
                    <input
                      type="text"
                      className="form-control"
                      placeholder={`Reply directly to ${thread.customerName}...`}
                      value={replyTexts[thread.id] || ''}
                      onChange={(e) => setReplyTexts((prev) => ({ ...prev, [thread.id]: e.target.value }))}
                    />
                    <button type="submit" className="btn btn-primary btn-sm">
                      💬 Send Reply
                    </button>
                  </form>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Admin System Alerts */}
      <div className="card">
        <div className="card-header">
          <div>
            <h3>🔔 Real-Time Admin System Alerts</h3>
            <p className="text-muted" style={{ fontSize: '0.85rem' }}>
              Instant notifications when customers submit new bookings, payments, or cancellations
            </p>
          </div>
          {adminAlerts.length > 0 && (
            <button className="btn btn-outline btn-sm" onClick={markAllAlertsRead}>
              ✅ Mark All Read
            </button>
          )}
        </div>
        <div className="card-body">
          {adminAlerts.length === 0 ? (
            <p className="text-muted">No admin alerts yet.</p>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {adminAlerts.map((a) => (
                <div
                  key={a.id}
                  style={{
                    padding: 14,
                    borderRadius: 10,
                    background: a.isRead ? '#f8fafc' : '#eff6ff',
                    border: a.isRead ? '1px solid #e2e8f0' : '1px solid #93c5fd',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    gap: 12
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                      {a.type} — <span style={{ color: 'var(--primary)' }}>{a.customerName}</span>
                    </div>
                    <div style={{ fontSize: '0.84rem', color: '#475569', marginTop: 2 }}>{a.message}</div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b', whiteSpace: 'nowrap' }}>{a.createdAt}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* SMS Dispatch Log */}
      <div className="card">
        <div className="card-header">
          <h3>📱 Outbound SMS Notification Log</h3>
          <span className="badge badge-info">{smsNotifications.length} Sent</span>
        </div>
        <div className="card-body">
          {smsNotifications.length === 0 ? (
            <p className="text-muted">No SMS notifications dispatched yet.</p>
          ) : (
            <div className="table-container">
              <table>
                <thead>
                  <tr>
                    <th>SMS ID</th>
                    <th>Recipient</th>
                    <th>Type</th>
                    <th>Message</th>
                    <th>Timestamp</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {smsNotifications.map((s) => (
                    <tr key={s.id}>
                      <td><strong>{s.id}</strong></td>
                      <td>
                        <div><strong>{s.recipient}</strong></div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{s.phone}</div>
                      </td>
                      <td>{s.type}</td>
                      <td style={{ maxWidth: 360, fontSize: '0.82rem' }}>{s.message}</td>
                      <td style={{ fontSize: '0.78rem' }}>{s.sentAt}</td>
                      <td><span className="badge badge-confirmed">{s.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

window.MPRNotificationsAndReportsView = { NotificationsAndReportsView };
