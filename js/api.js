/**
 * Michael's Private Resort Booking Management System (MPRBMS)
 * Backend API Client & TiDB Cloud Sync Layer
 * Uses Same-Origin Relative Reverse-Proxy (/api/v1) in Production/Hosting to hide internal IPs & Ports
 */

const MPRApi = {
  // Use relative path '/api/v1' on live hosting/Docker Nginx to hide backend IPs/ports;
  // automatically falls back to local gateway during VS Code Live Server development.
  BASE_URL: (typeof window !== 'undefined' &&
    window.location &&
    window.location.protocol !== 'file:' &&
    (window.location.port === '3000' ||
      (window.location.port !== '5500' &&
        window.location.port !== '5501' &&
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1')))
    ? '/api/v1'
    : 'http://localhost:8080/api/v1',
  CLOUD_FALLBACK_URL: 'https://mpr-gateway-auth.onrender.com/api/v1',
  online: false,
  _healthCheckPromise: null,
  token: localStorage.getItem('mprbms_jwt_token') || null,

  redactIpAndPorts(str) {
    if (typeof str !== 'string') return str;
    return str
      .replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{2,5})?\b/g, '[IP-PROTECTED]')
      .replace(/https?:\/\/localhost(?::\d{2,5})?/gi, '[GATEWAY-PROTECTED]');
  },

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('mprbms_jwt_token', token);
    } else {
      localStorage.removeItem('mprbms_jwt_token');
    }
  },

  getHeaders() {
    const headers = { 'Content-Type': 'application/json' };
    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }
    return headers;
  },

  async request(endpoint, options = {}) {
    // Inspect endpoint & payload for SQL Injection / XSS before sending over the network
    if (typeof window !== 'undefined' && window.MPRSecurity) {
      const urlThreat = window.MPRSecurity.detectMaliciousInput(decodeURIComponent(endpoint || ''), 'API Endpoint Query');
      let bodyThreat = null;
      if (options.body) {
        try {
          const parsedBody = typeof options.body === 'string' ? JSON.parse(options.body) : options.body;
          // For system-generated HTML email templates (/notifications/email/send), inspect metadata fields without false-triggering on HTML hex colors like "#0d5c3a"
          const payloadToInspect = (endpoint === '/notifications/email/send' && parsedBody && typeof parsedBody === 'object')
            ? { ...parsedBody, body: '' }
            : parsedBody;
          bodyThreat = window.MPRSecurity.inspectPayload(payloadToInspect, 'API Request Body');
        } catch {
          bodyThreat = window.MPRSecurity.detectMaliciousInput(options.body, 'API Request Body');
        }
      }
      const threat = urlThreat || bodyThreat;
      if (threat) {
        window.MPRSecurity.logSecurityIncident(threat, `API Request (${options.method || 'GET'} ${endpoint})`);
        window.MPRSecurity.notifyBlocked(threat);
        return {
          ok: false,
          status: 400,
          error: `Security Shield Blocked: ${threat.type} detected in ${threat.field}.`,
          blockedByWaf: true
        };
      }
    }

    const url = `${this.BASE_URL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        ...this.getHeaders(),
        ...(options.headers || {})
      }
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), options.timeout || 25000);
    config.signal = controller.signal;

    try {
      const response = await fetch(url, config);
      clearTimeout(timeout);
      this.online = true;

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        const rawErr = (data && (data.error || data.message)) || `HTTP ${response.status}`;
        return {
          ok: false,
          status: response.status,
          error: this.redactIpAndPorts(rawErr),
          data
        };
      }
      return { ok: true, status: response.status, data };
    } catch (err) {
      clearTimeout(timeout);
      // Backend is unreachable or timed out
      this.online = false;
      return { ok: false, error: this.redactIpAndPorts(err.message || 'Network error'), offline: true };
    }
  },

  updateStatusUi(state) {
    const badge = document.getElementById('tidb-status-badge');
    const text = document.getElementById('tidb-status-text');
    if (!badge || !text) return;
    if (state === 'connecting') {
      badge.classList.remove('offline');
      text.textContent = 'Connecting TiDB...';
      badge.title = 'Waking up API Gateway & connecting to TiDB Cloud...';
    } else if (state) {
      badge.classList.remove('offline');
      text.textContent = 'TiDB Cloud Online';
      badge.title = 'Connected to TiDB Cloud via Encrypted API Gateway';
    } else {
      badge.classList.add('offline');
      text.textContent = 'Local Storage Mode';
      badge.title = 'Backend unreachable. Click to retry TiDB Cloud connection.';
    }
  },

  /**
   * Health check to detect if Spring Cloud Gateway & TiDB Cloud backend is active.
   * Uses a generous timeout for Render cold starts and automatically falls back
   * to the live cloud gateway when local localhost:8080 is not running.
   */
  async checkHealth() {
    if (this._healthCheckPromise) return this._healthCheckPromise;

    this._healthCheckPromise = (async () => {
      try {
        if (!this.online) {
          this.updateStatusUi('connecting');
        }
        const isLocalGateway = this.BASE_URL.startsWith('http://localhost:8080') && Boolean(this.CLOUD_FALLBACK_URL);
        let res = await this.request('/operations/dashboard-stats', {
          method: 'GET',
          timeout: isLocalGateway ? 3500 : 15000
        });

        // If running locally (Live Server / file://) and localhost:8080 is offline,
        // automatically switch to the live Render Cloud Gateway connected to TiDB Cloud.
        if (!res.ok && res.offline && isLocalGateway) {
          console.log('[TiDB Cloud] Local gateway offline. Switching automatically to live Cloud Gateway...');
          this.BASE_URL = this.CLOUD_FALLBACK_URL;
          res = await this.request('/operations/dashboard-stats', { method: 'GET', timeout: 18000 });
        }

        this.online = Boolean(res.ok);
        this.updateStatusUi(this.online);
        window.dispatchEvent(new CustomEvent('mpr-backend-status', { detail: { online: this.online } }));
        return this.online;
      } catch {
        this.online = false;
        this.updateStatusUi(false);
        window.dispatchEvent(new CustomEvent('mpr-backend-status', { detail: { online: false } }));
        return false;
      } finally {
        this._healthCheckPromise = null;
      }
    })();

    return this._healthCheckPromise;
  },

  // ---------------------------------------------------------------------------
  // AUTH SERVICE (Port 8081 via Gateway)
  // ---------------------------------------------------------------------------
  async login(identifier, password) {
    const res = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identity: identifier, identifier, password })
    });
    if (res.ok && res.data && res.data.token) {
      this.setToken(res.data.token);
    }
    return res;
  },

  async register(userData) {
    const res = await this.request('/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    if (res.ok && res.data && res.data.token) {
      this.setToken(res.data.token);
    }
    return res;
  },

  async socialLogin(profile) {
    const res = await this.request('/auth/social-login', {
      method: 'POST',
      body: JSON.stringify({
        provider: profile.provider,
        uid: profile.uid,
        email: profile.email,
        name: profile.name,
        phone: profile.phone || ''
      })
    });
    if (res.ok && res.data && res.data.token) {
      this.setToken(res.data.token);
    }
    return res;
  },

  async initiateGoogleVerification(idToken) {
    return this.request('/auth/google/initiate-verification', {
      method: 'POST',
      body: JSON.stringify({ idToken }),
      timeout: 15000
    });
  },

  async verifyGoogleCode(verificationToken, code) {
    const res = await this.request('/auth/google/verify-code', {
      method: 'POST',
      body: JSON.stringify({ verificationToken, code }),
      timeout: 15000
    });
    if (res.ok && res.data && res.data.token) {
      this.setToken(res.data.token);
    }
    return res;
  },

  async resendGoogleCode(verificationToken) {
    return this.request('/auth/google/resend-code', {
      method: 'POST',
      body: JSON.stringify({ verificationToken }),
      timeout: 15000
    });
  },

  async getCurrentUser() {
    return this.request('/auth/me', { method: 'GET' });
  },

  async updateProfile(updates) {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(updates)
    });
  },

  async changePassword(currentPassword, newPassword) {
    return this.request('/auth/password', {
      method: 'PUT',
      body: JSON.stringify({ currentPassword, newPassword })
    });
  },

  async requestPasswordResetCode(identity) {
    return this.request('/auth/forgot-password/request-code', {
      method: 'POST',
      body: JSON.stringify({ identity })
    });
  },

  async resetPassword(identity, newPassword) {
    return this.request('/auth/reset-password', {
      method: 'POST',
      body: JSON.stringify({ identity, newPassword })
    });
  },

  // ---------------------------------------------------------------------------
  // RESERVATION SERVICE (Port 8082 via Gateway)
  // ---------------------------------------------------------------------------
  async getReservations(search = '', status = '') {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (status && status !== 'all') params.append('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/reservations${qs}`, { method: 'GET' });
  },

  async checkDateAvailable(dateStr) {
    return this.request(`/reservations/check-date?date=${encodeURIComponent(dateStr)}`, { method: 'GET' });
  },

  async createReservation(res) {
    const payload = {
      bookingRef: res.id || res.bookingRef,
      userId: res.userId || 'USR-ADMIN',
      customerName: res.customerName,
      email: res.email,
      phone: res.phone,
      date: res.date,
      guestCount: Number(res.guests) || 15,
      paymentType: res.amountPaid >= res.totalAmount ? 'full' : 'downpayment',
      paymentMethod: res.paymentMethod || 'GCash',
      status: res.status || 'Pending',
      specialRequests: res.notes || res.specialRequests || ''
    };
    return this.request('/reservations', {
      method: 'POST',
      body: JSON.stringify(payload)
    });
  },

  async deleteReservation(bookingRef) {
    try {
      await this.request(`/payments/booking/${encodeURIComponent(bookingRef)}`, { method: 'DELETE' });
    } catch (e) {
      console.warn('[TiDB Cloud] Clean payments note:', e);
    }
    return this.request(`/reservations/${encodeURIComponent(bookingRef)}`, { method: 'DELETE' });
  },

  async purgeReservations() {
    return this.request('/reservations', { method: 'DELETE' });
  },

  async rescheduleReservation(bookingRef, newDate, reason = 'Customer request') {
    return this.request(`/reservations/${encodeURIComponent(bookingRef)}/reschedule`, {
      method: 'PUT',
      body: JSON.stringify({ newDate, reason })
    });
  },

  async cancelReservation(bookingRef, reason = 'Customer cancellation') {
    return this.request(`/reservations/${encodeURIComponent(bookingRef)}/cancel`, {
      method: 'PUT',
      body: JSON.stringify({ reason })
    });
  },

  async updateReservationStatus(bookingRef, status, paymentStatus) {
    return this.request(`/reservations/${encodeURIComponent(bookingRef)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status, paymentStatus })
    });
  },

  // ---------------------------------------------------------------------------
  // PAYMENT SERVICE (Port 8083 via Gateway)
  // ---------------------------------------------------------------------------
  async getPayments(search = '', status = '') {
    const params = new URLSearchParams();
    if (search) params.append('search', search);
    if (status) params.append('status', status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    return this.request(`/payments${qs}`, { method: 'GET' });
  },

  async deletePayment(paymentRef) {
    return this.request(`/payments/${encodeURIComponent(paymentRef)}`, { method: 'DELETE' });
  },

  async purgePayments() {
    return this.request('/payments', { method: 'DELETE' });
  },

  async processPayment(paymentReq) {
    return this.request('/payments/process', {
      method: 'POST',
      body: JSON.stringify(paymentReq)
    });
  },

  async collectBalance(bookingRef, amount, method = 'Cash') {
    return this.request(`/payments/${encodeURIComponent(bookingRef)}/collect-balance`, {
      method: 'POST',
      body: JSON.stringify({ amount, method })
    });
  },

  async getReceipt(bookingRef) {
    return this.request(`/receipts/${encodeURIComponent(bookingRef)}`, { method: 'GET' });
  },

  // ---------------------------------------------------------------------------
  // NOTIFICATION SERVICE (Port 8084 via Gateway)
  // ---------------------------------------------------------------------------
  async getSmsLogs() {
    return this.request('/notifications/sms', { method: 'GET' });
  },

  async sendEmail(req) {
    return this.request('/notifications/email/send', {
      method: 'POST',
      timeout: 45000,
      body: JSON.stringify(req)
    });
  },

  async sendSms(req) {
    return this.request('/notifications/sms/send', {
      method: 'POST',
      body: JSON.stringify(req)
    });
  },

  async sendOtp(req) {
    return this.request('/notifications/otp/send', {
      method: 'POST',
      body: JSON.stringify(req)
    });
  },

  async verifyOtp(req) {
    return this.request('/notifications/otp/verify', {
      method: 'POST',
      body: JSON.stringify(req)
    });
  },

  async getTwilioStatus() {
    return this.request('/notifications/twilio-status', { method: 'GET' });
  },

  async getAdminAlerts() {
    return this.request('/notifications/admin-alerts', { method: 'GET' });
  },

  async markAlertRead(alertRef) {
    return this.request(`/notifications/admin-alerts/${encodeURIComponent(alertRef)}/read`, { method: 'PUT' });
  },

  async markAllAlertsRead() {
    return this.request('/notifications/admin-alerts/read-all', { method: 'PUT' });
  },

  async deleteAlert(alertRef) {
    return this.request(`/notifications/admin-alerts/${encodeURIComponent(alertRef)}`, { method: 'DELETE' });
  },

  // ---------------------------------------------------------------------------
  // CUSTOMER SERVICE (Port 8085 via Gateway)
  // ---------------------------------------------------------------------------
  async getCustomers(search = '') {
    const qs = search ? `?search=${encodeURIComponent(search)}` : '';
    return this.request(`/customers${qs}`, { method: 'GET' });
  },

  async upsertCustomer(req) {
    return this.request('/customers/upsert', {
      method: 'POST',
      body: JSON.stringify(req)
    });
  },

  async updateCustomer(customerRef, req) {
    return this.request(`/customers/${encodeURIComponent(customerRef)}`, {
      method: 'PUT',
      body: JSON.stringify(req)
    });
  },

  async deleteCustomer(customerRef) {
    return this.request(`/customers/${encodeURIComponent(customerRef)}`, {
      method: 'DELETE'
    });
  },

  async purgeCustomers() {
    return this.request('/customers', {
      method: 'DELETE'
    });
  },

  // ---------------------------------------------------------------------------
  // OPERATIONS SERVICE (Port 8086 via Gateway)
  // ---------------------------------------------------------------------------
  async getFacilities() {
    return this.request('/operations/facilities', { method: 'GET' });
  },

  async updateFacilityStatus(facilityId, status) {
    return this.request(`/operations/facilities/${encodeURIComponent(facilityId)}/status`, {
      method: 'PUT',
      body: JSON.stringify({ status })
    });
  },

  async getSettings() {
    return this.request('/operations/settings', { method: 'GET' });
  },

  async updateSettings(settingsMap) {
    return this.request('/operations/settings', {
      method: 'PUT',
      body: JSON.stringify(settingsMap)
    });
  },

  async getDashboardStats() {
    return this.request('/operations/dashboard-stats', { method: 'GET' });
  }
};

// Global export
window.MPRApi = MPRApi;
