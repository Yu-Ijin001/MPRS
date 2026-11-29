import { NextResponse } from 'next/server';

/**
 * Next.js Full-Stack Server API Route: POST /api/sms/send
 * Dispatches SMS messages server-side (TextBee, Semaphore PH, or TiDB Notification Service)
 * so your SMS API keys remain secure on the server.
 */
export async function POST(request) {
  try {
    const body = await request.json();
    const {
      provider = process.env.SMS_PROVIDER || 'TextBee',
      deviceId = process.env.TEXTBEE_DEVICE_ID || '',
      apiKey = process.env.TEXTBEE_API_KEY || process.env.SMS_API_KEY || '',
      senderName = process.env.SMS_SENDER_NAME || 'MICHAELS',
      recipient = 'Guest Customer',
      phone,
      type = 'Booking Notification',
      message
    } = body;

    if (!phone || !message) {
      return NextResponse.json(
        { ok: false, error: 'Recipient phone number and SMS message are required.' },
        { status: 400 }
      );
    }

    // Server-side SQL Injection & XSS check on SMS inputs
    const wafRegex = /(?:'|"|\b)\s*(?:OR|AND)\s+['"\d\w]+\s*=\s*['"\d\w]+|\bUNION\s+(?:ALL\s+)?SELECT\b|;\s*(?:DROP|DELETE|TRUNCATE|ALTER)\s+TABLE|<\s*\/?\s*script\b/i;
    if (wafRegex.test(String(recipient)) || wafRegex.test(String(phone)) || wafRegex.test(String(message))) {
      return NextResponse.json(
        { ok: false, error: 'Security Shield Blocked: Malicious SQL Injection or XSS payload rejected.' },
        { status: 400 }
      );
    }

    let externalProviderResult = null;

    // 1A. Live Dispatch via TextBee Cloud Gateway (https://api.textbee.dev/api/v1/gateway/send-sms)
    if (apiKey && deviceId && provider.toLowerCase().includes('textbee')) {
      const digits = String(phone).replace(/\D/g, '');
      const e164Phone = digits.startsWith('09') && digits.length === 11
        ? '+63' + digits.substring(1)
        : (digits.startsWith('9') && digits.length === 10
          ? '+63' + digits
          : (digits.startsWith('63') && digits.length >= 11 ? '+' + digits : String(phone).trim()));

      const tbRes = await fetch('https://api.textbee.dev/api/v1/gateway/send-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': apiKey.trim()
        },
        body: JSON.stringify({
          recipients: [e164Phone],
          message,
          deviceId: deviceId.trim()
        }),
        signal: AbortSignal.timeout(10000)
      });
      externalProviderResult = await tbRes.json().catch(() => ({ ok: tbRes.ok, status: tbRes.status }));
    }

    // 1B. Optional Live Dispatch via Semaphore PH API if API Key is provided
    if (apiKey && provider.toLowerCase().includes('semaphore')) {
      const formParams = new URLSearchParams();
      formParams.append('apikey', apiKey);
      formParams.append('number', phone);
      formParams.append('message', message);
      formParams.append('sendername', senderName);

      const semRes = await fetch('https://api.semaphore.co/api/v4/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formParams.toString()
      });
      externalProviderResult = await semRes.json().catch(() => ({ status: semRes.status }));
    }

    // 2. Sync SMS Log to Spring Boot TiDB Notification Microservice (:8080/api/notifications/sms/send)
    const gatewayBaseUrl = process.env.NEXT_PUBLIC_API_GATEWAY_URL || 'http://localhost:8080';
    try {
      await fetch(`${gatewayBaseUrl}/api/notifications/sms/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipient,
          phone,
          type,
          channel: `Next.js SMS API (${provider})`,
          message
        })
      });
    } catch (syncErr) {
      // Continues gracefully if Spring Boot gateway is offline
    }

    return NextResponse.json({
      ok: true,
      status: 'Sent',
      provider,
      senderName,
      recipient,
      phone,
      message,
      externalProviderResult,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    return NextResponse.json(
      { ok: false, error: err?.message || 'Failed to dispatch SMS.' },
      { status: 500 }
    );
  }
}

