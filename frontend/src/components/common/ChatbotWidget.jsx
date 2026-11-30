import React, { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { useResortData } from '../../context/ResortDataContext.jsx';
import { formatPHP } from '../../services/utils.js';

export function ChatbotWidget({
  isOpen,
  onToggle,
  onNavigateCustomerTab,
  onOpenStatusTracker,
  portal
}) {
  const { currentUser } = useAuth();
  const {
    resortInfo,
    liveChats,
    smsNotifications,
    sendCustomerChatMessage,
    sendAdminChatMessage,
    markChatRead
  } = useResortData();

  const [mode, setMode] = useState('bot'); // 'bot' | 'live' | 'sms'
  const [inputText, setInputText] = useState('');
  const [guestName, setGuestName] = useState('');
  const [guestContact, setGuestContact] = useState('');
  const [selectedAdminThreadId, setSelectedAdminThreadId] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const [botMessages, setBotMessages] = useState([
    {
      sender: 'bot',
      text: "Hello! 👋 Welcome to Michael's Private Resort. I'm your Virtual Concierge. Ask me about package rates, inclusions, GCash downpayments, or switch to Live Admin Chat!"
    }
  ]);

  const chatEndRef = useRef(null);

  useEffect(() => {
    const onScroll = () => {
      setShowBackToTop(window.scrollY > 320);
    };
    window.addEventListener('scroll', onScroll);
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [botMessages, liveChats, mode, isOpen]);

  // Customer's active thread
  const customerThread = React.useMemo(() => {
    const uid = currentUser?.id;
    const email = (currentUser?.email || guestContact || '').toLowerCase();
    return liveChats.find(
      (c) =>
        (uid && c.customerId === uid) ||
        (email && c.customerEmail && c.customerEmail.toLowerCase() === email)
    );
  }, [liveChats, currentUser, guestContact]);

  const unreadCount = React.useMemo(() => {
    if (portal === 'admin' || currentUser?.role === 'admin') {
      return liveChats.reduce((sum, t) => sum + (Number(t.unreadAdmin) || 0), 0);
    }
    return Number(customerThread?.unreadCustomer) || 0;
  }, [liveChats, portal, currentUser, customerThread]);

  const handleChipClick = (topic) => {
    if (topic === 'Book Now') {
      if (onNavigateCustomerTab) onNavigateCustomerTab('book');
      onToggle(false);
      return;
    }
    if (topic === 'Check Status') {
      if (onOpenStatusTracker) onOpenStatusTracker();
      return;
    }
    if (topic === 'Talk to Admin') {
      setMode('live');
      return;
    }
    if (topic === 'SMS Inbox') {
      setMode('sms');
      return;
    }

    let reply = '';
    const price = formatPHP(resortInfo.packagePrice || 15000);
    const dp = formatPHP(Math.round((resortInfo.packagePrice || 15000) * ((resortInfo.downpaymentPercent || 30) / 100)));

    switch (topic) {
      case 'Rates':
        reply = `Our Exclusive 22-Hour Resort Package is ${price} for up to ${resortInfo.maxGuests || 20} guests. Your group gets 100% private access to the entire property!`;
        break;
      case 'Hours':
        reply = 'Standard 22-Hour Stay: Check-in is at 2:00 PM and Check-out is at 12:00 NN the following day.';
        break;
      case 'Inclusions':
        reply = 'Included: Private Swimming Pool & Kiddie Pool, 3 Air-Conditioned Bedrooms, Open Pavilion & Chairs, Unlimited Videoke, Billiards, Outdoor Grill & Kitchen (No Corkage!), and Secure Parking.';
        break;
      case 'Downpayment':
        reply = `A minimum ${resortInfo.downpaymentPercent || 30}% Downpayment (${dp}) via GCash (0917-555-0199) reserves your date. The remaining 70% balance is payable upon check-in.`;
        break;
      case 'Location':
        reply = 'We are located at Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City — searchable on Waze & Google Maps.';
        break;
      default:
        reply = `We offer an exclusive 22-hour private stay for ${price}. Click "Book Now" or switch to "Live Admin Chat" if you have specific requests!`;
    }

    setBotMessages((prev) => [
      ...prev,
      { sender: 'user', text: topic },
      { sender: 'bot', text: reply }
    ]);
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    const text = inputText.trim();
    if (!text) return;

    if (mode === 'bot') {
      const q = text.toLowerCase();
      let reply = "Thanks for your question! Our Exclusive 22-Hour Package is ₱15,000 (₱4,500 GCash downpayment to reserve). You can also click 'Live Admin Chat' above to message Frances Claire (Resort Admin) directly!";
      if (q.includes('price') || q.includes('rate') || q.includes('much')) {
        reply = 'Our Exclusive 22-Hour Package is ₱15,000 for 15–20 guests. Only ₱4,500 (30% downpayment) is needed to lock in your date.';
      } else if (q.includes('check') || q.includes('time') || q.includes('hour')) {
        reply = 'Check-in is at 2:00 PM and Check-out is at 12:00 NN the next day (22 hours total).';
      } else if (q.includes('locat') || q.includes('where') || q.includes('address')) {
        reply = 'We are located at Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City.';
      } else if (q.includes('gcash') || q.includes('pay') || q.includes('down')) {
        reply = 'GCash Number: 0917-555-0199 (Michael R. / Resort Admin). Upload your GCash screenshot on Step 4 of the Booking Wizard!';
      }
      setBotMessages((prev) => [
        ...prev,
        { sender: 'user', text },
        { sender: 'bot', text: reply }
      ]);
      setInputText('');
      return;
    }

    // Live Chat Mode
    if (portal === 'admin' || currentUser?.role === 'admin') {
      const targetThreadId = selectedAdminThreadId || liveChats[0]?.id;
      if (targetThreadId) {
        sendAdminChatMessage(targetThreadId, text, currentUser?.name || 'Frances Claire (Admin)');
        setInputText('');
      }
    } else {
      const nameToUse = currentUser?.name || guestName.trim() || 'Guest Visitor';
      const emailToUse = currentUser?.email || guestContact.trim() || 'guest@michaelsresort.com';
      sendCustomerChatMessage({
        customerId: currentUser?.id || `GUEST-${emailToUse}`,
        customerName: nameToUse,
        customerEmail: emailToUse,
        customerPhone: currentUser?.phone || '',
        text
      });
      setInputText('');
    }
  };

  const activeAdminThread = liveChats.find((t) => t.id === (selectedAdminThreadId || liveChats[0]?.id));

  return (
    <>
      {showBackToTop && (
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          title="Back to Top"
          style={{
            position: 'fixed',
            bottom: 92,
            right: 24,
            width: 44,
            height: 44,
            borderRadius: '50%',
            background: '#0a4d68',
            color: '#fff',
            border: 'none',
            boxShadow: '0 6px 18px rgba(10,77,104,0.35)',
            cursor: 'pointer',
            zIndex: 990,
            fontSize: '1.1rem',
             fontWeight: 800
          }}
        >
          ↑
        </button>
      )}

      {/* Floating Concierge Button */}
      <button
        type="button"
        onClick={() => {
          const nextState = !isOpen;
          onToggle(nextState);
          if (nextState && customerThread && mode === 'live') {
            markChatRead(customerThread.id, 'customer');
          }
        }}
        title="Resort Virtual Concierge & Live Admin Chat"
        style={{
          position: 'fixed',
          bottom: 24,
          right: 24,
          width: 58,
          height: 58,
          borderRadius: '50%',
          background: 'linear-gradient(135deg, #0a4d68, #088395)',
          color: '#fff',
          border: '2px solid rgba(255,255,255,0.8)',
          boxShadow: '0 8px 25px rgba(10,77,104,0.45)',
          cursor: 'pointer',
          zIndex: 995,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontSize: '1.5rem'
        }}
      >
        {isOpen ? '✕' : '💬'}
        {unreadCount > 0 && !isOpen && (
          <span
            style={{
              position: 'absolute',
              top: -4,
              right: -4,
              background: '#ef4444',
              color: '#fff',
              borderRadius: 99,
              padding: '2px 7px',
              fontSize: '0.72rem',
              fontWeight: 800
            }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {/* Concierge Window */}
      {isOpen && (
        <div
          style={{
            position: 'fixed',
            bottom: 92,
            right: 24,
            width: 370,
            maxWidth: 'calc(100vw - 32px)',
            height: 510,
            maxHeight: 'calc(100vh - 120px)',
            background: '#ffffff',
            borderRadius: 18,
            boxShadow: '0 16px 45px rgba(6, 28, 44, 0.28)',
            border: '1px solid #cbd5e1',
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            zIndex: 998
          }}
        >
          {/* Header */}
          <div
            style={{
              background: 'linear-gradient(135deg, #062238 0%, #0a4d68 100%)',
              color: '#fff',
              padding: '14px 16px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}
          >
            <div>
              <div style={{ fontWeight: 800, fontSize: '0.95rem' }}>🏝️ Resort Concierge & Chat</div>
              <div style={{ fontSize: '0.74rem', opacity: 0.85 }}>
                ● Online • Instant Answers & Live Admin Support
              </div>
            </div>
            <button
              type="button"
              onClick={() => onToggle(false)}
              style={{ background: 'transparent', border: 'none', color: '#fff', fontSize: '1.1rem', cursor: 'pointer' }}
            >
              ✕
            </button>
          </div>

          {/* Mode Switcher Tabs */}
          <div style={{ display: 'flex', background: '#f1f5f9', borderBottom: '1px solid #e2e8f0' }}>
            <button
              type="button"
              onClick={() => setMode('bot')}
              style={{
                flex: 1,
                padding: '8px 6px',
                border: 'none',
                background: mode === 'bot' ? '#fff' : 'transparent',
                fontWeight: mode === 'bot' ? 700 : 500,
                color: mode === 'bot' ? '#0a4d68' : '#64748b',
                borderBottom: mode === 'bot' ? '2px solid #0a4d68' : 'none',
                fontSize: '0.78rem',
                cursor: 'pointer'
              }}
            >
              🤖 Concierge
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('live');
                if (customerThread) markChatRead(customerThread.id, 'customer');
              }}
              style={{
                flex: 1,
                padding: '8px 6px',
                border: 'none',
                background: mode === 'live' ? '#fff' : 'transparent',
                fontWeight: mode === 'live' ? 700 : 500,
                color: mode === 'live' ? '#0a4d68' : '#64748b',
                borderBottom: mode === 'live' ? '2px solid #0a4d68' : 'none',
                fontSize: '0.78rem',
                cursor: 'pointer'
              }}
            >
              👩‍💼 Live Admin {unreadCount > 0 ? `(${unreadCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => setMode('sms')}
              style={{
                flex: 1,
                padding: '8px 6px',
                border: 'none',
                background: mode === 'sms' ? '#fff' : 'transparent',
                fontWeight: mode === 'sms' ? 700 : 500,
                color: mode === 'sms' ? '#0a4d68' : '#64748b',
                borderBottom: mode === 'sms' ? '2px solid #0a4d68' : 'none',
                fontSize: '0.78rem',
                cursor: 'pointer'
              }}
            >
              📱 SMS ({smsNotifications.length})
            </button>
          </div>

          {/* Body */}
          <div style={{ flex: 1, padding: 12, overflowY: 'auto', background: '#f8fafc', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {mode === 'bot' && (
              <>
                {botMessages.map((m, i) => (
                  <div
                    key={i}
                    style={{
                      alignSelf: m.sender === 'user' ? 'flex-end' : 'flex-start',
                      background: m.sender === 'user' ? '#0a4d68' : '#ffffff',
                      color: m.sender === 'user' ? '#ffffff' : '#1e293b',
                      padding: '10px 12px',
                      borderRadius: 12,
                      maxWidth: '85%',
                      fontSize: '0.84rem',
                      lineHeight: 1.45,
                      border: m.sender === 'user' ? 'none' : '1px solid #e2e8f0'
                    }}
                  >
                    {m.text}
                  </div>
                ))}

                {/* Quick Chips */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 4 }}>
                  {['Rates', 'Hours', 'Inclusions', 'Downpayment', 'Location', 'Check Status', 'Talk to Admin', 'Book Now'].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      onClick={() => handleChipClick(chip)}
                      style={{
                        padding: '5px 10px',
                        borderRadius: 99,
                        border: '1px solid #bae6fd',
                        background: '#f0f9ff',
                        color: '#0369a1',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        cursor: 'pointer'
                      }}
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </>
            )}

            {mode === 'live' && (
              <>
                {portal === 'admin' || currentUser?.role === 'admin' ? (
                  <div>
                    <div style={{ marginBottom: 8 }}>
                      <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#475569' }}>Select Customer Thread:</label>
                      <select
                        className="form-control"
                        style={{ marginTop: 4, padding: '6px 8px', fontSize: '0.8rem' }}
                        value={activeAdminThread?.id || ''}
                        onChange={(e) => {
                          setSelectedAdminThreadId(e.target.value);
                          markChatRead(e.target.value, 'admin');
                        }}
                      >
                        {liveChats.length === 0 && <option value="">No customer chats yet</option>}
                        {liveChats.map((t) => (
                          <option key={t.id} value={t.id}>
                            {t.customerName} ({t.messages?.length || 0} msgs)
                          </option>
                        ))}
                      </select>
                    </div>
                    {activeAdminThread ? (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {(activeAdminThread.messages || []).map((m) => (
                          <div
                            key={m.id}
                            style={{
                              alignSelf: m.sender === 'admin' ? 'flex-end' : 'flex-start',
                              background: m.sender === 'admin' ? '#0a4d68' : '#fff',
                              color: m.sender === 'admin' ? '#fff' : '#0f172a',
                              padding: '8px 12px',
                              borderRadius: 10,
                              maxWidth: '85%',
                              fontSize: '0.82rem',
                              border: m.sender === 'admin' ? 'none' : '1px solid #cbd5e1'
                            }}
                          >
                            <div style={{ fontSize: '0.7rem', opacity: 0.75, marginBottom: 2 }}>{m.senderName}</div>
                            {m.text}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-muted" style={{ fontSize: '0.82rem', textAlign: 'center', marginTop: 24 }}>
                        No active customer inquiries yet.
                      </p>
                    )}
                  </div>
                ) : (
                  <>
                    {!currentUser && !customerThread && (
                      <div style={{ background: '#fff', padding: 10, borderRadius: 10, border: '1px solid #e2e8f0', marginBottom: 6 }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, marginBottom: 6, color: '#0f172a' }}>
                          Introduce yourself to Resort Admin:
                        </div>
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Your Name"
                          style={{ marginBottom: 6, padding: '6px 10px', fontSize: '0.8rem' }}
                          value={guestName}
                          onChange={(e) => setGuestName(e.target.value)}
                        />
                        <input
                          type="text"
                          className="form-control"
                          placeholder="Email or Mobile Number"
                          style={{ padding: '6px 10px', fontSize: '0.8rem' }}
                          value={guestContact}
                          onChange={(e) => setGuestContact(e.target.value)}
                        />
                      </div>
                    )}
                    {customerThread?.messages?.length ? (
                      customerThread.messages.map((m) => (
                        <div
                          key={m.id}
                          style={{
                            alignSelf: m.sender === 'customer' ? 'flex-end' : 'flex-start',
                            background: m.sender === 'customer' ? '#0a4d68' : '#ffffff',
                            color: m.sender === 'customer' ? '#ffffff' : '#0f172a',
                            padding: '9px 12px',
                            borderRadius: 12,
                            maxWidth: '85%',
                            fontSize: '0.83rem',
                            border: m.sender === 'customer' ? 'none' : '1px solid #cbd5e1'
                          }}
                        >
                          <div style={{ fontSize: '0.68rem', opacity: 0.75, marginBottom: 2 }}>{m.senderName}</div>
                          {m.text}
                        </div>
                      ))
                    ) : (
                      <div style={{ padding: 14, background: '#f0f9ff', borderRadius: 12, fontSize: '0.82rem', color: '#0369a1' }}>
                        👋 Send a direct message to <strong>Frances Claire (Resort Admin)</strong>! Your message will appear immediately in the Admin Portal.
                      </div>
                    )}
                  </>
                )}
              </>
            )}

            {mode === 'sms' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {smsNotifications.length === 0 ? (
                  <p className="text-muted" style={{ textAlign: 'center', fontSize: '0.82rem', marginTop: 20 }}>
                    No SMS alerts dispatched yet.
                  </p>
                ) : (
                  smsNotifications.slice(0, 8).map((s) => (
                    <div key={s.id} style={{ background: '#fff', padding: 10, borderRadius: 10, border: '1px solid #e2e8f0', fontSize: '0.78rem' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, color: '#0a4d68', marginBottom: 4 }}>
                        <span>{s.type}</span>
                        <span style={{ fontSize: '0.7rem', color: '#64748b' }}>{s.sentAt}</span>
                      </div>
                      <div style={{ color: '#334155' }}>{s.message}</div>
                    </div>
                  ))
                )}
              </div>
            )}
            <div ref={chatEndRef} />
          </div>

          {/* Input Footer */}
          {mode !== 'sms' && (
            <form
              onSubmit={handleSendMessage}
              style={{
                display: 'flex',
                gap: 6,
                padding: 10,
                background: '#fff',
                borderTop: '1px solid #e2e8f0'
              }}
            >
              <input
                type="text"
                className="form-control"
                style={{ fontSize: '0.84rem', padding: '8px 12px' }}
                placeholder={mode === 'live' ? 'Message Resort Admin...' : 'Ask the Virtual Concierge...'}
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
              />
              <button type="submit" className="btn btn-primary btn-sm" style={{ padding: '0 14px' }}>
                Send
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}

window.MPRChatbotWidget = { ChatbotWidget };

