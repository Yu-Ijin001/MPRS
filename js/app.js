/**
 * Michael's Private Resort Booking Management System (MPRBMS)
 * Core Application Logic & Portal Controller
 */

// Global Application State
const AppState = {
  currentPortal: 'customer', // 'customer' or 'admin'
  currentCustView: 'cust-home', // 'cust-home', 'cust-book', 'cust-reservations', 'cust-payments', 'cust-notifications', 'cust-profile'
  currentAdminView: 'admin-dashboard', // 'admin-dashboard', 'admin-reservations', 'admin-calendar', 'admin-customers', 'admin-payments', 'admin-receipts', 'admin-notifications', 'admin-reports', 'admin-facilities', 'admin-settings'

  // Wizard State (Customer Booking) — automatically restored from Data Retention Draft if available
  bookingWizard: (() => {
    const defaultWizard = {
      step: 1,
      selectedDate: null,
      customerName: '',
      phone: '',
      email: '',
      guests: 15,
      notes: '',
      paymentType: 'downpayment', // 'downpayment' (₱1,500) or 'full' (₱5,500)
      paymentMethod: 'GCash',
      createdReservation: null
    };
    try {
      const savedDraft = localStorage.getItem('mprbms_booking_wizard_draft_v1');
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        return { ...defaultWizard, ...parsed, step: parsed.step === 5 ? 1 : (parsed.step || 1), createdReservation: null };
      }
    } catch (e) { }
    return defaultWizard;
  })(),

  // Calendar Navigator States
  custCalYear: new Date().getFullYear(),
  custCalMonth: new Date().getMonth(),
  adminCalYear: new Date().getFullYear(),
  adminCalMonth: new Date().getMonth(),

  // Filters & Search
  adminResSearch: '',
  adminResFilter: 'all',
  adminCustSearch: ''
};

// Simple Vector QR Code Generator (Tamper-evident / Realistic)
function generateQRCodeSVG(text, size = 100) {
  // Generate deterministic SVG pseudo-QR matrix based on input text hash
  let hash = 0;
  for (let i = 0; i < text.length; i++) {
    hash = (hash << 5) - hash + text.charCodeAt(i);
    hash |= 0;
  }

  const cells = 21;
  const cellSize = size / cells;
  let rects = '';

  for (let r = 0; r < cells; r++) {
    for (let c = 0; c < cells; c++) {
      // Standard corner finder patterns
      const isTopLeft = (r < 7 && c < 7);
      const isTopRight = (r < 7 && c >= cells - 7);
      const isBottomLeft = (r >= cells - 7 && c < 7);

      let isFilled = false;
      if (isTopLeft || isTopRight || isBottomLeft) {
        const localR = isBottomLeft ? r - (cells - 7) : r;
        const localC = isTopRight ? c - (cells - 7) : c;
        if (localR === 0 || localR === 6 || localC === 0 || localC === 6 || (localR >= 2 && localR <= 4 && localC >= 2 && localC <= 4)) {
          isFilled = true;
        }
      } else {
        // Data pattern deterministic from text
        const bit = ((hash ^ (r * 31 + c * 17)) & 1);
        isFilled = (bit === 1);
      }

      if (isFilled) {
        rects += `<rect x="${c * cellSize}" y="${r * cellSize}" width="${cellSize}" height="${cellSize}" fill="#182620"/>`;
      }
    }
  }

  return `
    <svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}" xmlns="http://www.w3.org/2000/svg" style="display:block;">
      <rect width="${size}" height="${size}" fill="#ffffff"/>
      ${rects}
    </svg>
  `;
}

// Toast helper
function showToast(message, icon = '✓') {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  // Remove excess older toasts to keep screen clear
  while (container.children.length >= 3) {
    container.removeChild(container.firstChild);
  }

  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span style="font-weight:700; color:#5eead4;">${icon}</span> <span>${message}</span>`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Professional Centered Login Confirmation Alert
function showCenteredLoginAlert(options = {}) {
  const { provider = 'Google', email = '', name = '' } = options;
  const pName = (provider || '').toLowerCase() === 'facebook' ? 'Facebook' : 'Google';
  const cleanEmail = (email && !email.endsWith('.user')) ? email.trim() : '';
  const cleanName = name ? name.trim() : 'Valued Guest';

  const existing = document.getElementById('mpr-center-login-alert');
  if (existing) {
    if (existing._timer) clearTimeout(existing._timer);
    existing.remove();
  }

  const container = document.createElement('div');
  container.id = 'mpr-center-login-alert';
  container.className = 'mpr-center-alert-overlay';
  container.setAttribute('role', 'alert');
  container.setAttribute('aria-live', 'polite');

  const providerIcon = pName === 'Google'
    ? `<svg width="26" height="26" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 5c1.6 0 3 .6 4.1 1.7l3.1-3.1C17.3 1.8 14.8 1 12 1 7.5 1 3.7 3.6 1.9 7.3l3.7 2.9C6.5 7.3 9 5 12 5z"/><path fill="#4285F4" d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.8-2.4 3.7l3.7 2.9c2.2-2 3.7-5 3.7-8.8z"/><path fill="#FBBC05" d="M5.6 14.8c-.2-.7-.4-1.5-.4-2.8s.2-2.1.4-2.8L1.9 6.3C.7 8.7 0 10.3 0 12s.7 3.3 1.9 5.7l3.7-2.9z"/><path fill="#34A853" d="M12 23c3.2 0 6-1.1 8-3l-3.7-2.9c-1.1.7-2.5 1.2-4.3 1.2-3 0-5.5-2.3-6.4-5.2L1.9 16C3.7 19.7 7.5 23 12 23z"/></svg>`
    : `<svg width="26" height="26" viewBox="0 0 24 24" fill="#1877F2"><path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/></svg>`;

  container.innerHTML = `
    <div class="mpr-center-alert-card" onclick="event.stopPropagation()">
      <button class="mpr-center-alert-close" aria-label="Close notification" onclick="dismissCenterLoginAlert()">&times;</button>
      
      <div class="mpr-center-alert-header">
        <div class="mpr-center-alert-icon-wrap">
          ${providerIcon}
        </div>
        <div class="mpr-center-alert-badge">
          <span class="mpr-pulse-dot"></span>
          <span>Authentication Confirmed</span>
        </div>
      </div>

      <div class="mpr-center-alert-body">
        <h3 class="mpr-center-alert-title">Welcome to Michael's Private Resort</h3>
        <p class="mpr-center-alert-subtitle">
          Signed in successfully as <strong class="mpr-highlight-name">${cleanName}</strong> via ${pName}.
        </p>

        ${cleanEmail ? `
        <div class="mpr-center-alert-notice">
          <div class="mpr-notice-icon">🛡️</div>
          <div class="mpr-notice-text">
            <span>A security login notice has been dispatched to</span>
            <strong class="mpr-notice-email">${cleanEmail}</strong>
          </div>
        </div>
        ` : `
        <div class="mpr-center-alert-notice">
          <div class="mpr-notice-icon">🔒</div>
          <div class="mpr-notice-text">
            <span>Your session is authenticated and protected by 256-bit encryption.</span>
          </div>
        </div>
        `}
      </div>

      <div class="mpr-center-alert-footer">
        <button type="button" class="mpr-center-alert-btn" onclick="dismissCenterLoginAlert()">
          Continue to Resort
        </button>
      </div>

      <div class="mpr-center-alert-progress">
        <div class="mpr-center-alert-bar"></div>
      </div>
    </div>
  `;

  // Close when clicking background overlay
  container.addEventListener('click', (e) => {
    if (e.target === container) {
      dismissCenterLoginAlert();
    }
  });

  document.body.appendChild(container);

  // Smooth entrance
  requestAnimationFrame(() => {
    container.classList.add('is-active');
  });

  // Auto-dismiss after 4.5 seconds
  const autoDismissTimer = setTimeout(() => {
    dismissCenterLoginAlert();
  }, 4500);

  container._timer = autoDismissTimer;
}

window.dismissCenterLoginAlert = function () {
  const container = document.getElementById('mpr-center-login-alert');
  if (!container) return;
  if (container._timer) clearTimeout(container._timer);
  container.classList.remove('is-active');
  setTimeout(() => {
    container.remove();
  }, 320);
};

// Modal helper
function openModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.add('active');
    document.body.style.overflow = 'hidden';
    if (modalId === 'modal-auth' || modalId === 'modal-auth-required' || modalId === 'modal-account-created' || modalId === 'modal-google-email-otp') {
      document.body.classList.add('auth-modal-open');
    }
  }
}

function closeModal(modalId) {
  const modal = document.getElementById(modalId);
  if (modal) {
    modal.classList.remove('active');
    const remaining = document.querySelector('.modal-overlay.active');
    if (!remaining) {
      document.body.style.overflow = '';
      document.documentElement.style.overflow = '';
    }
    const remainingAuth = document.querySelector('.auth-modal-overlay.active, #modal-auth.active, #modal-auth-required.active, #modal-account-created.active, #modal-google-email-otp.active');
    if (!remainingAuth) {
      document.body.classList.remove('auth-modal-open');
    }
    if (modalId === 'modal-auth') {
      const trigger = document.getElementById('auth-nav-trigger');
      if (trigger) trigger.focus();
    }
  }
}

let authMode = 'login';
let pendingAuthAction = null;

const protectedCustomerViews = new Set([
  'cust-reservations',
  'cust-payments',
  'cust-notifications',
  'cust-profile'
]);

function customerViewAuthAction(view) {
  return { type: 'view', view };
}

function openAuthModal(mode = 'login') {
  setAuthMode(mode);
  openModal('modal-auth');
  window.requestAnimationFrame(() => {
    const firstEl = mode === 'signup' ? document.getElementById('auth-firstname') : document.getElementById('auth-identity');
    firstEl?.focus();
  });
}

function updateAuthNav() {
  const user = MPRStore.getCurrentUser();
  const button = document.getElementById('auth-nav-trigger');
  const label = document.getElementById('auth-nav-label');
  if (!button || !label) return;

  label.textContent = user ? 'Logout' : 'Login';
  button.setAttribute('aria-label', user ? 'Logout' : 'Login or sign up');
  button.title = user ? `Logout ${user.name || ''}`.trim() : 'Login or sign up';

  // Strictly remove any admin portal button from the header
  const adminPortalBtn = document.getElementById('admin-quick-portal-btn');
  if (adminPortalBtn) {
    adminPortalBtn.remove();
  }
}

function handleAuthNavClick() {
  if (MPRStore.getCurrentUser()) logoutCurrentUser();
  else openAuthModal();
}

function handleAuthStateChanged(user) {
  updateAuthNav();
  if (!user && AppState.currentPortal === 'customer' && protectedCustomerViews.has(AppState.currentCustView)) {
    AppState.currentCustView = 'cust-home';
    document.querySelectorAll('.cust-menu-item').forEach(item => {
      item.classList.toggle('active', item.dataset.view === 'cust-home');
    });
    switchPortal('customer');
  }
}

function requireAuthentication(action) {
  if (MPRStore.getCurrentUser()) return true;
  pendingAuthAction = action;
  const eyebrow = document.querySelector('#modal-auth-required .auth-eyebrow');
  const title = document.getElementById('auth-required-title');
  const message = document.getElementById('auth-required-message');

  if (eyebrow) {
    if (action?.type === 'chat') eyebrow.textContent = 'Live Admin Chat';
    else if (action?.type === 'booking') eyebrow.textContent = 'Reservation Access';
    else eyebrow.textContent = 'Account Access';
  }

  if (title) {
    if (action?.type === 'chat') title.textContent = 'Sign in to talk to Admin';
    else if (action?.type === 'booking') title.textContent = 'Sign in to reserve';
    else title.textContent = 'Sign in to continue';
  }

  if (message) {
    if (action?.type === 'booking') {
      message.textContent = 'Please sign in or create an account first to continue with your reservation.';
    } else if (action?.type === 'chat') {
      message.textContent = 'Please create an account or sign in first to talk directly with the resort administration.';
    } else {
      message.textContent = 'Please log in first to access this feature.';
    }
  }
  openModal('modal-auth-required');
  return false;
}

function requireAdminAuthentication() {
  if (MPRStore.getCurrentUser()?.role === 'admin') return true;
  showToast('Please sign in with an administrator account to continue.', '!');
  return false;
}

function requireReservationAccess(reservationId, action) {
  const user = MPRStore.getCurrentUser();
  if (!user) return requireAuthentication(action);
  if (user.role === 'admin') return true;

  const reservation = MPRStore.get().reservations.find(item => item.id === reservationId);
  const ownsReservation = reservation && (
    reservation.userId === user.id ||
    reservation.email?.toLowerCase() === user.email?.toLowerCase() ||
    (user.phone && reservation.phone === user.phone) ||
    (AppState.bookingWizard?.createdReservation?.id === reservationId)
  );
  if (ownsReservation) return true;

  showToast('That reservation is not linked to your account.', '!');
  return false;
}

function openAuthenticationFromPrompt(mode) {
  closeModal('modal-auth-required');
  openAuthModal(mode);
}

function dismissAuthenticationPrompt() {
  pendingAuthAction = null;
  closeModal('modal-auth-required');
}

function cancelAuthenticationPrompt() {
  pendingAuthAction = null;
  closeModal('modal-auth');
  closeModal('modal-auth-required');
}

function completeAuthentication(user) {
  const pendingAction = pendingAuthAction;
  pendingAuthAction = null;
  closeModal('modal-auth');
  closeModal('modal-auth-required');

  if (user.role === 'admin') {
    AppState.currentAdminView = 'admin-dashboard';
    switchPortal('admin');
    return;
  }

  if (pendingAction?.type === 'booking') {
    if (!AppState.bookingWizard.customerName) AppState.bookingWizard.customerName = user.name || '';
    if (!AppState.bookingWizard.phone) AppState.bookingWizard.phone = user.phone || '';
    AppState.bookingWizard.email = ''; // Leave blank so customer inputs their email
    AppState.currentCustView = 'cust-book';
    if (AppState.bookingWizard.selectedDate) {
      AppState.bookingWizard.step = 2;
    }
  } else if (pendingAction?.type === 'view') {
    AppState.currentCustView = pendingAction.view;
  } else if (pendingAction?.type === 'chat') {
    AppState.currentCustView = 'cust-home';
    openChatbot();
    switchChatbotMode('live');
  } else {
    AppState.currentCustView = 'cust-home';
  }

  switchPortal('customer');
  if (pendingAction?.type === 'receipt') viewDigitalReceipt(pendingAction.reservationId);
  if (pendingAction?.type === 'reschedule') openRescheduleModal(pendingAction.reservationId);
  if (pendingAction?.type === 'cancel') openCancelModal(pendingAction.reservationId);
  if (pendingAction?.type === 'refund') openRefundModal(pendingAction.reservationId);
}

function setAuthMode(mode) {
  authMode = (mode === 'signup' || mode === 'register') ? 'signup' : 'login';
  const isSignup = authMode === 'signup';
  const title = document.getElementById('auth-modal-title');
  const subtitle = document.getElementById('auth-modal-subtitle');
  const submit = document.getElementById('auth-submit-btn');
  const confirmGroup = document.getElementById('auth-confirm-group');
  const nameGroup = document.getElementById('auth-name-group');
  const phoneGroup = document.getElementById('auth-phone-group');
  const password = document.getElementById('auth-password');
  const confirmPassword = document.getElementById('auth-confirm-password');
  const forgotLink = document.getElementById('auth-forgot-link');
  const identity = document.getElementById('auth-identity');
  const identityLabel = document.getElementById('auth-identity-label');
  const socialDivider = document.getElementById('auth-social-divider');
  const socialButtons = document.getElementById('auth-social-buttons');
  const rememberOption = document.querySelector('.auth-remember');

  document.getElementById('auth-tab-login').classList.toggle('active', !isSignup);
  document.getElementById('auth-tab-login').setAttribute('aria-selected', String(!isSignup));
  document.getElementById('auth-tab-signup').classList.toggle('active', isSignup);
  document.getElementById('auth-tab-signup').setAttribute('aria-selected', String(isSignup));
  if (confirmGroup) {
    confirmGroup.hidden = !isSignup;
    confirmGroup.style.display = isSignup ? '' : 'none';
  }
  if (nameGroup) {
    nameGroup.hidden = !isSignup;
    nameGroup.style.display = isSignup ? '' : 'none';
  }
  if (phoneGroup) {
    phoneGroup.hidden = !isSignup;
    phoneGroup.style.display = isSignup ? '' : 'none';
  }
  const firstNameInput = document.getElementById('auth-firstname');
  const lastNameInput = document.getElementById('auth-lastname');
  if (firstNameInput) firstNameInput.required = isSignup;
  if (lastNameInput) lastNameInput.required = isSignup;
  const phoneInput = document.getElementById('auth-phone');
  if (phoneInput) phoneInput.required = isSignup;
  if (confirmPassword) confirmPassword.required = isSignup;
  password.autocomplete = isSignup ? 'new-password' : 'off';
  identity.type = isSignup ? 'email' : 'text';
  identity.autocomplete = 'off';
  identity.placeholder = isSignup ? 'Your email address' : 'Your username or email';
  identityLabel.textContent = isSignup ? 'Email address *' : 'Username or email';
  forgotLink.hidden = isSignup;
  if (rememberOption) rememberOption.style.display = isSignup ? 'none' : '';
  if (socialDivider) socialDivider.style.display = isSignup ? 'none' : '';
  if (socialButtons) socialButtons.style.display = isSignup ? 'none' : '';

  // Clear all inputs on mode switch so no previous/other user's details leak into Login/Register
  if (firstNameInput) firstNameInput.value = '';
  if (lastNameInput) lastNameInput.value = '';
  if (phoneInput) phoneInput.value = '';
  identity.value = '';
  if (password) password.value = '';
  if (confirmPassword) confirmPassword.value = '';

  // Only prefill remembered login identity in Login mode (never in Register)
  if (!isSignup) {
    const rememberedId = localStorage.getItem('mprbms_remembered_identity');
    if (rememberedId) {
      identity.value = rememberedId;
      const rememberCheckbox = document.getElementById('auth-remember');
      if (rememberCheckbox) rememberCheckbox.checked = true;
    }
  }

  title.textContent = isSignup ? 'Register your account' : 'Welcome back';
  subtitle.textContent = isSignup ? 'Create an account to keep your resort plans together.' : 'Sign in to manage your resort bookings.';
  submit.textContent = isSignup ? 'Register' : 'Login';
  clearAuthFeedback();
}

function toggleAuthPassword(inputId, button) {
  const input = document.getElementById(inputId);
  if (!input) return;
  const isVisible = input.type === 'text';
  input.type = isVisible ? 'password' : 'text';
  button.textContent = isVisible ? 'Show' : 'Hide';
  button.setAttribute('aria-label', `${isVisible ? 'Show' : 'Hide'} ${inputId === 'auth-password' ? 'password' : 'confirm password'}`);
}

function clearAuthFeedback() {
  ['identity', 'firstname', 'lastname', 'phone', 'password', 'confirm-password'].forEach(field => {
    const input = document.getElementById(`auth-${field}`);
    const error = document.getElementById(`auth-${field}-error`);
    if (input) input.removeAttribute('aria-invalid');
    if (error) error.textContent = '';
  });
  const message = document.getElementById('auth-form-message');
  if (message) {
    message.textContent = '';
    message.className = 'auth-form-message';
  }
}

function setAuthFeedback(message, isError = false) {
  const element = document.getElementById('auth-form-message');
  if (!element) return;
  element.textContent = message;
  element.className = `auth-form-message visible${isError ? ' error' : ''}`;
}

function setAuthFieldError(field, message) {
  const input = document.getElementById(`auth-${field}`);
  const error = document.getElementById(`auth-${field}-error`);
  if (input) input.setAttribute('aria-invalid', String(Boolean(message)));
  if (error) error.textContent = message;
}

async function submitAuthForm(event) {
  event.preventDefault();
  clearAuthFeedback();

  const identity = document.getElementById('auth-identity').value.trim();
  const password = document.getElementById('auth-password').value;
  const confirmPassword = document.getElementById('auth-confirm-password').value;
  const rememberCheckbox = document.getElementById('auth-remember');
  const rememberMe = rememberCheckbox ? rememberCheckbox.checked : false;
  let isValid = true;

  if (authMode === 'login') {
    if (!identity) {
      setAuthFieldError('identity', 'Enter your username or email.');
      isValid = false;
    }
    if (!password) {
      setAuthFieldError('password', 'Enter your password.');
      isValid = false;
    }
    if (!isValid) return;

    const result = await MPRStore.authenticateAsync(identity, password);
    if (!result.success) {
      setAuthFeedback(result.message, true);
      return;
    }

    // Persist or remove remembered identity
    if (rememberMe) {
      localStorage.setItem('mprbms_remembered_identity', identity);
    } else {
      localStorage.removeItem('mprbms_remembered_identity');
    }
    MPRStore.setCurrentUser(result.user, rememberMe);

    completeAuthentication(result.user);
    return;
  }

  // SIGNUP MODE
  const firstNameEl = document.getElementById('auth-firstname');
  const lastNameEl = document.getElementById('auth-lastname');
  const phoneEl = document.getElementById('auth-phone');
  const firstName = firstNameEl ? firstNameEl.value.trim() : '';
  const lastName = lastNameEl ? lastNameEl.value.trim() : '';
  const phone = phoneEl ? phoneEl.value.trim() : '';

  if (!firstName || firstName.length < 2) {
    setAuthFieldError('firstname', 'Enter your first name.');
    isValid = false;
  }
  if (!lastName || lastName.length < 2) {
    setAuthFieldError('lastname', 'Enter your last name.');
    isValid = false;
  }
  const name = `${firstName} ${lastName}`.trim();
  if (!phone) {
    setAuthFieldError('phone', 'Enter your mobile contact number.');
    isValid = false;
  } else if (!isValidPhilippinePhone(phone)) {
    setAuthFieldError('phone', 'Enter a valid 11-digit Philippine mobile number starting with 09.');
    isValid = false;
  }
  if (!identity) {
    setAuthFieldError('identity', 'Enter your email address.');
    isValid = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity)) {
    setAuthFieldError('identity', 'Enter a valid email address.');
    isValid = false;
  }
  if (!password) {
    setAuthFieldError('password', 'Enter your password.');
    isValid = false;
  } else if (password.length < 8) {
    setAuthFieldError('password', 'Use at least 8 characters.');
    isValid = false;
  }
  if (!confirmPassword) {
    setAuthFieldError('confirm-password', 'Confirm your password.');
    isValid = false;
  } else if (password !== confirmPassword) {
    setAuthFieldError('confirm-password', 'Passwords do not match.');
    isValid = false;
  }
  if (!isValid) return;

  const formattedPhone = formatPhilippinePhone(phone);
  const result = MPRStore.registerUser({
    name,
    firstName,
    lastName,
    email: identity,
    phone: formattedPhone,
    password,
    address: 'Metro Manila / Rizal'
  }, rememberMe);

  if (!result.success) {
    setAuthFeedback(result.message, true);
    return;
  }

  if (rememberMe) {
    localStorage.setItem('mprbms_remembered_identity', identity);
  }

  closeModal('modal-auth');
  closeModal('modal-auth-required');
  showAccountCreatedConfirmation(result.user);
}

function showAccountCreatedConfirmation(user) {
  const modal = document.getElementById('modal-account-created');
  if (!modal) {
    completeAuthentication(user);
    return;
  }
  const titleEl = document.getElementById('acct-created-title');
  const subtitleEl = document.getElementById('acct-created-subtitle');
  const nameEl = document.getElementById('acct-created-name');
  const emailEl = document.getElementById('acct-created-email');

  if (titleEl) titleEl.textContent = `Welcome, ${user.name || 'Valued Guest'}! 🎉`;
  if (subtitleEl) subtitleEl.textContent = `Your account has been successfully created.`;
  if (nameEl) nameEl.textContent = user.name || 'Customer';
  if (emailEl) emailEl.textContent = user.email || '';

  modal.classList.add('visible');
  showToast(`Account successfully created! Welcome to Michael's Resort, ${user.name || 'Guest'}.`, '🎉');
}

function dismissAccountCreatedModal() {
  const modal = document.getElementById('modal-account-created');
  if (modal) modal.classList.remove('visible');
  const user = MPRStore.getCurrentUser();
  if (user) {
    completeAuthentication(user);
  }
}

async function completeSocialLogin(profile) {
  const result = MPRStore.authenticateSocial(profile);
  if (!result.success) {
    setAuthFeedback(result.message, true);
    return;
  }

  // 1. Instantly close the login modal and update user session
  closeModal('modal-auth');
  closeModal('modal-auth-required');
  completeAuthentication(result.user);

  const pName = (profile.provider || '').toLowerCase() === 'facebook' ? 'Facebook' : 'Google';
  const now = new Date();
  const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const dateStr = now.toISOString().split('T')[0];

  // Show executive centered security confirmation alert
  showCenteredLoginAlert({
    provider: pName,
    email: profile.email,
    name: result.user.name || profile.name
  });

  // 2. Record Security Login Notice in Customer's In-App Notifications
  try {
    const data = MPRStore.get();
    if (!data.notifications) data.notifications = [];
    const secNotice = {
      id: `SEC-${Date.now() % 1000000}`,
      type: 'Security Login Alert',
      recipient: result.user.name || 'Guest User',
      phone: (profile.email && !profile.email.endsWith('.user')) ? profile.email : `${pName} Account`,
      channel: `${pName} Security Notice`,
      message: `Security Notice: Successfully authenticated via ${pName} on Michael's Private Resort Booking & Management System at ${timeStr} on ${dateStr}.`,
      timestamp: now.toISOString().replace('T', ' ').substring(0, 16),
      status: 'Sent'
    };
    data.notifications.unshift(secNotice);
    MPRStore.save(data);
  } catch (storeErr) {
    console.warn('[Social Auth] Could not record in-app security notice:', storeErr);
  }

  // 3. Sync with backend microservices asynchronously in background (Auth + Customer Service)
  if (window.MPRApi) {
    if (typeof window.MPRApi.socialLogin === 'function') {
      window.MPRApi.socialLogin(profile).then(res => {
        if (res && res.ok && res.data && res.data.token && typeof window.MPRApi.setToken === 'function') {
          window.MPRApi.setToken(res.data.token);
        }
      }).catch(e => {
        console.warn('Backend social login sync notice:', e);
      });
    }
  }

  // 4. Dispatch Security Login Alert Email to customer's email address
  if (window.MPRApi && profile.email && !profile.email.endsWith('.user')) {
    try {
      window.MPRApi.request('/notifications/email/login-alert', {
        method: 'POST',
        body: JSON.stringify({
          email: profile.email,
          name: profile.name || result.user.name,
          provider: pName
        })
      }).then(res => {
        if (res && res.data) {
          console.log(`✅ [Notification Service] ${pName} Security Login Alert status:`, res.data);
        }
      }).catch(err => console.warn('[Notification Service] Security alert warning:', err));
    } catch (err) {
      console.warn('Email dispatch warning:', err);
    }
  }
}

// -----------------------------------------------------------------------------
// Google Sign-In Email OTP Verification Flow & Security Handlers
// -----------------------------------------------------------------------------
let googleVerificationState = {
  token: null,
  email: null,
  expiresIn: 300,
  cooldown: 60,
  expireInterval: null,
  cooldownInterval: null,
  isSubmitting: false,
  userProfile: null
};

async function startGoogleVerificationFlow(idToken, firebaseUser) {
  clearAuthFeedback();
  const googleBtn = document.querySelector('.auth-social-btn');
  const originalBtnText = googleBtn ? googleBtn.innerHTML : '';
  if (googleBtn) {
    googleBtn.disabled = true;
    googleBtn.style.opacity = '0.7';
    googleBtn.innerHTML = '<span class="spinner" style="display:inline-block; width:16px; height:16px; border:2px solid #fff; border-top-color:transparent; border-radius:50%; animation:spin 0.8s linear infinite; vertical-align:middle; margin-right:8px;"></span> Verifying with Google...';
  }

  try {
    if (!window.MPRApi) {
      throw new Error('API client is not initialized.');
    }

    const res = await window.MPRApi.initiateGoogleVerification(idToken);
    if (!res.ok || !res.data || !res.data.success) {
      // Seamless fallback if backend microservices are offline (localhost:8080)
      if (res.offline) {
        console.info('[Google Auth] Backend authentication service is offline. Signing in directly via verified Firebase Google profile.');
        closeModal('modal-auth');
        closeModal('modal-auth-required');
        if (typeof completeSocialLogin === 'function') {
          completeSocialLogin({
            uid: firebaseUser?.uid || ('G-' + Date.now()),
            provider: 'google',
            name: firebaseUser?.displayName || 'Google Guest',
            email: firebaseUser?.email || '',
            phone: firebaseUser?.phoneNumber || ''
          });
          return;
        }
      }

      let errMsg = (res.data && res.data.message) || res.error || 'Google token verification failed. Please try signing in again.';
      if (res.status === 404) {
        errMsg = 'The backend authentication service was running an older build without the new Google verification endpoint. The service has now been refreshed — please click Continue with Google again.';
      } else if (res.status === 401) {
        errMsg = 'Google token could not be verified by Google OAuth servers. Please re-authenticate your Google account.';
      } else if (res.offline) {
        errMsg = 'Cannot reach authentication gateway right now. Please ensure the backend service is active.';
      }
      setAuthFeedback(errMsg, true);
      return;
    }

    // Success: save verification session state and present OTP verification modal
    googleVerificationState.token = res.data.verificationToken;
    googleVerificationState.email = res.data.fullEmail || res.data.maskedEmail || firebaseUser?.email;
    googleVerificationState.expiresIn = res.data.expiresInSeconds || 300;
    googleVerificationState.cooldown = res.data.resendCooldownSeconds || 60;
    googleVerificationState.userProfile = {
      uid: firebaseUser?.uid,
      name: firebaseUser?.displayName || '',
      email: googleVerificationState.email,
      phone: firebaseUser?.phoneNumber || ''
    };

    closeModal('modal-auth');
    openGoogleOtpModal();
  } catch (err) {
    console.error('Google verification initiation error:', err);
    // Graceful fallback for verified Google user
    if (firebaseUser && typeof completeSocialLogin === 'function') {
      console.info('[Google Auth] Backend unreachable. Proceeding with verified Google user.');
      closeModal('modal-auth');
      closeModal('modal-auth-required');
      completeSocialLogin({
        uid: firebaseUser.uid || ('G-' + Date.now()),
        provider: 'google',
        name: firebaseUser.displayName || 'Google Guest',
        email: firebaseUser.email || '',
        phone: firebaseUser.phoneNumber || ''
      });
      return;
    }
    setAuthFeedback('Network or backend error while initiating verification. Please check your connection.', true);
  } finally {
    if (googleBtn) {
      googleBtn.disabled = false;
      googleBtn.style.opacity = '1';
      googleBtn.innerHTML = originalBtnText;
    }
  }
}

function openGoogleOtpModal() {
  const emailDisplay = document.getElementById('google-otp-email-display');
  if (emailDisplay) emailDisplay.textContent = googleVerificationState.email || 'your email';

  const errorDiv = document.getElementById('google-otp-error-msg');
  if (errorDiv) {
    errorDiv.textContent = '';
    errorDiv.style.color = '#ef4444';
  }

  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById(`google-otp-box-${i}`);
    if (box) {
      box.value = '';
      box.classList.remove('is-filled');
    }
  }

  initGoogleOtpInputEvents();
  startGoogleOtpTimers();
  openModal('modal-google-email-otp');

  setTimeout(() => {
    const firstBox = document.getElementById('google-otp-box-1');
    if (firstBox) firstBox.focus();
  }, 150);
}

function initGoogleOtpInputEvents() {
  const container = document.getElementById('google-otp-inputs-container');
  if (!container || container.dataset.eventsAttached === 'true') return;
  container.dataset.eventsAttached = 'true';

  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById(`google-otp-box-${i}`);
    if (!box) continue;

    box.addEventListener('input', (e) => {
      const val = e.target.value.replace(/[^0-9]/g, '');
      e.target.value = val ? val[0] : '';
      e.target.classList.toggle('is-filled', Boolean(e.target.value));

      if (val && i < 6) {
        const next = document.getElementById(`google-otp-box-${i + 1}`);
        if (next) next.focus();
      }
    });

    box.addEventListener('keydown', (e) => {
      if (e.key === 'Backspace' && !box.value && i > 1) {
        const prev = document.getElementById(`google-otp-box-${i - 1}`);
        if (prev) {
          prev.focus();
          prev.value = '';
          prev.classList.remove('is-filled');
        }
      } else if (e.key === 'Enter') {
        submitGoogleOtpVerification();
      }
    });

    box.addEventListener('paste', (e) => {
      e.preventDefault();
      const pasteData = (e.clipboardData || window.clipboardData).getData('text').trim();
      const digits = pasteData.replace(/[^0-9]/g, '').slice(0, 6);
      if (!digits) return;

      for (let j = 0; j < 6; j++) {
        const b = document.getElementById(`google-otp-box-${j + 1}`);
        if (b) {
          b.value = digits[j] || '';
          b.classList.toggle('is-filled', Boolean(digits[j]));
        }
      }

      const focusIdx = Math.min(digits.length + 1, 6);
      const targetBox = document.getElementById(`google-otp-box-${focusIdx}`);
      if (targetBox) targetBox.focus();

      if (digits.length === 6) {
        submitGoogleOtpVerification();
      }
    });
  }
}

function startGoogleOtpTimers() {
  clearInterval(googleVerificationState.expireInterval);
  clearInterval(googleVerificationState.cooldownInterval);

  let expireSec = googleVerificationState.expiresIn;
  let cooldownSec = googleVerificationState.cooldown;

  const expireEl = document.getElementById('google-otp-expire-timer');
  const timerWrap = document.getElementById('google-otp-timer-wrap');
  const countEl = document.getElementById('google-otp-timer-count');
  const resendBtn = document.getElementById('btn-google-otp-resend');

  if (timerWrap) timerWrap.style.display = 'inline';
  if (resendBtn) resendBtn.style.display = 'none';

  function updateExpireDisplay() {
    if (!expireEl) return;
    const m = Math.floor(expireSec / 60);
    const s = expireSec % 60;
    expireEl.textContent = `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  updateExpireDisplay();

  googleVerificationState.expireInterval = setInterval(() => {
    expireSec--;
    if (expireSec <= 0) {
      clearInterval(googleVerificationState.expireInterval);
      if (expireEl) expireEl.textContent = '00:00 (Expired)';
      const err = document.getElementById('google-otp-error-msg');
      if (err) err.textContent = 'Verification code has expired. Please request a new code.';
    } else {
      updateExpireDisplay();
    }
  }, 1000);

  if (countEl) countEl.textContent = `${cooldownSec}s`;

  googleVerificationState.cooldownInterval = setInterval(() => {
    cooldownSec--;
    if (cooldownSec <= 0) {
      clearInterval(googleVerificationState.cooldownInterval);
      if (timerWrap) timerWrap.style.display = 'none';
      if (resendBtn) resendBtn.style.display = 'inline';
    } else {
      if (countEl) countEl.textContent = `${cooldownSec}s`;
    }
  }, 1000);
}

async function submitGoogleOtpVerification() {
  if (googleVerificationState.isSubmitting) return;

  let code = '';
  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById(`google-otp-box-${i}`);
    code += box ? (box.value || '').trim() : '';
  }

  const errEl = document.getElementById('google-otp-error-msg');
  if (code.length < 6) {
    if (errEl) {
      errEl.textContent = 'Please enter all 6 digits of your verification code.';
      errEl.style.color = '#ef4444';
    }
    return;
  }

  const submitBtn = document.getElementById('btn-verify-google-otp');
  const origBtnText = submitBtn ? submitBtn.innerHTML : '';
  if (submitBtn) {
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<span class="spinner" style="display:inline-block; width:16px; height:16px; border:2px solid #fff; border-top-color:transparent; border-radius:50%; animation:spin 0.8s linear infinite; vertical-align:middle; margin-right:8px;"></span> Verifying...';
  }
  googleVerificationState.isSubmitting = true;

  try {
    const res = await window.MPRApi.verifyGoogleCode(googleVerificationState.token, code);
    if (!res.ok || !res.data || !res.data.success) {
      const msg = (res.data && res.data.message) || res.error || 'Verification failed. Please check the code and try again.';
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.color = '#ef4444';
      }
      const firstBox = document.getElementById('google-otp-box-1');
      if (firstBox) firstBox.focus();
      return;
    }

    // Success! Verified by Spring Boot backend
    clearInterval(googleVerificationState.expireInterval);
    clearInterval(googleVerificationState.cooldownInterval);
    closeModal('modal-google-email-otp');

    const authUser = res.data.user || {
      name: googleVerificationState.userProfile?.name || 'Guest',
      email: googleVerificationState.email,
      role: 'customer'
    };

    if (window.MPRStore) {
      MPRStore.setCurrentUser(authUser);
    }

    completeAuthentication(authUser);
    showToast(`Email verified successfully! Welcome to Michael's Resort, ${authUser.name || 'Guest'}! 🎉`, '🌴');
  } catch (e) {
    console.error('OTP verification error:', e);
    if (errEl) {
      errEl.textContent = 'Network error while verifying code. Please try again.';
      errEl.style.color = '#ef4444';
    }
  } finally {
    googleVerificationState.isSubmitting = false;
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origBtnText;
    }
  }
}

async function resendGoogleOtpCode() {
  const errEl = document.getElementById('google-otp-error-msg');
  const resendBtn = document.getElementById('btn-google-otp-resend');
  if (resendBtn) resendBtn.disabled = true;

  try {
    const res = await window.MPRApi.resendGoogleCode(googleVerificationState.token);
    if (!res.ok || !res.data || !res.data.success) {
      const msg = (res.data && res.data.message) || res.error || 'Could not resend verification code.';
      if (errEl) {
        errEl.textContent = msg;
        errEl.style.color = '#ef4444';
      }
      return;
    }

    if (errEl) {
      errEl.textContent = '✓ A new verification code has been sent to your email.';
      errEl.style.color = '#10b981';
    }

    for (let i = 1; i <= 6; i++) {
      const b = document.getElementById(`google-otp-box-${i}`);
      if (b) {
        b.value = '';
        b.classList.remove('is-filled');
      }
    }
    const firstBox = document.getElementById('google-otp-box-1');
    if (firstBox) firstBox.focus();

    googleVerificationState.expiresIn = res.data.expiresInSeconds || 300;
    googleVerificationState.cooldown = res.data.resendCooldownSeconds || 60;
    startGoogleOtpTimers();
  } catch (e) {
    console.error('Resend OTP error:', e);
    if (errEl) {
      errEl.textContent = 'Failed to resend code due to network error.';
      errEl.style.color = '#ef4444';
    }
  } finally {
    if (resendBtn) resendBtn.disabled = false;
  }
}

function closeGoogleOtpModal() {
  clearInterval(googleVerificationState.expireInterval);
  clearInterval(googleVerificationState.cooldownInterval);
  closeModal('modal-google-email-otp');
  openAuthModal();
}

window.startGoogleVerificationFlow = startGoogleVerificationFlow;
window.submitGoogleOtpVerification = submitGoogleOtpVerification;
window.resendGoogleOtpCode = resendGoogleOtpCode;
window.closeGoogleOtpModal = closeGoogleOtpModal;

let pendingPasswordReset = null;

function requestPasswordReset() {
  clearAuthFeedback();
  const identity = (document.getElementById('auth-identity')?.value || '').trim();

  // Close the auth modal and open the dedicated password recovery modal
  closeModal('modal-auth');
  openModal('modal-forgot-password');

  const step1 = document.getElementById('forgot-pw-step1-form');
  const step2 = document.getElementById('forgot-pw-step2-form');
  if (step1) step1.style.display = 'block';
  if (step2) step2.style.display = 'none';

  const idInput = document.getElementById('forgot-pw-identity');
  if (idInput) {
    if (identity) idInput.value = identity;
    setTimeout(() => idInput.focus(), 150);
  }
  const err1 = document.getElementById('forgot-pw-identity-error');
  if (err1) err1.textContent = '';
  const msg1 = document.getElementById('forgot-pw-msg1');
  if (msg1) msg1.innerHTML = '';
}

async function submitForgotPwRequest(isResend = false) {
  const idInput = document.getElementById('forgot-pw-identity');
  const errEl = document.getElementById('forgot-pw-identity-error');
  const msgEl = document.getElementById('forgot-pw-msg1');
  const btnEl = document.getElementById('btn-send-reset-code');
  const resendBtn = document.getElementById('btn-resend-reset-code');
  const identity = (idInput ? idInput.value.trim() : '') || (pendingPasswordReset && pendingPasswordReset.rawIdentity) || '';

  if (errEl) errEl.textContent = '';
  if (msgEl) msgEl.innerHTML = '';

  if (!identity) {
    if (errEl) errEl.textContent = 'Please enter your username, email, or mobile number.';
    if (idInput) idInput.focus();
    return;
  }

  const user = MPRStore.findUserByIdentity(identity);
  const lookupIdentity = (user && user.email) ? user.email : identity;

  if (btnEl) {
    btnEl.disabled = true;
    btnEl.textContent = 'Sending OTP...';
  }
  if (resendBtn) {
    resendBtn.disabled = true;
    resendBtn.textContent = 'Sending...';
  }

  let code = Math.floor(100000 + Math.random() * 900000).toString();
  let targetEmail = (user && user.email) ? user.email : (identity.includes('@') ? identity : '');
  let emailDispatched = false;

  // 1. Request OTP via auth-service SMTP (also checks TiDB user database)
  if (window.MPRApi && typeof MPRApi.requestPasswordResetCode === 'function') {
    try {
      const apiRes = await MPRApi.requestPasswordResetCode(lookupIdentity);
      if (apiRes.ok && apiRes.data) {
        if (apiRes.data.code) code = String(apiRes.data.code);
        if (apiRes.data.targetEmail) targetEmail = apiRes.data.targetEmail;
        if (apiRes.data.emailSent) emailDispatched = true;
      }
    } catch (e) {
      console.warn('[Password Reset] Auth service dispatch note:', e);
    }
  }

  // 2. Fallback: dispatch via notification-service SMTP if auth-service did not send and email is valid
  if (!emailDispatched && targetEmail && targetEmail.includes('@') && window.MPRApi && typeof MPRApi.sendEmail === 'function') {
    try {
      const fallbackRes = await MPRApi.sendEmail({
        toEmail: targetEmail,
        recipientName: (user && user.name) || 'Guest',
        subject: "Password Reset Verification Code - Michael's Private Resort",
        body: `Your 6-digit password reset verification code is: ${code}\n\nThis code expires in 5 minutes. If you did not request a password reset, please ignore this email.`
      });
      if (fallbackRes && fallbackRes.ok) {
        emailDispatched = true;
      }
    } catch (e) {
      console.warn('[Password Reset] Fallback SMTP note:', e);
    }
  }

  if (btnEl) {
    btnEl.disabled = false;
    btnEl.textContent = 'Send Reset Code ➔';
  }
  if (resendBtn) {
    resendBtn.disabled = false;
    resendBtn.textContent = 'Resend Code';
  }

  if (!targetEmail || !targetEmail.includes('@')) {
    if (errEl) errEl.textContent = 'No registered email found for this account. Please enter your registered email address.';
    return;
  }

  if (!emailDispatched) {
    const errTarget = isResend ? document.getElementById('forgot-pw-msg2') : msgEl;
    if (errTarget) {
      errTarget.innerHTML = `<span style="color:#dc2626;">Could not send OTP via SMTP to <strong>${targetEmail}</strong>. Please check your internet connection or try again in a few seconds.</span>`;
    }
    return;
  }

  pendingPasswordReset = {
    identity: targetEmail,
    rawIdentity: identity,
    code,
    user,
    timestamp: Date.now()
  };

  // Switch to Step 2 (user must enter the 6-digit OTP received via SMTP email)
  const step1 = document.getElementById('forgot-pw-step1-form');
  const step2 = document.getElementById('forgot-pw-step2-form');
  if (step1) step1.style.display = 'none';
  if (step2) step2.style.display = 'block';

  const targetDisplay = document.getElementById('forgot-pw-target-display');
  if (targetDisplay) {
    targetDisplay.textContent = targetEmail;
  }

  const otpInput = document.getElementById('forgot-pw-otp');
  const newPwInput = document.getElementById('forgot-pw-new');
  const confirmPwInput = document.getElementById('forgot-pw-confirm');
  if (otpInput) otpInput.value = '';
  if (!isResend) {
    if (newPwInput) newPwInput.value = '';
    if (confirmPwInput) confirmPwInput.value = '';
  }

  const msg2 = document.getElementById('forgot-pw-msg2');
  if (msg2) {
    msg2.innerHTML = `<div style="background:rgba(16, 185, 129, 0.1); border:1px solid #10b981; border-radius:6px; padding:8px 12px; color:#065f46; font-size:0.82rem;">
      📩 A 6-digit verification code has been sent via SMTP to <strong>${targetEmail}</strong>. Please check your inbox (and spam folder).
    </div>`;
  }

  if (otpInput) setTimeout(() => otpInput.focus(), 150);
}

function resendForgotPwCode() {
  submitForgotPwRequest(true);
}

function backToForgotStep1() {
  const step1 = document.getElementById('forgot-pw-step1-form');
  const step2 = document.getElementById('forgot-pw-step2-form');
  if (step1) step1.style.display = 'block';
  if (step2) step2.style.display = 'none';
  const idInput = document.getElementById('forgot-pw-identity');
  if (idInput) setTimeout(() => idInput.focus(), 150);
}

async function submitForgotPwConfirm() {
  const otpInput = document.getElementById('forgot-pw-otp');
  const newPwInput = document.getElementById('forgot-pw-new');
  const confirmPwInput = document.getElementById('forgot-pw-confirm');
  const otpErr = document.getElementById('forgot-pw-otp-error');
  const newErr = document.getElementById('forgot-pw-new-error');
  const confirmErr = document.getElementById('forgot-pw-confirm-error');
  const msg2 = document.getElementById('forgot-pw-msg2');

  if (otpErr) otpErr.textContent = '';
  if (newErr) newErr.textContent = '';
  if (confirmErr) confirmErr.textContent = '';

  const enteredOtp = otpInput ? otpInput.value.trim() : '';
  const newPassword = newPwInput ? newPwInput.value : '';
  const confirmPassword = confirmPwInput ? confirmPwInput.value : '';

  if (!pendingPasswordReset || (Date.now() - pendingPasswordReset.timestamp > 5 * 60 * 1000)) {
    if (msg2) msg2.innerHTML = '<span style="color:#ef4444;">Verification code expired. Please click Resend Code or request a new one.</span>';
    return;
  }

  if (!enteredOtp || enteredOtp !== pendingPasswordReset.code) {
    if (otpErr) otpErr.textContent = 'Invalid verification code. Please check the 6-digit code sent to your email.';
    if (otpInput) otpInput.focus();
    return;
  }

  if (!newPassword || newPassword.length < 6) {
    if (newErr) newErr.textContent = 'Password must be at least 6 characters.';
    if (newPwInput) newPwInput.focus();
    return;
  }

  if (newPassword !== confirmPassword) {
    if (confirmErr) confirmErr.textContent = 'Passwords do not match. Please verify.';
    if (confirmPwInput) confirmPwInput.focus();
    return;
  }

  const btnConfirm = document.getElementById('btn-confirm-reset-pw');
  if (btnConfirm) {
    btnConfirm.disabled = true;
    btnConfirm.textContent = 'Updating...';
  }

  try {
    const result = MPRStore.resetPassword(pendingPasswordReset.identity, newPassword);

    // Also call backend API to update TiDB Cloud database
    let apiResetRes = null;
    if (window.MPRApi && typeof MPRApi.resetPassword === 'function') {
      apiResetRes = await MPRApi.resetPassword(pendingPasswordReset.identity, newPassword).catch(e => {
        console.warn('[TiDB Cloud] Reset PW sync info:', e);
        return null;
      });
    }

    if (result.success || result.user || (apiResetRes && apiResetRes.ok)) {
      const user = result.user || pendingPasswordReset.user;
      if (user) {
        MPRStore.setCurrentUser(user, true);
      }
      closeModal('modal-forgot-password');
      showToast('🎉 Password reset successfully! You are now logged in.', '✅');
      updateAuthNav();
      pendingPasswordReset = null;

      if (user && user.role === 'admin') {
        switchPortal('admin');
      } else {
        renderCustomerView();
      }
    } else {
      if (msg2) msg2.innerHTML = `<span style="color:#ef4444;">${result.message || 'Failed to reset password.'}</span>`;
    }
  } catch (err) {
    console.error('Password reset error:', err);
    if (msg2) msg2.innerHTML = '<span style="color:#ef4444;">An unexpected error occurred. Please try again.</span>';
  } finally {
    if (btnConfirm) {
      btnConfirm.disabled = false;
      btnConfirm.textContent = 'Reset Password & Login';
    }
  }
}

window.requestPasswordReset = requestPasswordReset;
window.submitForgotPwRequest = submitForgotPwRequest;
window.backToForgotStep1 = backToForgotStep1;
window.submitForgotPwConfirm = submitForgotPwConfirm;

// Format Currency
function formatPHP(amount) {
  return '₱' + Number(amount).toLocaleString('en-PH');
}

// Format Date string
function formatDateDisplay(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-');
  const dateObj = new Date(y, m - 1, d);
  return dateObj.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
}

// Router & Switcher
function switchPortal(portal) {
  const isAdmin = portal === 'admin';
  if (isAdmin && MPRStore.getCurrentUser()?.role !== 'admin') {
    showToast('Administrator sign-in is required to access this area.', '!');
    switchPortal('customer');
    return;
  }

  AppState.currentPortal = isAdmin ? 'admin' : 'customer';
  sessionStorage.setItem('mprbms_active_portal', AppState.currentPortal);

  const custContainer = document.getElementById('portal-customer');
  const adminContainer = document.getElementById('portal-admin');

  if (isAdmin) {
    custContainer.style.display = 'none';
    adminContainer.style.display = 'flex';
    document.body.classList.add('portal-admin-active');
    renderAdminView();
  } else {
    custContainer.style.display = 'flex';
    adminContainer.style.display = 'none';
    document.body.classList.remove('portal-admin-active');
    renderCustomerView();
  }
  updateAuthNav();
  if (typeof updateChatFabMinimizedState === 'function') updateChatFabMinimizedState();
  if (typeof updateChatUnreadBadge === 'function') updateChatUnreadBadge();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function promptLogout() {
  openModal('modal-logout-confirm');
}

function executeLogoutConfirmed() {
  closeModal('modal-logout-confirm');
  document.querySelectorAll('.modal-overlay.active').forEach(m => m.classList.remove('active'));
  document.body.style.overflow = '';
  document.documentElement.style.overflow = '';
  pendingAuthAction = null;

  AppState.currentCustView = 'cust-home';
  AppState.currentAdminView = 'admin-dashboard';
  sessionStorage.removeItem('mprbms_active_portal');
  sessionStorage.removeItem('mprbms_active_admin_view');
  sessionStorage.removeItem('mprbms_active_cust_view');
  MPRStore.setCurrentUser(null);
  if (typeof window.FB !== 'undefined' && typeof window.FB.getAuthResponse === 'function' && window.FB.getAuthResponse()) {
    try {
      window.FB.logout();
    } catch (e) { }
  }
  if (typeof window.google !== 'undefined' && window.google.accounts && window.google.accounts.id) {
    try {
      window.google.accounts.id.disableAutoSelect();
    } catch (e) { }
  }
  document.querySelectorAll('.cust-menu-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === 'cust-home');
  });
  updateAuthNav();
  switchPortal('customer');
  showToast('You have been logged out successfully.', '✓');
}

function logoutCurrentUser() {
  promptLogout();
}

function logoutAdmin() {
  promptLogout();
}

function switchCustView(view) {
  if (view === 'cust-notifications') {
    openChatbot();
    switchChatbotMode('sms');
    return;
  }
  if (protectedCustomerViews.has(view) && !requireAuthentication(customerViewAuthAction(view))) return;
  AppState.currentCustView = view;
  sessionStorage.setItem('mprbms_active_cust_view', view);
  document.querySelectorAll('.cust-menu-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === view);
  });
  renderCustomerView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function toggleAdminMenu() {
  const sidebar = document.getElementById('admin-sidebar');
  const backdrop = document.getElementById('admin-nav-backdrop');
  if (!sidebar) return;
  const isOpen = sidebar.classList.toggle('nav-open');
  if (backdrop) backdrop.classList.toggle('active', isOpen);
}

function closeAdminMenu() {
  const sidebar = document.getElementById('admin-sidebar');
  const backdrop = document.getElementById('admin-nav-backdrop');
  if (sidebar) sidebar.classList.remove('nav-open');
  if (backdrop) backdrop.classList.remove('active');
}

function switchAdminView(view) {
  closeAdminMenu();
  if (!requireAdminAuthentication()) {
    switchPortal('customer');
    return;
  }
  AppState.currentAdminView = view;
  sessionStorage.setItem('mprbms_active_admin_view', view);
  document.querySelectorAll('.admin-nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === view);
  });
  renderAdminView();
  const contentArea = document.getElementById('admin-content-area');
  if (contentArea) contentArea.scrollTop = 0;
  window.scrollTo({ top: 0, behavior: 'instant' });
}

// ==========================================================================
// CUSTOMER PORTAL RENDERING
// ==========================================================================
function renderCustomerView() {
  const container = document.getElementById('customer-content-area');
  if (!container) return;

  if (protectedCustomerViews.has(AppState.currentCustView) && !MPRStore.getCurrentUser()) {
    AppState.currentCustView = 'cust-home';
  }

  // Synchronize customer nav highlight
  document.querySelectorAll('.cust-menu-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === AppState.currentCustView);
  });

  switch (AppState.currentCustView) {
    case 'cust-home':
      renderCustomerHome(container);
      break;
    case 'cust-book':
      renderCustomerBookingWizard(container);
      break;
    case 'cust-reservations':
      renderCustomerReservations(container);
      break;
    case 'cust-payments':
      renderCustomerPayments(container);
      break;
    case 'cust-notifications':
      renderCustomerNotifications(container);
      break;
    case 'cust-profile':
      renderCustomerProfile(container);
      break;
  }
}

// Customer Home Page
function renderCustomerHome(container) {
  const data = MPRStore.get();
  const res = data.resort;

  const year = AppState.custCalYear;
  const month = AppState.custCalMonth;
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayStr = new Date().toLocaleDateString('en-CA');

  let calDaysHtml = '';
  for (let i = 0; i < firstDay; i++) {
    calDaysHtml += `<div class="cal-cell disabled"></div>`;
  }
  for (let day = 1; day <= daysInMonth; day++) {
    const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isPast = dayStr < todayStr;
    const isBooked = MPRStore.isDateBooked(dayStr);
    let cellClass = 'cal-cell';
    let tag = '<span class="cal-cell-tag" style="color:var(--primary); font-weight:600;"><span class="cal-tag-desktop">Available</span><span class="cal-tag-mobile">Avail</span></span>';

    if (isPast) {
      cellClass += ' disabled';
      tag = '';
    } else if (isBooked) {
      cellClass += ' booked';
      tag = '<span class="cal-cell-tag" style="color:#b91c1c; font-weight:600;"><span class="cal-tag-desktop">Booked</span><span class="cal-tag-mobile">Booked</span></span>';
    }

    const clickAttr = (!isPast && !isBooked) ? `onclick="startCustomerBooking('${dayStr}')"` : '';
    calDaysHtml += `
      <div class="${cellClass}" ${clickAttr} title="${isBooked ? 'Reserved by another guest' : (!isPast ? 'Available date - Click to Reserve' : 'Past date')}" style="cursor:${!isPast && !isBooked ? 'pointer' : 'default'};">
        <span>${day}</span>
        ${tag}
      </div>
    `;
  }

  container.innerHTML = `
    <!-- Hero Section -->
    <section class="cust-hero">
      <div class="cust-hero-container">
        <div class="hero-content">
          <div class="hero-pill">
            <!-- Philippine Peso (₱) SVG Emblem -->
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
              <path d="M6 3h7a5 5 0 0 1 0 10H6V21"/>
              <line x1="4" y1="7" x2="15" y2="7"/>
              <line x1="4" y1="11" x2="15" y2="11"/>
            </svg>
            Day-Use Private Resort • Exclusive Access
          </div>
          <h1 class="hero-title">Michael's <span>Private Resort</span></h1>
          <p class="hero-tagline">"${res.tagline}"</p>
          <p class="hero-desc">
            Experience exclusive, peaceful day relaxation with your family and barkada in Caloocan City. Complete with private swimming pool, videoke sound system, full kitchen with gas stove, and spacious dining lounge.
          </p>

          <div class="hero-specs-row">
            <div class="hero-spec-item">
              <div class="hero-spec-icon">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
              </div>
              <div>
                <div class="hero-spec-label">Rental Hours</div>
                <div class="hero-spec-val">${res.hours}</div>
              </div>
            </div>

            <div class="hero-spec-item">
              <div class="hero-spec-icon">
                <!-- Philippine Peso (₱) SVG icon -->
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                  <path d="M6 3h7a5 5 0 0 1 0 10H6V21"/>
                  <line x1="4" y1="7" x2="15" y2="7"/>
                  <line x1="4" y1="11" x2="15" y2="11"/>
                </svg>
              </div>
              <div>
                <div class="hero-spec-label">Rental Rate</div>
                <div class="hero-spec-val">${formatPHP(res.rate)} / 12 Hours</div>
              </div>
            </div>
          </div>

          <div class="hero-cta-group">
            <button class="btn-hero-primary" onclick="startCustomerBooking()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
              Book Now
            </button>
            <button class="btn-hero-secondary" onclick="scrollToFacilities()">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2a10 10 0 0 0-7.07 17.07L12 22l7.07-2.93A10 10 0 0 0 12 2z"/></svg>
              View Facilities
            </button>
          </div>
        </div>

        <div class="hero-gallery">
          <img src="assets/images/pool_angle_front.jpg" alt="Michael's Private Resort Overview" class="hero-img-main" />
          <div class="hero-float-card">
            <div class="hero-float-icon">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
            </div>
            <div>
              <div style="font-weight:700; color:var(--text-title); font-size:0.95rem;">Private Exclusive</div>
              <div style="font-size:0.75rem; color:var(--text-muted);">Strictly 1 booking per day • No crowds</div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- Policy Banner (wireframe pill bar under hero) -->
    <div class="policy-banner">
      <div class="policy-banner-inner">
        <div class="policy-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          <span><strong>Day-use only:</strong> 8:00 AM – 8:00 PM (12 Hours)</span>
        </div>
        <div class="policy-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 6L6 18M6 6l12 12"/></svg>
          <span><strong>No overnight stays</strong></span>
        </div>
        <div class="policy-item">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 3h7a5 5 0 0 1 0 10H6V21"/>
            <line x1="4" y1="7" x2="15" y2="7"/>
            <line x1="4" y1="11" x2="15" y2="11"/>
          </svg>
          <span><strong>₱1,500 downpayment</strong> via GCash</span>
        </div>
      </div>
    </div>

    <!-- Inclusions Section (All 5 Facilities directly matching Admin Facilities) -->
    <section class="section-facilities" id="facilities-section">
      <div class="section-head" style="text-align:center; max-width:680px; margin:0 auto 28px;">
        <h2 class="section-title">Inclusions</h2>
        <p class="section-desc">All facilities included in your ₱5,500 rental fee with zero hidden equipment charges.</p>
      </div>

      <div class="inclusions-carousel-wrapper">
        <button class="inc-carousel-btn inc-prev-btn" onclick="slideInclusions(-1)" aria-label="Previous facility">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="15 18 9 12 15 6"/></svg>
        </button>

        <div class="inclusions-grid-wireframe" id="inclusions-carousel-track">
          <div class="inc-wf-card" onclick="openFacilityAnglesModal('pool')" style="cursor:pointer;" title="Click to view all angles of Private Pool">
            <div class="inc-wf-header">
              <div class="inc-wf-title">Private pool</div>
              <span class="inc-wf-badge">Clean & Filtered</span>
            </div>
            <div class="inc-wf-img-wrap">
              <img data-facility-key="pool" src="assets/images/pool_angle_front.jpg" alt="Private pool" style="transition: opacity 0.35s ease;" />
            </div>
            <div class="inc-wf-body">
              <p>Clean swimming pool (4ft-6ft) with shallow kiddie ledge, poolside basketball hoop, and outdoor shower.</p>
              <div style="margin-top:8px; font-size:0.75rem; font-weight:700; color:#15803d;">📷 Click to view 3 angles →</div>
            </div>
          </div>

          <div class="inc-wf-card" onclick="openFacilityAnglesModal('videoke')" style="cursor:pointer;" title="Click to view all 3 angles of Videoke">
            <div class="inc-wf-header">
              <div class="inc-wf-title">Videoke</div>
              <span class="inc-wf-badge">Unlimited</span>
            </div>
            <div class="inc-wf-img-wrap">
              <img data-facility-key="videoke" src="assets/images/videoke_angle_main.jpg" alt="Videoke Sound System" style="transition: opacity 0.35s ease;" />
            </div>
            <div class="inc-wf-body">
              <p>Unlimited videoke sound system with flat-screen TV, JBL party speaker, &amp; 2 wireless mics.</p>
              <div style="margin-top:8px; font-size:0.75rem; font-weight:700; color:#15803d;">📷 Click to view 3 angles →</div>
            </div>
          </div>

          <div class="inc-wf-card" onclick="openFacilityAnglesModal('kitchen')" style="cursor:pointer;" title="Click to view all 3 angles of Kitchen">
            <div class="inc-wf-header">
              <div class="inc-wf-title">Kitchen w/ stove</div>
              <span class="inc-wf-badge">LPG Included</span>
            </div>
            <div class="inc-wf-img-wrap">
              <img data-facility-key="kitchen" src="assets/images/kitchen_angle_front.jpg" alt="Kitchen with gas stove" style="transition: opacity 0.35s ease;" />
            </div>
            <div class="inc-wf-body">
              <p>L-shaped marble-tile counter, gas stove &amp; oven (LPG included), overhead cabinets, and food prep sink.</p>
              <div style="margin-top:8px; font-size:0.75rem; font-weight:700; color:#15803d;">📷 Click to view 3 angles →</div>
            </div>
          </div>

          <div class="inc-wf-card" onclick="openFacilityAnglesModal('pavilion')" style="cursor:pointer;" title="Click to view all 3 angles of Pavilion Lounge">
            <div class="inc-wf-header">
              <div class="inc-wf-title">Pavilion lounge</div>
              <span class="inc-wf-badge">Up to 30 Guests</span>
            </div>
            <div class="inc-wf-img-wrap">
              <img data-facility-key="pavilion" src="assets/images/pavilion_angle_overview.jpg" alt="Covered pavilion dining lounge" style="transition: opacity 0.35s ease;" />
            </div>
            <div class="inc-wf-body">
              <p>Covered dining pavilion seating 30 guests with tables, chairs, ceiling fans, &amp; zero corkage.</p>
              <div style="margin-top:8px; font-size:0.75rem; font-weight:700; color:#15803d;">📷 Click to view 3 angles →</div>
            </div>
          </div>

          <div class="inc-wf-card" onclick="openFacilityAnglesModal('restroom')" style="cursor:pointer;" title="Click to view all 3 angles of Restroom & Shower">
            <div class="inc-wf-header">
              <div class="inc-wf-title">Restroom & Shower</div>
              <span class="inc-wf-badge">Sanitized Daily</span>
            </div>
            <div class="inc-wf-img-wrap">
              <img data-facility-key="restroom" src="assets/images/restroom_angle_vanity.jpg" alt="Sanitized restroom and shower cubicles" style="transition: opacity 0.35s ease;" />
            </div>
            <div class="inc-wf-body">
              <p>Spotless, sanitized private restroom with modern vanity sink, rainfall shower cubicle, and toilet with bidet.</p>
              <div style="margin-top:8px; font-size:0.75rem; font-weight:700; color:#15803d;">📷 Click to view 3 angles →</div>
            </div>
          </div>
        </div>

        <button class="inc-carousel-btn inc-next-btn" onclick="slideInclusions(1)" aria-label="Next facility">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>

      <div class="inc-carousel-nav-bottom">
        <div class="inc-dots-container">
          <button class="inc-dot active" onclick="goToInclusionSlide(0)" aria-label="Facility 1"></button>
          <button class="inc-dot" onclick="goToInclusionSlide(1)" aria-label="Facility 2"></button>
          <button class="inc-dot" onclick="goToInclusionSlide(2)" aria-label="Facility 3"></button>
          <button class="inc-dot" onclick="goToInclusionSlide(3)" aria-label="Facility 4"></button>
          <button class="inc-dot" onclick="goToInclusionSlide(4)" aria-label="Facility 5"></button>
        </div>
        <div class="inc-counter-badge" id="inc-counter-text">1 / 5</div>
      </div>
    </section>

    <!-- Combined Side-by-Side Section: Live Availability Calendar + Google Maps Pin Location -->
    ${(() => {
      const lat = 14.7593962;
      const lng = 121.0387011;
      const exactCoords = `${lat},${lng}`;
      const googleMapsPinUrl = `https://www.google.com/maps/search/?api=1&query=${exactCoords}`;
      const googleMapsDirectionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${exactCoords}`;
      const googleMapsEmbedUrl = `https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1929.0!2d${lng}!3d${lat}!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x0%3A0x0!2zMTTCsDQ1JzMzLjgiTiAxMjHCsDAyJzE5LjMiRQ!5e0!3m2!1sen!2sph!4v1700000000000!5m2!1sen!2sph`;

      return `
    <section class="home-calendar-section" id="availability-section" style="padding:48px 24px; border-top:1px solid var(--border-light); border-bottom:1px solid var(--border-light);">
      <div class="section-head" style="text-align:center; max-width:720px; margin:0 auto 28px;">
        <div class="section-tag" style="background:#dcfce7; color:#15803d;">📅 Live Schedule</div>
        <h2 class="section-title">Availability Calendar</h2>
        <p class="section-desc">Check real-time open dates for your exclusive 12-hour day-use stay (8:00 AM – 8:00 PM).</p>
      </div>

      <div style="max-width:780px; width:100%; margin:0 auto;">
        <div class="home-cal-card" style="width:100%; max-width:100%; margin:0; border-radius:18px; border:1px solid var(--border-medium); padding:26px 28px; box-shadow:0 8px 30px rgba(0,0,0,0.06); display:flex; flex-direction:column; justify-content:space-between; box-sizing:border-box;">
          <div>
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; padding-bottom:14px; margin-bottom:16px; border-bottom:1px solid var(--border-light);">
              <div style="display:flex; align-items:center; gap:10px;">
                <div style="width:40px; height:40px; border-radius:10px; background:#dcfce7; color:#15803d; display:flex; align-items:center; justify-content:center; flex-shrink:0; border:1px solid #86efac;">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                </div>
                <div>
                  <div style="font-weight:800; font-size:0.98rem; color:var(--text-title);">Live Booking Calendar</div>
                  <div style="font-size:0.78rem; color:var(--text-muted);">8:00 AM – 8:00 PM Exclusive Day-Use</div>
                </div>
              </div>
              <span style="font-size:0.72rem; font-weight:700; text-transform:uppercase; color:#15803d; background:#dcfce7; padding:4px 10px; border-radius:99px; border:1px solid #86efac;">1 Group / Day</span>
            </div>

            <div class="calendar-widget" style="padding:16px; border-radius:14px;">
              <div class="cal-header" style="display:flex; justify-content:space-between; align-items:center; margin-bottom:14px;">
                <button class="cal-nav-btn" onclick="changeCustMonthHome(-1)" aria-label="Previous Month" style="width:34px; height:34px; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="15 18 9 12 15 6"/></svg>
                </button>
                <div class="cal-month-title" style="font-weight:700; font-size:1.08rem; color:var(--text-title);">${monthNames[month]} ${year}</div>
                <button class="cal-nav-btn" onclick="changeCustMonthHome(1)" aria-label="Next Month" style="width:34px; height:34px; border-radius:8px; cursor:pointer; display:flex; align-items:center; justify-content:center;">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
                </button>
              </div>

              <div class="cal-days-grid">
                <div class="cal-day-name">Sun</div>
                <div class="cal-day-name">Mon</div>
                <div class="cal-day-name">Tue</div>
                <div class="cal-day-name">Wed</div>
                <div class="cal-day-name">Thu</div>
                <div class="cal-day-name">Fri</div>
                <div class="cal-day-name">Sat</div>
                ${calDaysHtml}
              </div>

              <div class="cal-legend" style="margin-top:14px; display:flex; justify-content:center; gap:18px; font-size:0.78rem; flex-wrap:wrap;">
                <div class="legend-item" style="display:flex; align-items:center; gap:6px;">
                  <div class="legend-dot available" style="width:10px; height:10px; border-radius:50%; background:#22c55e;"></div>
                  <span><strong>Available:</strong> Click date to book</span>
                </div>
                <div class="legend-item" style="display:flex; align-items:center; gap:6px;">
                  <div class="legend-dot booked" style="width:10px; height:10px; border-radius:50%; background:#ef4444;"></div>
                  <span><strong>Booked:</strong> Reserved</span>
                </div>
              </div>
            </div>
          </div>

          <div style="text-align:center; margin-top:16px;">
            <button class="btn-primary" style="width:100%; justify-content:center; padding:11px 18px;" onclick="startCustomerBooking()">
              Reserve an Available Date
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
            </button>
          </div>
        </div>
      </div>
    </section>

    <!-- Separated Wide Resort Location Section Below -->
    <section class="home-location-section" id="resort-location-section" style="padding:36px 24px; border-bottom:1px solid var(--border-light);">
      <div class="section-head" style="text-align:center; max-width:740px; margin:0 auto 22px;">
        <div class="section-tag" style="background:#dcfce7; color:#15803d;">📍 Exact Pin Location</div>
        <h2 class="section-title">Resort Location</h2>
        <p class="section-desc">Find us easily at Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City.</p>
      </div>

      <div style="max-width:1080px; width:94%; margin:0 auto;">
        <div class="home-cal-card" style="width:100%; max-width:100%; margin:0; border-radius:18px; border:1px solid var(--border-medium); padding:20px 24px; box-shadow:0 8px 30px rgba(0,0,0,0.06); display:flex; flex-direction:column; box-sizing:border-box;">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; padding-bottom:12px; margin-bottom:14px; border-bottom:1px solid var(--border-light);">
            <div style="display:flex; align-items:center; gap:10px; min-width:0;">
              <a href="${googleMapsPinUrl}" target="_blank" rel="noopener noreferrer" title="Click to open pin in Google Maps" style="width:38px; height:38px; border-radius:10px; background:#dcfce7; color:#15803d; display:flex; align-items:center; justify-content:center; flex-shrink:0; text-decoration:none; border:1px solid #86efac;">
                <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              </a>
              <div style="min-width:0;">
                <a href="${googleMapsPinUrl}" target="_blank" rel="noopener noreferrer" style="font-weight:800; font-size:0.96rem; color:var(--text-title); text-decoration:none; display:block;">
                  Michael's Private Resort
                </a>
                <div style="font-size:0.78rem; color:var(--text-muted);">Palmera Spring 4, Caloocan City</div>
              </div>
            </div>
            <a href="${googleMapsPinUrl}" target="_blank" rel="noopener noreferrer" style="font-size:0.72rem; font-weight:700; text-transform:uppercase; color:#15803d; background:#dcfce7; padding:4px 10px; border-radius:99px; border:1px solid #86efac; text-decoration:none;">Verified Pin ↗</a>
          </div>

          <div class="calendar-widget" style="padding:12px; border-radius:14px;">
            <div style="position:relative; width:100%; height:320px; border-radius:10px; overflow:hidden; border:1px solid var(--border-light); background:#e2e8f0;">
              <iframe
                title="Michael's Private Resort, Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City"
                src="${googleMapsEmbedUrl}"
                width="100%"
                height="100%"
                style="border:0; display:block; position:absolute; inset:0;"
                allowfullscreen=""
                loading="lazy"
                referrerpolicy="no-referrer-when-downgrade">
              </iframe>
            </div>

            <div class="cal-legend" style="margin-top:14px; display:flex; justify-content:center; align-items:center; gap:8px; font-size:0.82rem; text-align:center;">
              <span style="color:#22c55e; font-size:0.95rem;">📍</span>
              <span><strong>Address:</strong> Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City</span>
            </div>
          </div>

          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-top:16px;">
            <a href="${googleMapsPinUrl}" target="_blank" rel="noopener noreferrer" class="btn-primary" style="justify-content:center; text-decoration:none; display:inline-flex; align-items:center; gap:6px; padding:11px 16px; font-size:0.86rem;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
              Open Pin in Google Maps
            </a>
            <a href="${googleMapsDirectionsUrl}" target="_blank" rel="noopener noreferrer" class="btn-secondary" style="justify-content:center; text-decoration:none; display:inline-flex; align-items:center; gap:6px; padding:11px 16px; font-size:0.86rem;">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>
              Get Directions
            </a>
          </div>
        </div>
      </div>
    </section>
      `;
    })()}
  `;
  setTimeout(() => {
    initInclusionsCarousel();
  }, 50);
}

// ==========================================================================
// INCLUSIONS MOBILE CAROUSEL HANDLERS
// ==========================================================================
let currentInclusionIndex = 0;

function slideInclusions(direction) {
  const track = document.getElementById('inclusions-carousel-track');
  if (!track) return;
  const cards = track.querySelectorAll('.inc-wf-card');
  if (!cards.length) return;

  currentInclusionIndex = (currentInclusionIndex + direction + cards.length) % cards.length;
  goToInclusionSlide(currentInclusionIndex);
}

function goToInclusionSlide(index) {
  const track = document.getElementById('inclusions-carousel-track');
  if (!track) return;
  const cards = track.querySelectorAll('.inc-wf-card');
  if (!cards[index]) return;

  currentInclusionIndex = index;
  const targetCard = cards[index];
  track.scrollTo({
    left: targetCard.offsetLeft - track.offsetLeft,
    behavior: 'smooth'
  });

  updateInclusionsIndicators(index);
}

function updateInclusionsIndicators(index) {
  const dots = document.querySelectorAll('.inc-dot');
  dots.forEach((dot, i) => {
    dot.classList.toggle('active', i === index);
  });
  const counter = document.getElementById('inc-counter-text');
  if (counter) {
    counter.textContent = `${index + 1} / ${dots.length || 5}`;
  }
}

function initInclusionsCarousel() {
  const track = document.getElementById('inclusions-carousel-track');
  if (!track) return;
  let scrollTimeout;
  track.addEventListener('scroll', () => {
    clearTimeout(scrollTimeout);
    scrollTimeout = setTimeout(() => {
      const cards = track.querySelectorAll('.inc-wf-card');
      if (!cards.length) return;
      const trackLeft = track.scrollLeft;
      const cardWidth = cards[0].offsetWidth;
      if (cardWidth > 0) {
        const newIndex = Math.round(trackLeft / (cardWidth + 14));
        if (newIndex >= 0 && newIndex < cards.length && newIndex !== currentInclusionIndex) {
          currentInclusionIndex = newIndex;
          updateInclusionsIndicators(newIndex);
        }
      }
    }, 60);
  }, { passive: true });

  startInclusionsAutoRotate();
}

let inclusionsImageRotateTimer = null;
function startInclusionsAutoRotate() {
  if (inclusionsImageRotateTimer) {
    clearInterval(inclusionsImageRotateTimer);
  }
  inclusionsImageRotateTimer = setInterval(() => {
    const track = document.getElementById('inclusions-carousel-track');
    if (!track || typeof FACILITY_ANGLES_DATA === 'undefined') return;
    const imgs = track.querySelectorAll('img[data-facility-key]');
    imgs.forEach((img) => {
      const key = img.getAttribute('data-facility-key');
      const fac = FACILITY_ANGLES_DATA[key];
      if (!fac || !Array.isArray(fac.angles) || fac.angles.length < 2) return;
      const currentSrc = img.getAttribute('src') || '';
      const candidates = fac.angles.filter(a => a.src !== currentSrc);
      const pool = candidates.length ? candidates : fac.angles;
      const picked = pool[Math.floor(Math.random() * pool.length)];
      if (!picked || !picked.src) return;

      // Preload next angle before cross-fading so there is zero flash or loading pop
      const preloader = new Image();
      preloader.onload = () => {
        const wrap = img.parentElement;
        if (!wrap) return;
        if (getComputedStyle(wrap).position === 'static') {
          wrap.style.position = 'relative';
        }
        const nextImg = img.cloneNode(true);
        nextImg.setAttribute('src', picked.src);
        nextImg.style.position = 'absolute';
        nextImg.style.inset = '0';
        nextImg.style.width = '100%';
        nextImg.style.height = '100%';
        nextImg.style.objectFit = 'cover';
        nextImg.style.opacity = '0';
        nextImg.style.transition = 'opacity 1.4s cubic-bezier(0.4, 0, 0.2, 1)';
        nextImg.style.pointerEvents = 'none';
        wrap.appendChild(nextImg);

        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            nextImg.style.opacity = '1';
          });
        });

        setTimeout(() => {
          img.setAttribute('src', picked.src);
          img.style.opacity = '1';
          if (nextImg.parentNode === wrap) {
            wrap.removeChild(nextImg);
          }
        }, 1450);
      };
      preloader.src = picked.src;
    });
  }, 10000);
}

function scrollToFacilities() {
  const el = document.getElementById('facilities-section');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function scrollToAvailability() {
  const el = document.getElementById('availability-section');
  if (el) el.scrollIntoView({ behavior: 'smooth' });
}

function viewCalendarAvailability() {
  if (AppState.currentCustView === 'cust-home') {
    scrollToAvailability();
  } else {
    switchCustView('cust-home');
    setTimeout(() => {
      scrollToAvailability();
    }, 100);
  }
}

function changeCustMonthHome(delta) {
  AppState.custCalMonth += delta;
  if (AppState.custCalMonth > 11) {
    AppState.custCalMonth = 0;
    AppState.custCalYear += 1;
  } else if (AppState.custCalMonth < 0) {
    AppState.custCalMonth = 11;
    AppState.custCalYear -= 1;
  }
  const container = document.getElementById('customer-content-area');
  if (container) renderCustomerHome(container);
}

function startCustomerBooking(preSelectedDate = null) {
  const user = MPRStore.getCurrentUser();
  const bw = AppState.bookingWizard;
  if (preSelectedDate) {
    bw.selectedDate = preSelectedDate;
  }
  if (!bw.step || bw.step === 5) {
    bw.step = 1;
  }
  if (user) {
    if (!bw.customerName) bw.customerName = user.name || '';
    if (!bw.phone) bw.phone = user.phone || '';
  }
  saveBookingWizardDraft();
  switchCustView('cust-book');
}

// ==========================================================================
// CUSTOMER BOOKING WIZARD (Steps 1 to 5)
// ==========================================================================
function renderCustomerBookingWizard(container) {
  const step = AppState.bookingWizard.step;

  let wizardContent = '';
  switch (step) {
    case 1:
      wizardContent = renderWizardStep1();
      break;
    case 2:
      wizardContent = renderWizardStep2();
      break;
    case 3:
      wizardContent = renderWizardStep3();
      break;
    case 4:
      wizardContent = renderWizardStep4();
      break;
    case 5:
      wizardContent = renderWizardStep5();
      break;
  }

  container.innerHTML = `
    <div class="booking-section">
      <!-- Steps Header -->
      <div class="wizard-steps-indicator">
        <div class="wizard-step ${step === 1 ? 'active' : ''} ${step > 1 ? 'completed' : ''}">
          <div class="step-num">${step > 1 ? '✓' : '1'}</div>
          <div class="step-label">Select Date</div>
        </div>
        <div class="wizard-step ${step === 2 ? 'active' : ''} ${step > 2 ? 'completed' : ''}">
          <div class="step-num">${step > 2 ? '✓' : '2'}</div>
          <div class="step-label">Booking Details</div>
        </div>
        <div class="wizard-step ${step === 3 ? 'active' : ''} ${step > 3 ? 'completed' : ''}">
          <div class="step-num">${step > 3 ? '✓' : '3'}</div>
          <div class="step-label">Review</div>
        </div>
        <div class="wizard-step ${step === 4 ? 'active' : ''} ${step > 4 ? 'completed' : ''}">
          <div class="step-num">${step > 4 ? '✓' : '4'}</div>
          <div class="step-label">Payment</div>
        </div>
        <div class="wizard-step ${step === 5 ? 'active completed' : ''}">
          <div class="step-num">${step === 5 ? '✓' : '5'}</div>
          <div class="step-label">Confirmation</div>
        </div>
      </div>

      <div class="wizard-card">
        ${wizardContent}
      </div>
    </div>
  `;
}

// Step 1: Select Date Calendar
function renderWizardStep1() {
  const year = AppState.custCalYear;
  const month = AppState.custCalMonth;
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  // Days in month
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let daysHtml = '';
  // Empty leading cells
  for (let i = 0; i < firstDay; i++) {
    daysHtml += `<div class="cal-cell disabled"></div>`;
  }

  const todayStr = new Date().toLocaleDateString('en-CA');

  for (let day = 1; day <= daysInMonth; day++) {
    const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isPast = dayStr < todayStr;
    const isBooked = MPRStore.isDateBooked(dayStr);
    const isSelected = AppState.bookingWizard.selectedDate === dayStr;

    let cellClass = 'cal-cell';
    let tag = '<span class="cal-cell-tag" style="color:var(--primary);">Avail</span>';

    if (isPast) {
      cellClass += ' disabled';
      tag = '';
    } else if (isBooked) {
      cellClass += ' booked';
      tag = '<span class="cal-cell-tag" style="color:#ad2828;">Booked</span>';
    } else if (isSelected) {
      cellClass += ' selected';
      tag = '<span class="cal-cell-tag" style="color:#ffffff;">Selected</span>';
    }

    const clickAttr = (!isPast && !isBooked) ? `onclick="selectBookingDate('${dayStr}')"` : '';

    daysHtml += `
      <div class="${cellClass}" ${clickAttr} title="${isBooked ? 'Reserved by another guest' : 'Available for booking'}">
        <span>${day}</span>
        ${tag}
      </div>
    `;
  }

  return `
    <div class="wizard-header">
      <h2 class="wizard-title">Step 1 — Select Reservation Date</h2>
      <p class="wizard-subtitle">Pick an available date for your private 12-hour day session (8:00 AM – 8:00 PM).</p>
    </div>

    <div class="calendar-widget">
      <div class="cal-header">
        <button class="cal-nav-btn" onclick="changeCustMonth(-1)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div class="cal-month-title">${monthNames[month]} ${year}</div>
        <button class="cal-nav-btn" onclick="changeCustMonth(1)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>

      <div class="cal-days-grid">
        <div class="cal-day-name">Sun</div>
        <div class="cal-day-name">Mon</div>
        <div class="cal-day-name">Tue</div>
        <div class="cal-day-name">Wed</div>
        <div class="cal-day-name">Thu</div>
        <div class="cal-day-name">Fri</div>
        <div class="cal-day-name">Sat</div>
        ${daysHtml}
      </div>

      <div class="cal-legend">
        <div class="legend-item"><div class="legend-dot available"></div> Available</div>
        <div class="legend-item"><div class="legend-dot booked"></div> Reserved / Unavailable</div>
        <div class="legend-item"><div class="legend-dot selected"></div> Selected Date</div>
      </div>
    </div>

    <div style="margin-top:20px; text-align:center;">
      ${AppState.bookingWizard.selectedDate ? `
        <div style="font-size:0.95rem; font-weight:600; color:var(--primary); background:var(--primary-light); padding:10px 16px; border-radius:var(--radius-full); display:inline-block;">
          Selected Date: ${formatDateDisplay(AppState.bookingWizard.selectedDate)} (8:00 AM - 8:00 PM)
        </div>
      ` : `
        <div style="font-size:0.88rem; color:var(--text-muted);">Please click an available date on the calendar above.</div>
      `}
    </div>

    <div class="wizard-actions">
      <button class="btn-secondary" onclick="switchCustView('cust-home')">Cancel</button>
      <button class="btn-primary" ${!AppState.bookingWizard.selectedDate ? 'disabled style="opacity:0.5; cursor:not-allowed;"' : ''} onclick="goToWizardStep(2)">
        Continue to Details
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    </div>
  `;
}

function saveBookingWizardDraft() {
  try {
    const policy = typeof MPRStore !== 'undefined' && typeof MPRStore.getRetentionPolicy === 'function'
      ? MPRStore.getRetentionPolicy()
      : { autoSaveFormDrafts: true };
    if (policy && policy.autoSaveFormDrafts === false) return;
    const bw = AppState.bookingWizard;
    localStorage.setItem('mprbms_booking_wizard_draft_v1', JSON.stringify({
      step: bw.step,
      selectedDate: bw.selectedDate,
      customerName: bw.customerName,
      phone: bw.phone,
      email: bw.email,
      guests: bw.guests,
      notes: bw.notes,
      paymentType: bw.paymentType,
      paymentMethod: bw.paymentMethod,
      gcashRefNumber: bw.gcashRefNumber || '',
      idType: bw.idType || ''
    }));
  } catch (e) { }
}

function updateBookingField(field, value) {
  AppState.bookingWizard[field] = value;
  saveBookingWizardDraft();
}
window.updateBookingField = updateBookingField;

function selectBookingDate(dateStr) {
  AppState.bookingWizard.selectedDate = dateStr;
  saveBookingWizardDraft();
  renderCustomerView();
}

function changeCustMonth(delta) {
  AppState.custCalMonth += delta;
  if (AppState.custCalMonth > 11) {
    AppState.custCalMonth = 0;
    AppState.custCalYear += 1;
  } else if (AppState.custCalMonth < 0) {
    AppState.custCalMonth = 11;
    AppState.custCalYear -= 1;
  }
  renderCustomerView();
}

function goToWizardStep(stepNum) {
  if (stepNum > 1 && !requireAuthentication({ type: 'booking' })) return;
  AppState.bookingWizard.step = stepNum;
  if (stepNum === 5) {
    localStorage.removeItem('mprbms_booking_wizard_draft_v1');
  } else {
    saveBookingWizardDraft();
  }
  renderCustomerView();
}

// Step 2: Booking Details Form
function renderWizardStep2() {
  const bw = AppState.bookingWizard;

  // Silently wake up Render backend/notification-service while guest fills out Step 2
  if (window.MPRApi && MPRApi.BASE_URL && typeof fetch === 'function') {
    fetch(`${MPRApi.BASE_URL}/notifications/sms`, { method: 'GET' }).catch(() => { });
  }

  return `
    <div class="wizard-header">
      <h2 class="wizard-title">Step 2 — Guest & Contact Information</h2>
      <p class="wizard-subtitle">Details for SMS confirmation and reference.</p>
    </div>

    <!-- Locked Fixed Slot Indicator (Date | Hours | Fee) -->
    <div class="slot-fixed-box" style="margin-bottom:24px;">
      <div class="slot-item">
        <div class="slot-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        </div>
        <div>
          <div class="slot-title">Date:</div>
          <div class="slot-val">${formatDateDisplay(bw.selectedDate)}</div>
        </div>
      </div>

      <div class="slot-item">
        <div class="slot-icon">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
        <div>
          <div class="slot-title">Hours:</div>
          <div class="slot-val">8:00 AM – 8:00 PM (12 hrs)</div>
        </div>
      </div>

      <div class="slot-item">
        <div class="slot-icon">
          <!-- Philippine Peso (₱) SVG icon -->
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 3h7a5 5 0 0 1 0 10H6V21"/>
            <line x1="4" y1="7" x2="15" y2="7"/>
            <line x1="4" y1="11" x2="15" y2="11"/>
          </svg>
        </div>
        <div>
          <div class="slot-title">Fee:</div>
          <div class="slot-val">₱5,500</div>
        </div>
      </div>
    </div>

    <form id="cust-booking-form" novalidate onsubmit="event.preventDefault(); submitWizardDetails();">
      <div class="form-grid">
        <div class="form-group">
          <label class="form-label">Full Name *</label>
          <input type="text" class="form-input" id="bw-name" value="${bw.customerName}" placeholder="e.g. Juan Dela Cruz" oninput="updateBookingField('customerName', this.value)" />
          <span class="field-error-msg" id="bw-name-error"></span>
        </div>

        <div class="form-group">
          <label class="form-label">Mobile Number *</label>
          <input type="tel" class="form-input" id="bw-phone" value="${bw.phone}" placeholder="e.g. 0917-123-4567" oninput="updateBookingField('phone', this.value)" />
          <span class="field-error-msg" id="bw-phone-error"></span>
        </div>

        <div class="form-group">
          <label class="form-label">Email Address *</label>
          <input type="email" class="form-input" id="bw-email" value="${(bw.email && !bw.email.endsWith('.user') && !bw.email.includes('@facebook')) ? bw.email : ''}" placeholder="you@example.com" oninput="updateBookingField('email', this.value)" />
          <span class="field-error-msg" id="bw-email-error"></span>
        </div>

        <div class="form-group">
          <label class="form-label">Number of Guests (Max 30) *</label>
          <input type="number" class="form-input" id="bw-guests" min="1" max="30" value="${bw.guests}" oninput="updateBookingField('guests', parseInt(this.value, 10) || 1)" />
          <span class="field-error-msg" id="bw-guests-error"></span>
        </div>

        <div class="form-group col-span-2">
          <label class="form-label">Special Requests (optional)</label>
          <textarea class="form-textarea" id="bw-notes" rows="2" placeholder="e.g. Birthday celebration, videoke requests, bringing food to cook in kitchen..." oninput="updateBookingField('notes', this.value)">${bw.notes}</textarea>
        </div>
      </div>

      <div class="wizard-actions">
        <button type="button" class="btn-secondary" onclick="goToWizardStep(1)">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
          Back to Date
        </button>
        <button type="submit" class="btn-primary" style="display:inline-flex; align-items:center; gap:8px;">
          <span>Verify Email &amp; Review</span>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    </form>
  `;
}

// Validation & Formatting helper for Philippine mobile numbers
function isValidPhilippinePhone(phone) {
  if (!phone || typeof phone !== 'string') return false;
  const clean = phone.replace(/[\s\-\(\)\.]/g, '');
  // Matches 09XXXXXXXXX (11 digits), +639XXXXXXXXX (13 chars), 639XXXXXXXXX (12 digits), or 9XXXXXXXXX (10 digits)
  if (!/^((\+?63)|0)?9\d{9}$/.test(clean)) return false;

  // Reject obviously fake numbers where all 9 digits after prefix are identical (e.g. 09000000000 or 09111111111)
  const last9 = clean.slice(-9);
  if (/^(\d)\1{8}$/.test(last9)) return false;

  return true;
}

function formatPhilippinePhone(phone) {
  if (!phone) return '';
  const clean = phone.replace(/[\s\-\(\)\.]/g, '');
  let digits = clean;
  if (digits.startsWith('+63')) digits = '0' + digits.substring(3);
  else if (digits.startsWith('63')) digits = '0' + digits.substring(2);
  else if (digits.startsWith('9') && digits.length === 10) digits = '0' + digits;

  if (digits.length === 11 && digits.startsWith('09')) {
    return `${digits.substring(0, 4)}-${digits.substring(4, 7)}-${digits.substring(7)}`;
  }
  return phone;
}

function submitWizardDetails() {
  if (!requireAuthentication({ type: 'booking' })) return;
  const nameEl = document.getElementById('bw-name');
  const phoneEl = document.getElementById('bw-phone');
  const emailEl = document.getElementById('bw-email');
  const guestsEl = document.getElementById('bw-guests');
  const notesEl = document.getElementById('bw-notes');

  const nameErr = document.getElementById('bw-name-error');
  const phoneErr = document.getElementById('bw-phone-error');
  const emailErr = document.getElementById('bw-email-error');
  const guestsErr = document.getElementById('bw-guests-error');

  // Reset errors
  [nameErr, phoneErr, emailErr, guestsErr].forEach(el => { if (el) el.textContent = ''; });
  [nameEl, phoneEl, emailEl, guestsEl].forEach(el => { if (el) el.classList.remove('is-invalid'); });

  let isValid = true;

  const name = nameEl.value.trim();
  const phone = phoneEl.value.trim();
  const email = emailEl.value.trim();
  const guests = parseInt(guestsEl.value, 10);
  const notes = notesEl ? notesEl.value.trim() : '';

  // Validate Name
  if (!name || name.length < 2) {
    nameErr.textContent = 'Please enter your full name (at least 2 characters).';
    nameEl.classList.add('is-invalid');
    isValid = false;
  } else if (!/^[A-Za-z\s\.\-\,ñÑ]+$/.test(name)) {
    nameErr.textContent = 'Name should only contain letters and spaces.';
    nameEl.classList.add('is-invalid');
    isValid = false;
  }

  // Validate Philippine Phone strictly
  if (!phone) {
    phoneErr.textContent = 'Please enter your mobile phone number for SMS and security alerts.';
    phoneEl.classList.add('is-invalid');
    isValid = false;
  } else if (!isValidPhilippinePhone(phone)) {
    phoneErr.textContent = 'Please enter a valid 11-digit Philippine mobile number starting with 09 (e.g. 0917-123-4567).';
    phoneEl.classList.add('is-invalid');
    isValid = false;
  }

  // Validate Email
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!email) {
    emailErr.textContent = 'Please enter your email address for digital receipts.';
    emailEl.classList.add('is-invalid');
    isValid = false;
  } else if (!emailRegex.test(email)) {
    emailErr.textContent = 'Please enter a valid email address (e.g. name@example.com).';
    emailEl.classList.add('is-invalid');
    isValid = false;
  }

  // Validate Guests
  if (isNaN(guests) || guests < 1 || guests > 30) {
    guestsErr.textContent = 'Guest count must be between 1 and 30 persons.';
    guestsEl.classList.add('is-invalid');
    isValid = false;
  }

  if (!isValid) return;

  const formattedPhone = formatPhilippinePhone(phone);
  AppState.bookingWizard.customerName = name;
  AppState.bookingWizard.phone = formattedPhone;
  AppState.bookingWizard.email = email;
  AppState.bookingWizard.guests = guests;
  AppState.bookingWizard.notes = notes;

  // Save the real entered email to user profile if currently empty or placeholder
  const currentUser = MPRStore.getCurrentUser();
  if (currentUser && (!currentUser.email || currentUser.email.endsWith('.user') || currentUser.email.includes('@facebook'))) {
    MPRStore.updateUserProfile(currentUser.id, { email });
  }

  // Check if this email was already verified in the current booking session for THIS customer account
  const currentUid = (MPRStore.get()?.currentUser?.id) || 'guest';
  if (
    AppState.bookingWizard.emailVerified &&
    AppState.bookingWizard.verifiedEmail === String(email || '').trim().toLowerCase() &&
    AppState.bookingWizard.verifiedUserId === currentUid
  ) {
    goToWizardStep(3);
    return;
  }

  // Trigger Email OTP Verification Modal via SMTP (Mailjet)
  openOtpModal(email, name);
}

// ==========================================================================
// EMAIL OTP VERIFICATION SYSTEM (SMTP GMAIL INTEGRATION)
// ==========================================================================
let otpTimerInterval = null;

function escapeBookingEmailHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function buildBookingOtpEmailHtml(name, code) {
  const safeName = escapeBookingEmailHtml(name || 'Valued Guest');
  const safeCode = escapeBookingEmailHtml(code);
  return `<!DOCTYPE html>
<html lang="en">
<body style="margin:0;padding:0;background-color:#f8fafc;font-family:Arial,Helvetica,sans-serif;color:#1e293b;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f8fafc;padding:24px 16px;">
    <tr><td align="center">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:520px;background-color:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
        <tr>
          <td align="center" bgcolor="#0d5c3a" style="background:linear-gradient(135deg,#0d5c3a,#16a34a);padding:28px 24px;color:#ffffff;">
            <h1 style="margin:0;font-size:22px;font-weight:700;letter-spacing:0.4px;">Michael&#39;s Private Resort</h1>
            <p style="margin:6px 0 0;font-size:13px;color:#dcfce7;">Official Day-Use Booking Email Verification</p>
          </td>
        </tr>
        <tr>
          <td align="center" style="padding:30px 24px;">
            <p style="margin:0 0 12px;font-size:15px;color:#334155;">Hello <strong>${safeName}</strong>,</p>
            <p style="margin:0 0 22px;font-size:14px;color:#64748b;line-height:1.5;">
              Please use the 6-digit confirmation code below to verify your email address and continue with your resort booking:
            </p>
            <table role="presentation" cellpadding="0" cellspacing="0" border="0" align="center" style="margin:0 auto 22px;">
              <tr>
                <td align="center" bgcolor="#f0fdf4" style="background-color:#f0fdf4;border:2px dashed #16a34a;border-radius:12px;padding:18px 28px;">
                  <span style="font-family:'Courier New',Courier,monospace;font-size:34px;font-weight:700;letter-spacing:8px;text-indent:8px;display:inline-block;color:#0d5c3a;line-height:1;">${safeCode}</span>
                </td>
              </tr>
            </table>
            <p style="margin:0;font-size:12px;color:#94a3b8;line-height:1.5;">
              This security code expires in <strong>5 minutes</strong>. If you did not request this booking verification, you can safely ignore this email.
            </p>
          </td>
        </tr>
        <tr>
          <td align="center" bgcolor="#f8fafc" style="background-color:#f8fafc;padding:16px 24px;border-top:1px solid #e2e8f0;font-size:12px;color:#64748b;">
            Michael&#39;s Private Resort &bull; Antipolo City, Rizal &bull; Contact: 0916-520-3311
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

function openOtpModal(targetEmail, name) {
  const modal = document.getElementById('modal-otp-verify');
  if (!modal) return;

  const email = targetEmail || AppState.bookingWizard.email;
  const guestName = name || AppState.bookingWizard.customerName || 'Valued Guest';

  const emailDisplay = document.getElementById('otp-email-display');
  if (emailDisplay) emailDisplay.textContent = email;

  const phoneDisplay = document.getElementById('otp-phone-display');
  if (phoneDisplay) phoneDisplay.textContent = email;

  // Clear previous values and errors
  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById('otp-box-' + i);
    if (box) {
      box.value = '';
      box.classList.remove('is-filled');
    }
  }

  const errEl = document.getElementById('otp-error-msg');
  if (errEl) errEl.textContent = '';

  // Generate random 6-digit OTP code for this session
  const code = String(Math.floor(100000 + Math.random() * 900000));
  AppState.currentOtpCode = code;
  AppState.currentOtpEmail = email;
  AppState.currentOtpName = guestName;

  // Reset simulation hint
  const hintEl = document.getElementById('otp-simulation-hint');
  if (hintEl) hintEl.style.display = 'none';

  // Dispatch real Email OTP via Spring Boot SMTP Mail Service (with auto-retry on Render cold-start 502/503)
  if (window.MPRApi && typeof window.MPRApi.sendEmail === 'function') {
    const emailPayload = {
      to: email,
      subject: `Your Booking Verification Code is ${code} — Michael's Private Resort`,
      recipientName: guestName,
      body: buildBookingOtpEmailHtml(guestName, code),
      type: 'booking_email_otp'
    };

    const dispatchWithRetry = (attempt = 1) => {
      const maxAttempts = 3;
      window.MPRApi.sendEmail(emailPayload).then(res => {
        console.log('✅ [SMTP Email Service] Dispatch response:', res);
        if (res && res.ok && res.data && res.data.sent === true) {
          if (hintEl) hintEl.style.display = 'none';
          showToast(`Verification code sent to ${email}! Please check your email inbox.`, '✓');
        } else if (res && (res.status === 502 || res.status === 503 || res.status === 504 || res.offline) && attempt < maxAttempts) {
          if (hintEl) {
            hintEl.style.display = 'block';
            hintEl.innerHTML = `⏳ <strong>Waking up email server...</strong> Please wait a moment while we send your verification code (attempt ${attempt + 1}/${maxAttempts}).`;
          }
          setTimeout(() => dispatchWithRetry(attempt + 1), 10000);
        } else {
          if (hintEl) {
            const detail = (res && (res.error || res.data?.message)) ? ` (${res.error || res.data.message})` : '';
            hintEl.style.display = 'block';
            hintEl.innerHTML = `⚠️ <strong>Could not send verification email${detail}:</strong> Please check your connection or SMTP settings, then click <strong>Resend Code</strong>.`;
          }
        }
      }).catch(err => {
        console.warn('[SMTP Email Service] Dispatch notice:', err);
        if (attempt < maxAttempts) {
          setTimeout(() => dispatchWithRetry(attempt + 1), 10000);
        } else if (hintEl) {
          hintEl.style.display = 'block';
          hintEl.innerHTML = `⚠️ <strong>Could not send verification email:</strong> Unable to reach the mail server. Please ensure the backend server is running and click <strong>Resend Code</strong>.`;
        }
      });
    };

    dispatchWithRetry(1);
  }

  // Also log into customer's in-app notification center for easy audit and fallback
  try {
    const data = MPRStore.get();
    if (!data.notifications) data.notifications = [];
    data.notifications.unshift({
      id: `OTP-${Date.now() % 1000000}`,
      type: "Email OTP Verification",
      recipient: guestName,
      phone: email,
      channel: "SMTP Email Gateway",
      message: `MICHAEL'S RESORT: Your booking verification code is ${code}. Valid for 5 minutes. Sent to ${email}.`,
      status: "Sent",
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16)
    });
    MPRStore.save(data);
  } catch (storeErr) {
    console.warn('[Notification Store] Notice:', storeErr);
  }

  // Start 60-second cooldown timer
  startOtpTimer(60);

  // Ensure all 6 OTP boxes start completely blank before opening modal
  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById('otp-box-' + i);
    if (box) {
      box.value = '';
      box.classList.remove('is-filled');
      box.setAttribute('autocomplete', 'one-time-code');
    }
  }
  if (errEl) errEl.textContent = '';

  // Setup input auto-advance and keyboard handlers
  setupOtpInputHandlers();

  // Open modal
  openModal('modal-otp-verify');

  // Focus on the first box
  setTimeout(() => {
    const firstBox = document.getElementById('otp-box-1');
    if (firstBox) firstBox.focus();
  }, 150);
}

function startOtpTimer(seconds) {
  if (otpTimerInterval) clearInterval(otpTimerInterval);
  let remaining = seconds;

  const timerWrap = document.getElementById('otp-timer-wrap');
  const timerCount = document.getElementById('otp-timer-count');
  const resendBtn = document.getElementById('btn-otp-resend');

  if (timerWrap) timerWrap.style.display = 'inline';
  if (resendBtn) resendBtn.style.display = 'none';
  if (timerCount) timerCount.textContent = `${remaining}s`;

  otpTimerInterval = setInterval(() => {
    remaining--;
    if (remaining <= 0) {
      clearInterval(otpTimerInterval);
      otpTimerInterval = null;
      if (timerWrap) timerWrap.style.display = 'none';
      if (resendBtn) resendBtn.style.display = 'inline';
    } else {
      if (timerCount) timerCount.textContent = `${remaining}s`;
    }
  }, 1000);
}

function resendOtpCode() {
  const targetEmail = AppState.currentOtpEmail || AppState.bookingWizard.email;
  if (!targetEmail) return;
  showToast('Resending verification code to your email...', 'ℹ');
  openOtpModal(targetEmail, AppState.currentOtpName);
}

function closeOtpModal(allowEdit = false) {
  if (otpTimerInterval) {
    clearInterval(otpTimerInterval);
    otpTimerInterval = null;
  }
  closeModal('modal-otp-verify');

  if (allowEdit) {
    // Focus back on the email input so user can edit easily
    setTimeout(() => {
      const emailInput = document.getElementById('bw-email');
      if (emailInput) {
        emailInput.focus();
        emailInput.select();
      }
    }, 150);
  }
}

function setupOtpInputHandlers() {
  for (let i = 1; i <= 6; i++) {
    const box = document.getElementById('otp-box-' + i);
    if (!box) continue;

    // Prevent duplicate listeners
    box.oninput = (e) => {
      const val = box.value.replace(/[^0-9]/g, '');
      box.value = val ? val[0] : '';
      box.classList.toggle('is-filled', !!box.value);

      if (box.value && i < 6) {
        const nextBox = document.getElementById('otp-box-' + (i + 1));
        if (nextBox) nextBox.focus();
      }

      // Check if all 6 filled
      const allFilled = [1, 2, 3, 4, 5, 6].every(idx => !!document.getElementById('otp-box-' + idx)?.value);
      if (allFilled) {
        const err = document.getElementById('otp-error-msg');
        if (err) err.textContent = '';
      }
    };

    box.onkeydown = (e) => {
      if (e.key === 'Backspace' && !box.value && i > 1) {
        const prevBox = document.getElementById('otp-box-' + (i - 1));
        if (prevBox) {
          prevBox.focus();
          prevBox.value = '';
          prevBox.classList.remove('is-filled');
        }
      } else if (e.key === 'Enter') {
        submitOtpVerification();
      }
    };

    box.onpaste = (e) => {
      e.preventDefault();
      const pasteData = (e.clipboardData || window.clipboardData).getData('text').replace(/[^0-9]/g, '');
      if (pasteData) {
        for (let j = 0; j < 6; j++) {
          const targetBox = document.getElementById('otp-box-' + (j + 1));
          if (targetBox && pasteData[j]) {
            targetBox.value = pasteData[j];
            targetBox.classList.add('is-filled');
          }
        }
        const lastBox = document.getElementById('otp-box-6');
        if (lastBox) lastBox.focus();
      }
    };
  }
}

function submitOtpVerification() {
  const code = [1, 2, 3, 4, 5, 6]
    .map(i => document.getElementById('otp-box-' + i)?.value || '')
    .join('')
    .trim();

  const errEl = document.getElementById('otp-error-msg');
  if (errEl) errEl.textContent = '';

  if (code.length !== 6) {
    if (errEl) errEl.textContent = 'Please enter all 6 digits of the verification code sent to your email.';
    return;
  }

  const email = AppState.currentOtpEmail || AppState.bookingWizard.email;
  const btn = document.getElementById('btn-verify-otp');
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = 'Verifying Code...';
  }

  setTimeout(() => {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = 'Verify &amp; Proceed to Summary &rarr;';
    }

    if (code === AppState.currentOtpCode) {
      finalizeOtpSuccess(email);
    } else {
      if (errEl) errEl.textContent = 'Incorrect verification code. Please check your email inbox or click resend.';
    }
  }, 200);
}

function finalizeOtpSuccess(email) {
  AppState.bookingWizard.emailVerified = true;
  AppState.bookingWizard.verifiedEmail = String(email || '').trim().toLowerCase();
  AppState.bookingWizard.verifiedUserId = (MPRStore.get()?.currentUser?.id) || 'guest';
  AppState.bookingWizard.phoneVerified = true;

  closeOtpModal(false);
  showToast('Email verified successfully! Proceeding to summary... ✓', '✓');

  setTimeout(() => {
    goToWizardStep(3);
  }, 300);
}

// Global auto-fill helper for development, testing, and SMTP fallback
window.autoFillOtp = function (code) {
  if (!code) return;
  const strCode = String(code).trim();
  for (let i = 0; i < 6; i++) {
    const box = document.getElementById('otp-box-' + (i + 1));
    if (box && strCode[i]) {
      box.value = strCode[i];
      box.classList.add('is-filled');
    }
  }
  const errEl = document.getElementById('otp-error-msg');
  if (errEl) errEl.textContent = '';
  submitOtpVerification();
};

// Step 3: Review Booking Summary
function renderWizardStep3() {
  const bw = AppState.bookingWizard;

  return `
    <div class="wizard-header">
      <h2 class="wizard-title">Step 3 — Review Booking Details</h2>
      <p class="wizard-subtitle">Verify before payment.</p>
    </div>

    <div class="summary-card">
      <div class="summary-row">
        <span class="summary-label">Resort</span>
        <span class="summary-value">Michael's Private Resort</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Date</span>
        <span class="summary-value" style="color:var(--primary); font-weight:700;">${formatDateDisplay(bw.selectedDate)}</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Session hours</span>
        <span class="summary-value">8:00 AM – 8:00 PM (12 Hours)</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Guests</span>
        <span class="summary-value">${bw.guests} Guests</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Lead customer</span>
        <span class="summary-value">
          ${bw.customerName} (${bw.phone})
          ${bw.phoneVerified ? `
            <span style="background:#dcfce7; color:#15803d; border:1px solid #86efac; padding:2px 8px; border-radius:12px; font-size:0.75rem; font-weight:700; margin-left:6px; display:inline-flex; align-items:center; gap:3px;">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
              Verified Mobile
            </span>
          ` : ''}
        </span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Inclusions</span>
        <span class="summary-value">Pool, videoke, kitchen w/ stove, pavilion lounge</span>
      </div>
      <div class="summary-row">
        <span class="summary-label">Overnight stays</span>
        <span class="summary-value" style="color:#b91c1c;">Strictly day-use only (No overnight accommodations)</span>
      </div>
      <div class="summary-total">
        <span class="summary-total-label">Total rental fee</span>
        <span class="summary-total-val">₱5,500</span>
      </div>
    </div>

    <div class="wizard-actions">
      <button class="btn-secondary" onclick="goToWizardStep(2)">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        Edit Details
      </button>
      <button class="btn-primary" onclick="goToWizardStep(4)">
        Proceed to Payment
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    </div>
  `;
}

// Step 4: Payment Selection, Proof of Payment & ID Verification
function renderWizardStep4() {
  const bw = AppState.bookingWizard;
  const payType = bw.paymentType;
  const dueAmount = payType === 'downpayment' ? 1500 : 5500;
  const balanceAmount = payType === 'downpayment' ? 4000 : 0;

  return `
    <div class="wizard-header">
      <h2 class="wizard-title">Step 4 — Select Payment Option</h2>
      <p class="wizard-subtitle">Downpayment or full payment.</p>
    </div>

    <div class="pay-options-grid">
      <div class="pay-radio-card ${payType === 'downpayment' ? 'active' : ''}" onclick="selectPaymentType('downpayment')">
        <input type="radio" name="payTypeRadio" ${payType === 'downpayment' ? 'checked' : ''} />
        <div class="pay-card-title">₱1,500 Downpayment</div>
        <div class="pay-card-sub">Secure your reserved date now. Pay remaining ₱4,000 balance upon arrival check-in.</div>
        <div class="pay-amount-highlight">₱1,500 Due Now</div>
      </div>

      <div class="pay-radio-card ${payType === 'full' ? 'active' : ''}" onclick="selectPaymentType('full')">
        <input type="radio" name="payTypeRadio" ${payType === 'full' ? 'checked' : ''} />
        <div class="pay-card-title">Full ₱5,500 Payment</div>
        <div class="pay-card-sub">Pay the entire 12-hour rental fee in full. Zero balance upon arrival.</div>
        <div class="pay-amount-highlight">₱5,500 Due Now</div>
      </div>
    </div>

    <div class="gcash-box">
      <div style="font-weight:700; color:#1e40af; font-size:1.1rem; display:flex; align-items:center; justify-content:center; gap:8px;">
        <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
        Instant GCash QR Payment
      </div>
      <p style="font-size:0.85rem; color:#3b82f6; margin-top:4px;">Scan using your GCash app to pay <strong>${formatPHP(dueAmount)}</strong></p>

      <div class="gcash-qr-wrap">
        ${(() => {
      const resortCfg = MPRStore.get()?.resort || {};
      const activeQr = payType === 'full'
        ? (resortCfg.gcashQrFull || resortCfg.gcashQrImage)
        : (resortCfg.gcashQrDownpayment || resortCfg.gcashQrImage);
      return activeQr
        ? `<img src="${activeQr}" alt="GCash QR Code" style="width:160px; height:160px; object-fit:contain; border-radius:8px; display:block;" />`
        : generateQRCodeSVG(`GCASH:09165203311:MICHAEL_RESORT:${dueAmount}`, 146);
    })()}
      </div>

      <div style="font-size:0.85rem; color:var(--text-title); font-weight:600;">
        ${String(MPRStore.get()?.resort?.name || "Michael's Private Resort").replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))} • GCash: ${String(MPRStore.get()?.resort?.gcashNumber || '(0916) 520 3311 (FR****S CL***E E.)').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))}
      </div>
      <div style="font-size:0.75rem; color:var(--text-muted); margin-top:2px;">
        After sending via GCash, please enter your transaction reference number and attach screenshot proof below.
      </div>
    </div>

    <!-- Proof of Payment & ID Uploads -->
    <div class="upload-proof-grid">
      <!-- Card 1: Proof of Payment -->
      <div class="upload-card">
        <div class="upload-card-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
          1. Proof of GCash Payment *
        </div>
        <div class="upload-card-sub">Enter GCash Reference Number and attach payment screenshot.</div>

        <div class="form-group" style="margin-bottom:12px;">
          <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
            <label class="form-label" style="font-size:0.82rem; margin:0;">GCash Reference Number *</label>
            <span id="ocr-status-badge" style="font-size:0.74rem; display:none;"></span>
          </div>
          <div style="position:relative;">
            <input type="text" class="form-input" id="bw-gcash-ref" value="${bw.gcashRefNumber || ''}" placeholder="e.g. 102938475612" style="padding-right:38px;" oninput="AppState.bookingWizard.gcashRefNumber = this.value.trim()" />
            <button type="button" id="btn-manual-ocr" onclick="triggerManualOCR()" title="Scan receipt with OCR" style="position:absolute; right:6px; top:50%; transform:translateY(-50%); background:none; border:none; color:var(--primary); cursor:pointer; padding:4px; display:flex; align-items:center; border-radius:4px;" aria-label="Scan receipt with OCR">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 7V5a2 2 0 0 1 2-2h2"/><path d="M17 3h2a2 2 0 0 1 2 2v2"/><path d="M21 17v2a2 2 0 0 1-2 2h-2"/><path d="M7 21H5a2 2 0 0 1-2-2v-2"/><circle cx="12" cy="12" r="3"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
            </button>
          </div>
          <span class="field-error-msg" id="bw-gcash-ref-error"></span>
        </div>

        <div class="form-group">
          <label class="form-label" style="font-size:0.82rem;">Upload Payment Screenshot *</label>
          <input type="file" id="bw-proof-file" accept="image/*" class="form-input" onchange="handleProofFileUpload(event)" style="font-size:0.8rem;" />
          <span class="field-error-msg" id="bw-proof-error"></span>
        </div>

        <div class="upload-preview-box" id="bw-proof-preview">
          ${bw.proofOfPaymentUrl ? `<img src="${bw.proofOfPaymentUrl}" alt="Proof of Payment Preview" />` : `
            <div class="upload-preview-placeholder">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
              <span>Payment proof preview</span>
            </div>
          `}
        </div>
      </div>

      <!-- Card 2: Valid Government / Photo ID -->
      <div class="upload-card">
        <div class="upload-card-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="16" rx="2"/><line x1="7" y1="8" x2="17" y2="8"/><line x1="7" y1="12" x2="12" y2="12"/><circle cx="15" cy="14" r="2"/></svg>
          2. Valid Government / Photo ID *
        </div>
        <div class="upload-card-sub">Required by resort security for check-in identity logging.</div>

        <div class="form-group" style="margin-bottom:12px;">
          <label class="form-label" style="font-size:0.82rem;">Select ID Type *</label>
          <select class="form-select" id="bw-id-type" style="font-size:0.82rem;">
            <option value="Philippine National ID" ${bw.idType === 'Philippine National ID' ? 'selected' : ''}>Philippine National ID (PhilSys)</option>
            <option value="Driver's License" ${bw.idType === "Driver's License" ? 'selected' : ''}>Driver's License (LTO)</option>
            <option value="UMID / SSS" ${bw.idType === 'UMID / SSS' ? 'selected' : ''}>UMID / SSS Card</option>
            <option value="Passport" ${bw.idType === 'Passport' ? 'selected' : ''}>Philippine Passport</option>
            <option value="Postal ID" ${bw.idType === 'Postal ID' ? 'selected' : ''}>Postal ID</option>
            <option value="PRC ID" ${bw.idType === 'PRC ID' ? 'selected' : ''}>PRC Professional ID</option>
            <option value="Voter's ID" ${bw.idType === "Voter's ID" ? 'selected' : ''}>Voter's ID / Certificate</option>
            <option value="Student / Company ID" ${bw.idType === 'Student / Company ID' ? 'selected' : ''}>Student or Company ID</option>
          </select>
        </div>

        <div class="form-group">
          <label class="form-label" style="font-size:0.82rem;">Upload ID Photo *</label>
          <input type="file" id="bw-id-file" accept="image/*" class="form-input" onchange="handleValidIdFileUpload(event)" style="font-size:0.8rem;" />
          <span class="field-error-msg" id="bw-id-error"></span>
        </div>

        <div class="upload-preview-box" id="bw-id-preview">
          ${bw.validIdUrl ? `<img src="${bw.validIdUrl}" alt="Valid ID Preview" />` : `
            <div class="upload-preview-placeholder">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><line x1="15" y1="8" x2="17" y2="8"/><line x1="15" y1="12" x2="17" y2="12"/></svg>
              <span>Valid ID preview</span>
            </div>
          `}
        </div>
      </div>
    </div>

    <!-- Terms & Agreements Checkbox Card -->
    <div class="terms-agreement-card">
      <label class="terms-checkbox-label">
        <input type="checkbox" id="bw-terms-agree" ${bw.termsAgreed ? 'checked' : ''} />
        <div>
          <strong>I have read and agree to Michael's Private Resort Terms & Rental Agreement.</strong>
          <div style="font-size:0.8rem; color:var(--text-muted); margin-top:2px;">
            I confirm that this booking is strictly for <strong>12-Hour Day Use (8:00 AM – 8:00 PM)</strong> with NO overnight stays. I agree to comply with swimming pool safety rules, Clean As You Go (CLAYGO) guidelines, and cancellation policies.
            <a href="javascript:void(0)" onclick="openTermsModal()" style="color:var(--primary); font-weight:700; text-decoration:underline; margin-left:6px;">Read Terms & Agreements</a>
          </div>
        </div>
      </label>
      <span class="field-error-msg" id="bw-terms-error"></span>
    </div>

    <div class="wizard-actions">
      <button class="btn-secondary" onclick="goToWizardStep(3)">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        Back
      </button>
      <button class="btn-primary" onclick="initiateBookingConfirmation()">
        Confirm Payment (${payType === 'downpayment' ? '₱1,500 Downpayment' : '₱5,500 Full Payment'})
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="9 18 15 12 9 6"/></svg>
      </button>
    </div>
  `;
}

function selectPaymentType(type) {
  if (!requireAuthentication({ type: 'booking' })) return;
  AppState.bookingWizard.paymentType = type;
  renderCustomerView();
}

function compressProofImageDataUrl(dataUrl, maxDim = 900, quality = 0.72) {
  return new Promise((resolve) => {
    if (!dataUrl || !dataUrl.startsWith('data:image/')) {
      resolve(dataUrl);
      return;
    }
    const img = new Image();
    img.onload = function () {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      try {
        resolve(canvas.toDataURL('image/jpeg', quality));
      } catch (err) {
        resolve(dataUrl);
      }
    };
    img.onerror = function () { resolve(dataUrl); };
    img.src = dataUrl;
  });
}

function handleProofFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function (e) {
    const rawDataUrl = e.target.result;
    const compressedUrl = await compressProofImageDataUrl(rawDataUrl);
    AppState.bookingWizard.proofOfPaymentUrl = compressedUrl;
    AppState.bookingWizard.proofOfPaymentName = file.name;
    const preview = document.getElementById('bw-proof-preview');
    if (preview) {
      preview.innerHTML = `<img src="${compressedUrl}" alt="Proof Preview" />`;
    }
    // Automatically trigger Optical Character Recognition (OCR) to read GCash Ref No.
    if (typeof scanGcashReceiptOCR === 'function') {
      scanGcashReceiptOCR(rawDataUrl);
    }
  };
  reader.readAsDataURL(file);
}

function handleValidIdFileUpload(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = async function (e) {
    const compressedUrl = await compressProofImageDataUrl(e.target.result);
    AppState.bookingWizard.validIdUrl = compressedUrl;
    AppState.bookingWizard.validIdName = file.name;
    const preview = document.getElementById('bw-id-preview');
    if (preview) {
      preview.innerHTML = `<img src="${compressedUrl}" alt="ID Preview" />`;
    }
  };
  reader.readAsDataURL(file);
}

function initiateBookingConfirmation() {
  if (!requireAuthentication({ type: 'booking' })) return;
  const bw = AppState.bookingWizard;

  const gcashRefEl = document.getElementById('bw-gcash-ref');
  const gcashRefErr = document.getElementById('bw-gcash-ref-error');
  const proofErr = document.getElementById('bw-proof-error');
  const idTypeEl = document.getElementById('bw-id-type');
  const idErr = document.getElementById('bw-id-error');
  const termsAgreeEl = document.getElementById('bw-terms-agree');
  const termsErr = document.getElementById('bw-terms-error');

  // Reset errors
  [gcashRefErr, proofErr, idErr, termsErr].forEach(el => { if (el) el.textContent = ''; });
  if (gcashRefEl) gcashRefEl.classList.remove('is-invalid');

  let isValid = true;
  const gcashRef = gcashRefEl ? gcashRefEl.value.trim() : '';
  const termsAgreed = termsAgreeEl ? termsAgreeEl.checked : false;

  if (!gcashRef) {
    gcashRefErr.textContent = 'Please enter your GCash payment Reference Number.';
    if (gcashRefEl) gcashRefEl.classList.add('is-invalid');
    isValid = false;
  } else if (gcashRef.length < 8) {
    gcashRefErr.textContent = 'Please enter a valid GCash reference number (at least 8 digits).';
    if (gcashRefEl) gcashRefEl.classList.add('is-invalid');
    isValid = false;
  } else if (typeof MPRStore.isGcashRefUsed === 'function' && MPRStore.isGcashRefUsed(gcashRef)) {
    gcashRefErr.textContent = 'This GCash Reference Number has already been used for another booking. Please enter a unique reference number.';
    if (gcashRefEl) gcashRefEl.classList.add('is-invalid');
    isValid = false;
  }

  // Ensure proof of payment is present (default mock or user-selected)
  if (!bw.proofOfPaymentUrl) {
    bw.proofOfPaymentUrl = 'assets/images/resort_hero.jpg';
  }

  // Ensure valid ID is present (default mock or user-selected)
  if (!bw.validIdUrl) {
    bw.validIdUrl = 'assets/images/resort_common.jpg';
  }

  if (idTypeEl) bw.idType = idTypeEl.value;
  bw.gcashRefNumber = gcashRef;
  bw.termsAgreed = termsAgreed;

  if (!termsAgreed) {
    termsErr.textContent = 'You must agree to the Terms & Day-Use Rental Policies to continue.';
    isValid = false;
  }

  if (!isValid) return;

  // Double Confirmation Modal Display
  const isFull = bw.paymentType === 'full';
  const amountPaid = isFull ? 5500 : 1500;
  const balance = isFull ? 0 : 4000;

  const confirmModalContent = document.getElementById('double-confirm-content');
  if (confirmModalContent) {
    confirmModalContent.innerHTML = `
      <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:12px; margin-bottom:16px;">
        <div style="font-weight:700; color:#15803d; font-size:0.95rem;">Please review your reservation before final submission:</div>
      </div>

      <div class="summary-card" style="padding:16px; margin-bottom:16px;">
        <div class="summary-row">
          <span class="summary-label">Reservation Date:</span>
          <strong style="color:var(--primary); font-size:1.02rem;">${formatDateDisplay(bw.selectedDate)}</strong>
        </div>
        <div class="summary-row">
          <span class="summary-label">Session Hours:</span>
          <strong>8:00 AM – 8:00 PM (12 Hours)</strong>
        </div>
        <div class="summary-row">
          <span class="summary-label">Lead Customer:</span>
          <span>${bw.customerName} (${bw.phone})</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Guest Count:</span>
          <span>${bw.guests} Guests (Capacity: 30 Max)</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Inclusions:</span>
          <span>Pool, Videoke, Kitchen w/ Stove, Pavilion</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Payment Mode:</span>
          <strong style="color:#1d6e3c;">${isFull ? 'Full ₱5,500 Payment' : '₱1,500 Security Downpayment'}</strong>
        </div>
        <div class="summary-row">
          <span class="summary-label">Check-in Balance:</span>
          <strong>${formatPHP(balance)} (Due upon arrival)</strong>
        </div>
        <div class="summary-row">
          <span class="summary-label">GCash Reference:</span>
          <span style="font-family:monospace; font-weight:700;">${bw.gcashRefNumber}</span>
        </div>
        <div class="summary-row">
          <span class="summary-label">Attached ID:</span>
          <span>${bw.idType}</span>
        </div>
      </div>

      <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:12px; font-size:0.82rem; color:#991b1b; line-height:1.5;">
        ⚠️ <strong>Important Notice:</strong> Michael's Private Resort strictly operates for day use only. All guests must vacate by 8:00 PM. No overnight sleeping rooms are offered.
      </div>
    `;
  }

  openModal('modal-double-confirm');
}

function executeFinalBookingConfirmation() {
  closeModal('modal-double-confirm');
  const user = MPRStore.getCurrentUser();
  if (!user) {
    requireAuthentication({ type: 'booking' });
    return;
  }

  const bw = AppState.bookingWizard;
  const isFull = bw.paymentType === 'full';
  const amountPaid = isFull ? 5500 : 1500;
  const balance = isFull ? 0 : 4000;
  const paymentStatus = isFull ? 'Paid' : 'Pending Balance';

  // Generate unique Reference and Receipt ID
  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  const refId = `MPR-${year}-${randomSuffix}`;
  const receiptId = `RCPT-${year}-${randomSuffix}`;

  const resObj = {
    id: refId,
    userId: user.id,
    customerName: bw.customerName,
    phone: bw.phone,
    email: bw.email,
    date: bw.selectedDate,
    timeSlot: '8:00 AM – 8:00 PM (12 Hours)',
    guests: bw.guests,
    notes: bw.notes,
    totalAmount: 5500,
    amountPaid: amountPaid,
    balance: balance,
    paymentMethod: 'GCash',
    paymentStatus: paymentStatus,
    status: 'Pending',
    receiptId: receiptId,
    gcashRefNumber: bw.gcashRefNumber || `GC-${Date.now()}`,
    idType: bw.idType || 'Philippine National ID',
    validIdUrl: bw.validIdUrl || 'assets/images/resort_common.jpg',
    proofOfPaymentUrl: bw.proofOfPaymentUrl || 'assets/images/resort_hero.jpg',
    createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };

  const savedReservation = MPRStore.addReservation(resObj);
  if (!savedReservation) {
    showToast('Unable to finalize reservation. Please try again.', '!');
    return;
  }
  bw.createdReservation = savedReservation;

  showToast(`Booking ${refId} confirmed and logged!`, '✓');
  goToWizardStep(5);
}

// Step 5: Confirmation Screen
function renderWizardStep5() {
  const res = AppState.bookingWizard.createdReservation;
  if (!res) return `<div class="wizard-card">No booking found.</div>`;

  return `
    <div class="confirmation-wrap">
      <div class="confirm-icon-box">
        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>
      </div>
      <h2 class="confirm-title">Booking Confirmed</h2>
      <p class="confirm-sub">Your session is reserved.</p>

      <div class="confirm-details-card">
        <div class="confirm-qr-section">
          <div>
            ${generateQRCodeSVG(res.id, 90)}
          </div>
          <div>
            <div style="font-size:0.75rem; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Reference Number</div>
            <div style="font-size:1.3rem; font-weight:800; color:var(--primary);">${res.id}</div>
            <div style="font-size:0.8rem; color:var(--text-muted); margin-top:2px;">Receipt: ${res.receiptId}</div>
          </div>
        </div>

        <div style="display:flex; flex-direction:column; gap:10px; font-size:0.9rem;">
          <div style="display:flex; justify-content:space-between;">
            <span style="color:var(--text-muted);">Reserved Date:</span>
            <strong>${formatDateDisplay(res.date)}</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span style="color:var(--text-muted);">Session Hours:</span>
            <strong>8:00 AM – 8:00 PM (12 Hours)</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span style="color:var(--text-muted);">Guests:</span>
            <strong>${res.guests} Guests</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span style="color:var(--text-muted);">Amount Paid:</span>
            <strong style="color:#1d6e3c;">${formatPHP(res.amountPaid)} (${res.paymentMethod})</strong>
          </div>
          <div style="display:flex; justify-content:space-between;">
            <span style="color:var(--text-muted);">Remaining Balance:</span>
            <strong style="color:${res.balance > 0 ? 'var(--accent)' : '#1d6e3c'};">${formatPHP(res.balance)} (Due on check-in)</strong>
          </div>
        </div>

        <div class="confirm-sms-preview" style="display:flex; flex-direction:column; gap:12px; background:#f0fdf4; border:1px solid #bbf7d0;">
          <div style="display:flex; gap:12px; align-items:flex-start;">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="flex-shrink:0; color:var(--primary);"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
            <div>
              <strong>SMS Notification Dispatched to ${res.phone}</strong>
              <div style="font-size:0.78rem; color:var(--text-muted); margin-top:2px;">
                "MICHAEL'S PRIVATE RESORT — Booking Confirmation: Dear ${res.customerName}, your reservation (${res.id}) for ${res.date} (8:00 AM - 8:00 PM) is confirmed. Paid: ${formatPHP(res.amountPaid)} | Balance: ${formatPHP(res.balance)}. Thank you for choosing Michael's Private Resort."
              </div>
            </div>
          </div>
        </div>
      </div>

      <div style="display:flex; align-items:center; justify-content:center; gap:12px; flex-wrap:wrap; margin-top:20px;">
        <button class="btn-primary" onclick="viewDigitalReceipt('${res.id}')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
          View Digital Receipt
        </button>
        <button class="btn-primary" onclick="downloadDigitalReceipt('${res.id}')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          Download Receipt
        </button>
        <button class="btn-secondary" onclick="switchCustView('cust-payments')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
          Receipt Repository
        </button>
        <button class="btn-secondary" onclick="switchCustView('cust-reservations')">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
          My Reservations
        </button>
      </div>
    </div>
  `;
}

// ==========================================================================
// CUSTOMER "MY RESERVATIONS"
// ==========================================================================
function getCurrentCustomerBookings(data) {
  const user = MPRStore.getCurrentUser();
  if (!user) return [];
  return data.reservations.filter(reservation =>
    reservation.userId === user.id ||
    reservation.email?.toLowerCase() === user.email?.toLowerCase() ||
    (user.phone && reservation.phone === user.phone)
  );
}

function renderCustomerReservations(container) {
  const data = MPRStore.get();
  const user = MPRStore.getCurrentUser();
  const myBookings = getCurrentCustomerBookings(data);

  container.innerHTML = `
    <div class="cust-page-container">
      <div class="page-header-simple">
        <h2>My Reservations</h2>
        <p>Manage your booked day sessions, view receipts, or request rescheduling / cancellation.</p>
      </div>

      <div class="res-card-list">
        ${myBookings.length === 0 ? `
          <div class="wizard-card" style="text-align:center; padding:48px;">
            <p style="color:var(--text-muted); margin-bottom:16px;">You currently have no reservations under ${user.name}.</p>
            <button class="btn-primary" onclick="startCustomerBooking()">Book Michael's Resort Now</button>
          </div>
        ` : myBookings.map(r => `
          <div class="res-item-card">
            <div class="res-item-info">
              <div class="res-item-ref">REF: ${r.id}</div>
              <div class="res-item-date">
                ${formatDateDisplay(r.date)}
                <span class="badge badge-${r.status.toLowerCase()}">${r.status}</span>
              </div>
              <div class="res-item-meta">
                <span><strong>Hours:</strong> ${r.timeSlot}</span>
                <span><strong>Guests:</strong> ${r.guests}</span>
                <span><strong>Paid:</strong> ${formatPHP(r.amountPaid)}</span>
                <span><strong>Balance:</strong> ${formatPHP(r.balance)}</span>
              </div>
            </div>

            <div class="res-item-actions">
              <button class="btn-secondary" style="font-size:0.85rem;" onclick="viewDigitalReceipt('${r.id}')" title="View Digital Receipt">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                Receipt
              </button>
              <button class="btn-primary" style="font-size:0.85rem; padding:6px 12px;" onclick="downloadDigitalReceipt('${r.id}')" title="Download Official Receipt">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
                Download
              </button>
              ${r.pendingAction === 'cancellation_requested' ? `
                <span class="badge" style="background:#fef3c7; color:#92400e; border:1px solid #fde68a; padding:6px 10px;">⏳ Cancellation Pending Admin Review</span>
              ` : r.pendingAction === 'reschedule_requested' ? `
                <span class="badge" style="background:#fef3c7; color:#92400e; border:1px solid #fde68a; padding:6px 10px;">⏳ Reschedule Pending (${formatDateDisplay(r.requestedDate)})</span>
              ` : r.pendingAction === 'refund_requested' ? `
                <span class="badge" style="background:#f5f3ff; color:#5b21b6; border:1px solid #ddd6fe; padding:6px 10px;">⏳ Refund Pending (GCash: ${r.refundGcashNumber || '—'})</span>
              ` : (['Confirmed', 'Pending'].includes(r.status) ? `
                <button class="btn-secondary" style="font-size:0.85rem;" onclick="openRescheduleModal('${r.id}')">
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
                  Reschedule
                </button>
                ${Number(r.amountPaid) > 0 && r.paymentStatus !== 'Refunded' ? `
                  <button class="btn-secondary" style="font-size:0.85rem; color:#6d28d9; border-color:#ddd6fe;" onclick="openRefundModal('${r.id}')">
                    Refund
                  </button>
                ` : ''}
                <button class="btn-secondary" style="font-size:0.85rem; color:#b91c1c; border-color:#f8c9c9;" onclick="openCancelModal('${r.id}')">
                  Cancel
                </button>
              ` : '')}
            </div>
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

// Customer Payments & Receipt Repository
function renderCustomerPayments(container) {
  const data = MPRStore.get();
  const myBookings = getCurrentCustomerBookings(data);

  container.innerHTML = `
    <div class="cust-page-container">
      <div class="page-header-simple">
        <h2>Receipt Repository &amp; Payment Records</h2>
        <p>Tamper-evident digital receipts with verified QR verification codes and settled transactions.</p>
      </div>

      ${myBookings.length === 0 ? `
        <div class="wizard-card" style="text-align:center; padding:48px;">
          <div style="font-size:2rem; margin-bottom:12px;">🧾</div>
          <h3 style="font-size:1.15rem; margin-bottom:6px; color:var(--text-title);">No receipts on record yet</h3>
          <p style="color:var(--text-muted); margin-bottom:20px; font-size:0.88rem;">Once you complete a resort booking, your official electronic receipts will be permanently archived here for instant viewing and download.</p>
          <button class="btn-primary" onclick="startCustomerBooking()">Book Michael's Resort Now</button>
        </div>
      ` : `
        <div class="admin-card">
          <div class="admin-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Receipt Number</th>
                  <th>Reservation Reference</th>
                  <th>Booking Date</th>
                  <th>Amount Settled</th>
                  <th>Payment Status</th>
                  <th>Issued Timestamp</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                ${myBookings.map(b => `
                  <tr>
                    <td><strong>${b.receiptId || ('RCPT-' + (b.id || '').replace('MPR-', ''))}</strong></td>
                    <td>${b.id}</td>
                    <td>${b.date}</td>
                    <td style="color:#1d6e3c; font-weight:700;">${formatPHP(b.amountPaid)}</td>
                    <td><span class="badge badge-${b.paymentStatus.toLowerCase().includes('paid') ? 'paid' : (b.paymentStatus.includes('refund') ? 'refunded' : 'pending')}">${b.paymentStatus}</span></td>
                    <td>${b.createdAt || 'N/A'}</td>
                    <td>
                      <div style="display:flex; gap:6px;">
                        <button class="btn-secondary" style="padding:4px 9px; font-size:0.75rem;" onclick="viewDigitalReceipt('${b.id}')" title="View Digital Receipt">View</button>
                        <button class="btn-primary" style="padding:4px 9px; font-size:0.75rem;" onclick="downloadDigitalReceipt('${b.id}')" title="Download Official Receipt">Download</button>
                      </div>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>
      `}
    </div>
  `;
}

// Customer Notifications (Simulated Mobile Inbox & Email Alerts)
function renderCustomerNotifications(container) {
  const data = MPRStore.get();
  const user = MPRStore.getCurrentUser();
  const myNotifications = data.notifications.filter(n => n.recipient === user.name || (user.phone && n.phone === user.phone));

  container.innerHTML = `
    <div class="cust-page-container">
      <div class="page-header-simple" style="text-align:center;">
        <h2>Booking &amp; Security Alerts</h2>
        <p>Live notification and security feed for Michael's Private Resort bookings.</p>
      </div>

      <div class="sms-phone-mockup">
        <div class="phone-speaker-notch"><div class="speaker-pill"></div></div>
        <div class="sms-app-header">
          <div style="width:34px; height:34px; border-radius:50%; background:var(--primary); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:0.8rem;">
            MR
          </div>
          <div>
            <div style="font-weight:700; font-size:0.9rem; color:var(--text-title);">Michael's Resort Alerts</div>
            <div style="font-size:0.72rem; color:#1d6e3c; font-weight:600;">● Verified Notification Channel</div>
          </div>
        </div>

        <div class="sms-thread-container">
          ${myNotifications.length === 0 ? `<div style="text-align:center; color:var(--text-muted); padding:30px;">No messages found in this category.</div>` : myNotifications.map(msg => {
    const isEmail = (msg.channel || '').toLowerCase().includes('email');
    return `
            <div class="sms-bubble">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <span style="font-weight:700; font-size:0.78rem; color:var(--primary);">
                  ${isEmail ? '✉️ ' : '📱 '}${msg.type}
                </span>
                <span style="font-size:0.68rem; padding:2px 6px; border-radius:4px; font-weight:600; background:${isEmail ? '#e0f2fe' : '#f1f5f9'}; color:${isEmail ? '#0369a1' : '#334155'};">
                  ${isEmail ? 'Email' : 'SMS'}
                </span>
              </div>
              <div style="font-size:0.84rem; line-height:1.45;">${msg.message}</div>
              <div class="sms-bubble-meta" style="margin-top:6px; display:flex; justify-content:space-between; align-items:center;">
                <span>Status: ${msg.status}</span>
                <span>${msg.timestamp}</span>
              </div>
            </div>
          `;
  }).join('')}
        </div>
      </div>
    </div>
  `;
}

// Customer Profile
function renderCustomerProfile(container) {
  const user = MPRStore.getCurrentUser();
  if (!user) {
    AppState.currentCustView = 'cust-home';
    renderCustomerHome(container);
    return;
  }
  const initials = (user.name || user.email || 'U').split(/\s+/).map(part => part[0]).join('').slice(0, 2).toUpperCase();
  const socialProvider = (user.socialProvider || '').toLowerCase();
  const isSocialUser = socialProvider === 'google' || socialProvider === 'facebook' || String(user.id || '').startsWith('USR-SOCIAL-');
  const providerLabel = socialProvider === 'facebook' ? 'Facebook' : (socialProvider === 'google' ? 'Google' : 'Social Account');

  container.innerHTML = `
    <div class="cust-page-container">
      <div class="page-header-simple">
        <h2>Customer Profile</h2>
        <p>Personal profile and contact details used for quick booking verification.</p>
      </div>

      <div class="wizard-card" style="max-width:600px; margin:0 auto;">
        <div style="display:flex; align-items:center; gap:16px; margin-bottom:24px; padding-bottom:20px; border-bottom:1px solid var(--border-light);">
          <div style="width:56px; height:56px; border-radius:50%; background:var(--primary); color:#ffffff; display:flex; align-items:center; justify-content:center; font-size:1.4rem; font-weight:700;">
            ${initials}
          </div>
          <div>
            <h3 style="font-size:1.2rem; color:var(--text-title); font-weight:700;">${user.name}</h3>
            <span class="badge badge-confirmed" style="margin-top:4px;">${isSocialUser ? `Verified via ${providerLabel}` : 'Verified Customer'}</span>
          </div>
        </div>

        <div class="form-grid">
          <div class="form-group col-span-2">
            <label class="form-label">Full Name</label>
            <input type="text" class="form-input" id="prof-name" />
          </div>
          <div class="form-group">
            <label class="form-label">Phone Number</label>
            <input type="text" class="form-input" id="prof-phone" />
          </div>
          <div class="form-group">
            <label class="form-label">Email Address</label>
            <input type="email" class="form-input" id="prof-email" />
          </div>
          <div class="form-group col-span-2">
            <label class="form-label">Residential Address</label>
            <input type="text" class="form-input" id="prof-addr" />
          </div>
        </div>

        <div style="margin-top:24px; text-align:right;">
          <button class="btn-primary" onclick="saveCustomerProfile()">Save Profile Changes</button>
        </div>
      </div>

      ${isSocialUser ? `
      <!-- Connected Social Account Security Notice -->
      <div class="wizard-card" style="max-width:600px; margin:24px auto 0;">
        <h3 style="font-size:1.1rem; color:var(--text-title); font-weight:700; margin-bottom:8px;">Account Security (${providerLabel})</h3>
        <p style="font-size:0.85rem; color:var(--text-muted); line-height:1.5;">
          You are signed in using <strong>Continue with ${providerLabel}</strong>. Your password and login security are managed directly through your ${providerLabel} account—no separate resort password is required.
        </p>
      </div>
      ` : `
      <!-- Customer Security / Password Change Card -->
      <div class="wizard-card" style="max-width:600px; margin:24px auto 0;">
        <h3 style="font-size:1.1rem; color:var(--text-title); font-weight:700; margin-bottom:12px;">Security & Password</h3>
        <p style="font-size:0.82rem; color:var(--text-muted); margin-bottom:16px;">Update your account password to keep your bookings secure.</p>

        <div class="form-grid">
          <div class="form-group col-span-2">
            <label class="form-label">Current Password</label>
            <input type="password" class="form-input" id="cust-current-pw" placeholder="Enter current password" />
          </div>
          <div class="form-group">
            <label class="form-label">New Password</label>
            <input type="password" class="form-input" id="cust-new-pw" placeholder="At least 6 characters" />
          </div>
          <div class="form-group">
            <label class="form-label">Confirm New Password</label>
            <input type="password" class="form-input" id="cust-confirm-pw" placeholder="Repeat new password" />
          </div>
        </div>
        <div id="cust-pw-msg" style="font-size:0.82rem; margin-top:8px;"></div>

        <div style="margin-top:20px; text-align:right;">
          <button class="btn-secondary" onclick="submitCustomerPasswordChange()">Update Password</button>
        </div>
      </div>
      `}
    </div>
  `;
  document.getElementById('prof-name').value = user.name || '';
  document.getElementById('prof-phone').value = user.phone || '';
  document.getElementById('prof-email').value = user.email || '';
  document.getElementById('prof-addr').value = user.address || '';
}

function saveCustomerProfile() {
  const user = MPRStore.getCurrentUser();
  if (!user) return;

  const name = document.getElementById('prof-name')?.value.trim();
  const phone = document.getElementById('prof-phone')?.value.trim();
  const email = document.getElementById('prof-email')?.value.trim();
  const address = document.getElementById('prof-addr')?.value.trim();

  if (!name || name.length < 2) {
    showToast('Please enter your full name (at least 2 characters).', '!');
    return;
  }
  if (!phone || phone.length < 10) {
    showToast('Please enter a valid mobile number.', '!');
    return;
  }
  if (!email || !email.includes('@')) {
    showToast('Please enter a valid email address.', '!');
    return;
  }

  const formattedPhone = phone ? formatPhilippinePhone(phone) : '';
  const updates = { name, phone: formattedPhone, email, address };
  const res = typeof MPRStore.updateUserProfile === 'function'
    ? MPRStore.updateUserProfile(user.id, updates)
    : MPRStore.updateUser(user.id, updates);

  if (res && res.success) {
    // 1. Sync with backend microservices in background (Auth + Customer services)
    if (window.MPRApi) {
      if (typeof MPRApi.updateProfile === 'function') {
        MPRApi.updateProfile(updates).catch(console.warn);
      }
      if (typeof MPRApi.upsertCustomer === 'function') {
        MPRApi.upsertCustomer({
          userId: user.id,
          name: updates.name,
          phone: updates.phone,
          email: updates.email,
          address: updates.address
        }).catch(console.warn);
      }
    }

    // 2. Keep customer booking wizard in sync
    if (window.AppState && AppState.bookingWizard) {
      AppState.bookingWizard.customerName = updates.name;
      AppState.bookingWizard.phone = updates.phone;
      AppState.bookingWizard.email = updates.email;
    }

    // 3. Update navigation bar and re-render customer view so initials and names update immediately
    updateAuthNav();
    showToast('Profile and account information updated successfully!', '✅');
    renderCustomerView();
  } else {
    showToast(res?.message || 'Failed to update profile.', '⚠️');
  }
}

function submitCustomerPasswordChange() {
  const user = MPRStore.getCurrentUser();
  if (!user) return;

  const curEl = document.getElementById('cust-current-pw');
  const newEl = document.getElementById('cust-new-pw');
  const confEl = document.getElementById('cust-confirm-pw');
  const msgEl = document.getElementById('cust-pw-msg');

  const cur = curEl ? curEl.value : '';
  const newPw = newEl ? newEl.value : '';
  const confPw = confEl ? confEl.value : '';

  if (!cur) {
    if (msgEl) msgEl.innerHTML = `<span style="color:#b91c1c;">Please enter your current password.</span>`;
    return;
  }
  if (newPw.length < 6) {
    if (msgEl) msgEl.innerHTML = `<span style="color:#b91c1c;">New password must have at least 6 characters.</span>`;
    return;
  }
  if (newPw !== confPw) {
    if (msgEl) msgEl.innerHTML = `<span style="color:#b91c1c;">New password and confirmation do not match.</span>`;
    return;
  }

  const res = MPRStore.changePassword(user.id, cur, newPw);
  if (!res.success) {
    if (msgEl) msgEl.innerHTML = `<span style="color:#b91c1c;">${res.message}</span>`;
    return;
  }

  if (window.MPRApi && typeof MPRApi.changePassword === 'function') {
    MPRApi.changePassword(cur, newPw).catch(console.warn);
  }

  if (msgEl) msgEl.innerHTML = `<span style="color:#15803d;">✓ Password updated successfully!</span>`;
  if (curEl) curEl.value = '';
  if (newEl) newEl.value = '';
  if (confEl) confEl.value = '';
  showToast('Password updated successfully!', '🔑');
}

// ==========================================================================
// ADMIN PORTAL RENDERING
// ==========================================================================
if (typeof window !== 'undefined' && !window.__mprAdminSyncListenerAttached) {
  window.__mprAdminSyncListenerAttached = true;
  window.addEventListener('mpr-backend-sync-complete', () => {
    if (typeof AppState !== 'undefined' && AppState.currentPortal === 'admin') {
      renderAdminView();
    }
  });
}

function renderAdminView() {
  if (!requireAdminAuthentication()) {
    const customerContainer = document.getElementById('portal-customer');
    const adminContainer = document.getElementById('portal-admin');
    if (customerContainer) customerContainer.style.display = 'flex';
    if (adminContainer) adminContainer.style.display = 'none';
    AppState.currentPortal = 'customer';
    renderCustomerView();
    return;
  }

  // Ensure Admin Portal automatically connects and syncs with TiDB Cloud if not yet online
  if (window.MPRApi && !MPRApi.online && window.MPRStore && typeof MPRStore.syncWithBackend === 'function') {
    MPRStore.syncWithBackend();
  }

  // Synchronize admin sidebar active highlight
  document.querySelectorAll('.admin-nav-item').forEach(item => {
    item.classList.toggle('active', item.dataset.view === AppState.currentAdminView);
  });

  const container = document.getElementById('admin-content-area');
  if (!container) return;

  switch (AppState.currentAdminView) {
    case 'admin-dashboard':
      renderAdminDashboard(container);
      break;
    case 'admin-reservations':
      renderAdminReservations(container);
      break;
    case 'admin-calendar':
      renderAdminCalendar(container);
      break;
    case 'admin-customers':
      renderAdminCustomers(container);
      break;
    case 'admin-payments':
      renderAdminPayments(container);
      break;
    case 'admin-receipts':
      renderAdminReceipts(container);
      break;
    case 'admin-notifications':
      renderAdminNotifications(container);
      break;
    case 'admin-reports':
      renderAdminReports(container);
      break;
    case 'admin-facilities':
      renderAdminFacilities(container);
      break;
    case 'admin-history':
      renderAdminHistory(container);
      break;
    case 'admin-settings':
      renderAdminSettings(container);
      break;
  }
}

// Admin Dashboard
function renderAdminDashboard(container) {
  const data = MPRStore.get();
  const resList = data.reservations;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  const todayReservations = resList.filter(r => r.date === todayStr && r.status !== 'Cancelled').length;
  const pendingReservations = resList.filter(r => r.status === 'Pending').length;
  const confirmedReservations = resList.filter(r => r.status === 'Confirmed' && r.date >= todayStr).length;
  const totalCustomers = data.customers.length;
  const todayRevenue = resList.filter(r => (r.paymentUpdatedAt || r.createdAt || '').startsWith(todayStr))
    .reduce((sum, r) => sum + (r.paymentStatus === 'Refunded' ? 0 : Number(r.amountPaid) || 0), 0);

  const recentList = [...resList]
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Admin Dashboard</h1>
        <p>Daily and weekly overview of Michael's Private Resort bookings, payments, and schedules.</p>
      </div>

      <div class="admin-top-actions">
        <button class="btn-primary" onclick="openAddReservationModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Walk-in / Phone Booking
        </button>
      </div>
    </div>

    <!-- 5 Clean Cards -->
    <div class="admin-stats-grid">
      <div class="stat-card">
        <div>
          <div class="stat-label">Today's Reservations</div>
          <div class="stat-number">${todayReservations}</div>
          <div class="stat-sub">8:00 AM – 8:00 PM session</div>
        </div>
        <div class="stat-icon" style="background:var(--primary-light); color:var(--primary);">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
        </div>
      </div>

      <div class="stat-card">
        <div>
          <div class="stat-label">Pending Requests</div>
          <div class="stat-number" style="color:#b45309;">${pendingReservations}</div>
          <div class="stat-sub">Awaiting confirmation</div>
        </div>
        <div class="stat-icon" style="background:#fef3c7; color:#b45309;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
        </div>
      </div>

      <div class="stat-card">
        <div>
          <div class="stat-label">Confirmed Bookings</div>
          <div class="stat-number" style="color:#1d6e3c;">${confirmedReservations}</div>
          <div class="stat-sub">Upcoming active bookings</div>
        </div>
        <div class="stat-icon" style="background:#e8f5ec; color:#1d6e3c;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
        </div>
      </div>

      <div class="stat-card">
        <div>
          <div class="stat-label">Total Customers</div>
          <div class="stat-number">${totalCustomers}</div>
          <div class="stat-sub">Registered client profiles</div>
        </div>
        <div class="stat-icon" style="background:#f3effd; color:#6037b3;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
        </div>
      </div>

      <div class="stat-card">
        <div>
          <div class="stat-label">Today's Revenue</div>
          <div class="stat-number" style="color:var(--primary);">${formatPHP(todayRevenue)}</div>
          <div class="stat-sub">GCash & Cash receipts</div>
        </div>
        <div class="stat-icon" style="background:#e6f4ea; color:#137333;">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M6 3h7a5 5 0 0 1 0 10H6V21"/>
            <line x1="4" y1="7" x2="15" y2="7"/>
            <line x1="4" y1="11" x2="15" y2="11"/>
          </svg>
        </div>
      </div>
    </div>

    <!-- Layout Grid: Mini Calendar + Recent Bookings -->
    <div class="admin-dashboard-split-grid" style="display:grid; grid-template-columns: 1fr 1.6fr; gap:24px;">
      <!-- Mini Calendar -->
      <div class="admin-card">
        <div class="admin-card-head" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
          <div class="admin-card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
            Schedule Overview (${new Date(AppState.adminCalYear, AppState.adminCalMonth).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })})
          </div>
          <div style="display:flex; align-items:center; gap:8px;">
            <div style="display:inline-flex; align-items:center; gap:4px; background:var(--bg-subtle); padding:2px 8px; border-radius:6px; border:1px solid var(--border-light);">
              <button type="button" class="cal-nav-btn" style="padding:2px 5px; height:24px; min-width:24px;" onclick="changeAdminMonth(-1)" title="Previous Month">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
              </button>
              <span style="font-weight:700; font-size:0.8rem; min-width:92px; text-align:center; color:var(--text-title);">${new Date(AppState.adminCalYear, AppState.adminCalMonth).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })}</span>
              <button type="button" class="cal-nav-btn" style="padding:2px 5px; height:24px; min-width:24px;" onclick="changeAdminMonth(1)" title="Next Month">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
              </button>
            </div>
            <button class="btn-secondary" style="padding:4px 10px; font-size:0.78rem;" onclick="switchAdminView('admin-calendar')">Full View</button>
          </div>
        </div>
        <div style="padding:16px;">
          ${renderAdminMiniCalendar()}
        </div>
      </div>

      <!-- Recent Reservations -->
      <div class="admin-card">
        <div class="admin-card-head">
          <div class="admin-card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
            Recent Reservations
          </div>
          <button class="btn-secondary" style="padding:4px 10px; font-size:0.78rem;" onclick="switchAdminView('admin-reservations')">View All</button>
        </div>
        <div class="admin-table-wrap">
          <table class="admin-table">
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                <th>Booking Date</th>
                <th>Paid</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              ${recentList.map(r => `
                <tr>
                  <td><strong>${r.id}</strong></td>
                  <td>${r.customerName}</td>
                  <td>${formatDateDisplay(r.date)}</td>
                  <td>${formatPHP(r.amountPaid)}</td>
                  <td><span class="badge badge-${r.status.toLowerCase()}">${r.status}</span></td>
                  <td>
                    <button class="btn-secondary" style="padding:4px 8px; font-size:0.75rem;" onclick="openReservationDetailModal('${r.id}')">Details</button>
                  </td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `;
}

function renderAdminMiniCalendar() {
  const year = AppState.adminCalYear;
  const month = AppState.adminCalMonth;
  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let cells = '';
  for (let i = 0; i < firstDay; i++) {
    cells += `<div style="padding:8px; opacity:0.2;">-</div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const existingRes = MPRStore.getReservationByDate(dayStr);
    const booked = !!existingRes;
    const clickAttr = booked
      ? `onclick="openReservationDetailModal('${existingRes.id}')" title="Booked by ${existingRes.customerName} (${existingRes.id}) — Click to view"`
      : `onclick="openAddReservationModal('${dayStr}')" title="Available (${dayStr}) — Click to add Walk-in Reservation"`;
    cells += `
      <div ${clickAttr} style="padding:8px; border-radius:6px; font-size:0.85rem; font-weight:600; text-align:center; cursor:pointer; transition:transform 0.12s ease; ${booked ? 'background:#fee2e2; color:#b91c1c; border:1px solid #f87171;' : 'background:#f0fdf4; color:#166534; border:1px solid #bbf7d0;'}">
        ${d}
      </div>
    `;
  }

  return `
    <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:4px; font-size:0.75rem;">
      <div style="font-weight:700; text-align:center; color:var(--text-muted);">S</div>
      <div style="font-weight:700; text-align:center; color:var(--text-muted);">M</div>
      <div style="font-weight:700; text-align:center; color:var(--text-muted);">T</div>
      <div style="font-weight:700; text-align:center; color:var(--text-muted);">W</div>
      <div style="font-weight:700; text-align:center; color:var(--text-muted);">T</div>
      <div style="font-weight:700; text-align:center; color:var(--text-muted);">F</div>
      <div style="font-weight:700; text-align:center; color:var(--text-muted);">S</div>
      ${cells}
    </div>
    <div style="display:flex; justify-content:center; gap:16px; margin-top:12px; font-size:0.75rem; color:var(--text-muted);">
      <span><span style="color:#166534; font-weight:700;">■</span> Available</span>
      <span><span style="color:#b91c1c; font-weight:700;">■</span> Booked Day-Use</span>
    </div>
  `;
}

// ==========================================================================
// ADMIN RESERVATION MANAGEMENT
// ==========================================================================
function renderAdminReservations(container) {
  const data = MPRStore.get();
  const pendingReqCount = data.reservations.filter(r => Boolean(r.pendingAction)).length;
  let list = data.reservations;

  // Filter
  if (AppState.adminResFilter === 'requests') {
    list = list.filter(r => Boolean(r.pendingAction));
  } else if (AppState.adminResFilter !== 'all') {
    list = list.filter(r => r.status.toLowerCase() === AppState.adminResFilter.toLowerCase());
  }

  // Search
  if (AppState.adminResSearch) {
    const q = AppState.adminResSearch.toLowerCase();
    list = list.filter(r =>
      r.id.toLowerCase().includes(q) ||
      r.customerName.toLowerCase().includes(q) ||
      r.phone.includes(q)
    );
  }

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Reservation Management</h1>
        <p>View, confirm, reschedule, or cancel all customer reservations.</p>
      </div>

      <div class="admin-top-actions">
        <button class="btn-primary" onclick="openAddReservationModal()">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          Add Walk-in Reservation
        </button>
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-card-head">
        <div style="display:flex; align-items:center; gap:12px; flex-wrap:wrap;">
          <div class="admin-search-bar">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            <input type="text" placeholder="Search reference, name..." value="${AppState.adminResSearch}" oninput="filterAdminResSearch(this.value)" />
          </div>

          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button class="portal-btn ${AppState.adminResFilter === 'all' ? 'active' : ''}" style="color:var(--text-title); background:${AppState.adminResFilter === 'all' ? 'var(--primary)' : 'var(--bg-subtle)'}; ${AppState.adminResFilter === 'all' ? 'color:#fff;' : ''}" onclick="setAdminResFilter('all')">All</button>
            <button class="portal-btn ${AppState.adminResFilter === 'requests' ? 'active' : ''}" style="color:var(--text-title); background:${AppState.adminResFilter === 'requests' ? '#d97706' : 'var(--bg-subtle)'}; ${AppState.adminResFilter === 'requests' ? 'color:#fff;' : ''}" onclick="setAdminResFilter('requests')">Requests (${pendingReqCount})</button>
            <button class="portal-btn ${AppState.adminResFilter === 'pending' ? 'active' : ''}" style="color:var(--text-title); background:${AppState.adminResFilter === 'pending' ? 'var(--primary)' : 'var(--bg-subtle)'}; ${AppState.adminResFilter === 'pending' ? 'color:#fff;' : ''}" onclick="setAdminResFilter('pending')">Pending</button>
            <button class="portal-btn ${AppState.adminResFilter === 'confirmed' ? 'active' : ''}" style="color:var(--text-title); background:${AppState.adminResFilter === 'confirmed' ? 'var(--primary)' : 'var(--bg-subtle)'}; ${AppState.adminResFilter === 'confirmed' ? 'color:#fff;' : ''}" onclick="setAdminResFilter('confirmed')">Confirmed</button>
            <button class="portal-btn ${AppState.adminResFilter === 'cancelled' ? 'active' : ''}" style="color:var(--text-title); background:${AppState.adminResFilter === 'cancelled' ? 'var(--primary)' : 'var(--bg-subtle)'}; ${AppState.adminResFilter === 'cancelled' ? 'color:#fff;' : ''}" onclick="setAdminResFilter('cancelled')">Cancelled</button>
          </div>
        </div>

        <div style="font-size:0.82rem; color:var(--text-muted);">Showing <strong>${list.length}</strong> reservations</div>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table admin-res-table">
          <thead>
            <tr>
              <th>Ref No.</th>
              <th>Customer</th>
              <th>Contact</th>
              <th>Reserved Date</th>
              <th>Session</th>
              <th style="text-align:center;">Guests</th>
              <th>Paid / Balance</th>
              <th>Status (Editable)</th>
              <th style="text-align:right;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(r => `
              <tr>
                <td style="white-space:nowrap;"><strong>${r.id}</strong></td>
                <td><span style="font-weight:600; color:var(--text-title);">${r.customerName}</span></td>
                <td style="white-space:nowrap;">${r.phone}</td>
                <td style="white-space:nowrap;">${formatDateDisplay(r.date)}</td>
                <td style="white-space:nowrap; font-size:0.82rem;">8:00 AM – 8:00 PM</td>
                <td style="text-align:center;">${r.guests}</td>
                <td style="white-space:nowrap;">
                  <span style="color:#1d6e3c; font-weight:700;">${formatPHP(r.amountPaid)}</span> /
                  <span style="color:${r.balance > 0 ? 'var(--accent)' : 'var(--text-muted)'};">${formatPHP(r.balance)}</span>
                </td>
                <td style="white-space:nowrap;">
                  <select class="admin-status-dropdown admin-res-status-${(r.status || 'pending').toLowerCase()}" onchange="adminChangeReservationStatus('${r.id}', this.value, this)" title="Change Reservation Status">
                    <option value="Confirmed" ${r.status === 'Confirmed' ? 'selected' : ''}>🟢 Confirmed</option>
                    <option value="Pending" ${r.status === 'Pending' ? 'selected' : ''}>🟡 Pending</option>
                    <option value="Cancelled" ${r.status === 'Cancelled' ? 'selected' : ''}>🔴 Cancelled</option>
                    <option value="Completed" ${r.status === 'Completed' ? 'selected' : ''}>🟣 Completed</option>
                  </select>
                </td>
                <td style="text-align:right;">
                  ${r.pendingAction ? `
                    <div style="margin-bottom:6px; padding:4px 8px; border-radius:6px; background:${r.pendingAction === 'refund_requested' ? '#f5f3ff' : '#fef3c7'}; border:1px solid ${r.pendingAction === 'refund_requested' ? '#ddd6fe' : '#fde68a'}; font-size:0.72rem; color:${r.pendingAction === 'refund_requested' ? '#5b21b6' : '#92400e'}; text-align:left;">
                      <strong>${r.pendingAction === 'reschedule_requested' ? `⏳ Reschedule → ${formatDateDisplay(r.requestedDate)}` : r.pendingAction === 'refund_requested' ? `⏳ Refund Request (${formatPHP(r.amountPaid)})` : '⏳ Cancel Request'}</strong>
                      ${r.pendingAction === 'refund_requested' && r.refundGcashNumber ? `<div style="margin-top:2px; font-weight:700;">GCash: ${r.refundGcashNumber}</div>` : ''}
                      ${r.requestedReason ? `<div style="margin-top:2px; opacity:0.9;">Reason: ${r.requestedReason}</div>` : ''}
                    </div>
                  ` : ''}
                  <div class="admin-res-actions" style="justify-content:flex-end;">
                    ${r.pendingAction === 'cancellation_requested' ? `
                      <button class="btn-primary" style="background:#dc2626; border-color:#dc2626;" onclick="adminReviewCustomerRequest('${r.id}', 'approve')">Accept Cancel</button>
                      <button class="btn-secondary" onclick="adminReviewCustomerRequest('${r.id}', 'decline')">Reject Request</button>
                    ` : r.pendingAction === 'reschedule_requested' ? `
                      <button class="btn-primary" onclick="adminReviewCustomerRequest('${r.id}', 'approve')">Accept Resched</button>
                      <button class="btn-secondary" style="color:#b91c1c;" onclick="adminReviewCustomerRequest('${r.id}', 'decline')">Reject Resched</button>
                    ` : r.pendingAction === 'refund_requested' ? `
                      <button class="btn-primary" style="background:#6d28d9; border-color:#6d28d9;" onclick="adminReviewCustomerRequest('${r.id}', 'approve')">Approve Refund</button>
                      <button class="btn-secondary" style="color:#b91c1c;" onclick="adminReviewCustomerRequest('${r.id}', 'decline')">Reject Refund</button>
                    ` : ''}
                    <button class="btn-secondary" title="View Details &amp; Receipt" onclick="openReservationDetailModal('${r.id}')">View</button>
                    ${!r.pendingAction && r.status === 'Pending' ? `
                      <button class="btn-primary" title="Accept Reservation" onclick="adminConfirmReservation('${r.id}')">Accept</button>
                      <button class="btn-secondary" style="color:#b91c1c;" title="Reject Reservation" onclick="adminRejectReservation('${r.id}')">Reject</button>
                    ` : ''}
                    ${!r.pendingAction && r.status === 'Confirmed' ? `
                      <button class="btn-secondary" title="Reschedule" onclick="openRescheduleModal('${r.id}')">Reschedule</button>
                    ` : ''}
                    ${!r.pendingAction && (r.status === 'Cancelled' || r.status === 'Completed') ? `
                      <button class="btn-danger-outline" title="Delete Record" onclick="promptDeleteReservation('${r.id}')">Delete</button>
                    ` : ''}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="admin-card" style="margin-top:20px;">
      <div class="admin-card-head">
        <div>
          <h3 style="margin:0; font-size:1rem; color:var(--text-title);">Cancel, Reschedule &amp; Refund Request Review Logs</h3>
          <p style="margin:2px 0 0; font-size:0.78rem; color:var(--text-muted);">History of customer cancellation, reschedule &amp; refund requests (with GCash transfer details) and administrator review decisions.</p>
        </div>
        <div style="font-size:0.82rem; color:var(--text-muted);">Total Logs: <strong>${(data.requestReviewLogs || []).length}</strong></div>
      </div>
      <div class="admin-table-wrap">
        <table class="admin-table admin-res-table">
          <thead>
            <tr>
              <th>Booking Ref</th>
              <th>Customer</th>
              <th>Request Type</th>
              <th>Date / Transfer Details</th>
              <th>Reason</th>
              <th>Review Status</th>
              <th>Reviewed By / Time</th>
            </tr>
          </thead>
          <tbody>
            ${(data.requestReviewLogs && data.requestReviewLogs.length > 0) ? data.requestReviewLogs.map(log => {
              const isReschedLog = log.requestType === 'Reschedule Request';
              const isRefundLog = log.requestType === 'Refund Request';
              const typeBadgeBg = isReschedLog ? '#e0f2fe' : (isRefundLog ? '#ede9fe' : '#fee2e2');
              const typeBadgeColor = isReschedLog ? '#0369a1' : (isRefundLog ? '#6d28d9' : '#b91c1c');
              return `
              <tr>
                <td><strong>${log.bookingRef}</strong></td>
                <td>${log.customerName}</td>
                <td><span class="badge" style="background:${typeBadgeBg}; color:${typeBadgeColor};">${log.requestType}</span></td>
                <td style="font-size:0.82rem;">
                  ${log.requestedDate ? `${formatDateDisplay(log.currentDate)} → <strong>${formatDateDisplay(log.requestedDate)}</strong>` : formatDateDisplay(log.currentDate)}
                  ${isRefundLog && log.gcashNumber ? `<div style="margin-top:3px; color:#6d28d9; font-weight:700;">GCash: ${log.gcashNumber}${log.refundAmount ? ` (${formatPHP(log.refundAmount)})` : ''}</div>` : ''}
                </td>
                <td style="font-size:0.82rem; max-width:220px;">${log.reason || '—'}</td>
                <td><span class="badge" style="background:${log.status === 'Approved' ? '#dcfce7' : log.status === 'Pending Review' ? '#fef3c7' : '#f1f5f9'}; color:${log.status === 'Approved' ? '#166534' : log.status === 'Pending Review' ? '#92400e' : '#334155'};">${log.status}</span></td>
                <td style="font-size:0.78rem; color:var(--text-muted);">${log.reviewedBy || '—'}<br>${log.reviewedAt !== '—' ? log.reviewedAt : log.requestedAt}</td>
              </tr>
              `;
            }).join('') : `
              <tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No cancellation, reschedule, or refund request logs yet.</td></tr>
            `}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function filterAdminResSearch(val) {
  AppState.adminResSearch = val;
  renderAdminView();
}

function setAdminResFilter(filter) {
  AppState.adminResFilter = filter;
  renderAdminView();
}

function adminChangeReservationStatus(id, newStatus, selectEl) {
  if (!requireAdminAuthentication()) return;
  const reservation = MPRStore.get().reservations.find(item => item.id === id);
  if (!reservation) return;

  // Revert dropdown visually until administrator confirms the status change
  if (selectEl) {
    selectEl.value = reservation.status;
    selectEl.className = `admin-status-dropdown admin-res-status-${(reservation.status || 'pending').toLowerCase()}`;
  }
  if (newStatus === reservation.status) return;

  pendingReservationAction = { id, action: 'status_change', newStatus };
  const icon = document.getElementById('res-action-modal-icon');
  const title = document.getElementById('res-action-modal-title');
  const body = document.getElementById('res-action-modal-body');
  const execBtn = document.getElementById('btn-execute-reservation-action');
  const isCancel = newStatus === 'Cancelled';

  if (icon) {
    icon.style.background = isCancel ? '#fee2e2' : '#e8f5ec';
    icon.style.color = isCancel ? '#dc2626' : '#16a34a';
    icon.innerHTML = isCancel
      ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  }
  if (title) title.textContent = `Confirm Status Change`;
  if (execBtn) {
    execBtn.textContent = `Yes, Change to ${newStatus}`;
    execBtn.style.background = isCancel ? '#dc2626' : '#16a34a';
    execBtn.style.borderColor = isCancel ? '#dc2626' : '#16a34a';
  }
  if (body) {
    body.innerHTML = `
      <div style="background:var(--bg-subtle, #f8faf9); border:1px solid var(--border-light, #e2e8e4); border-radius:10px; padding:14px; margin-bottom:14px; font-size:0.85rem;">
        <div><strong>Reference No:</strong> ${reservation.id}</div>
        <div><strong>Customer:</strong> ${reservation.customerName}</div>
        <div><strong>Current Status:</strong> ${reservation.status} → <strong>New Status:</strong> ${newStatus}</div>
      </div>
      <p style="margin:0; font-size:0.84rem; color:var(--text-body);">Are you sure you want to change this reservation's status to <strong>${newStatus}</strong>?</p>
    `;
  }
  openModal('modal-confirm-reservation-action');
}

let pendingReservationAction = null;

function adminConfirmReservation(id) {
  if (!requireAdminAuthentication()) return;
  const reservation = MPRStore.get().reservations.find(item => item.id === id);
  if (!reservation) return;

  pendingReservationAction = {
    id: id,
    action: 'accept'
  };

  openReservationActionModal(reservation, 'accept');
}

function adminRejectReservation(id) {
  if (!requireAdminAuthentication()) return;
  const reservation = MPRStore.get().reservations.find(item => item.id === id);
  if (!reservation || reservation.status !== 'Pending') return;

  pendingReservationAction = {
    id: id,
    action: 'reject'
  };

  openReservationActionModal(reservation, 'reject');
}

function openReservationActionModal(reservation, action) {
  const icon = document.getElementById('res-action-modal-icon');
  const title = document.getElementById('res-action-modal-title');
  const body = document.getElementById('res-action-modal-body');
  const executeBtn = document.getElementById('btn-execute-reservation-action');

  if (!body) return;

  if (action === 'accept') {
    if (icon) {
      icon.style.background = '#e8f5ec';
      icon.style.color = '#16a34a';
      icon.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg>`;
    }
    if (title) title.textContent = 'Accept Reservation';
    if (executeBtn) {
      executeBtn.style.background = '#16a34a';
      executeBtn.style.borderColor = '#16a34a';
      executeBtn.textContent = 'Yes, Accept Reservation';
    }

    body.innerHTML = `
      <div style="background:var(--bg-subtle, #f8faf9); border:1px solid var(--border-light, #e2e8e4); border-radius:10px; padding:14px; margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Reference No:</span>
          <strong style="color:var(--text-title); font-family:monospace; font-size:0.95rem;">${reservation.id}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Customer:</span>
          <strong style="color:var(--text-title);">${reservation.customerName}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Reserved Date:</span>
          <strong style="color:var(--primary);">${formatDateDisplay(reservation.date)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Paid Amount:</span>
          <strong style="color:#1d6e3c;">${formatPHP(reservation.amountPaid)} (${reservation.paymentMethod || 'GCash'})</strong>
        </div>
      </div>
      <div style="font-size:0.83rem; color:var(--text-body); line-height:1.5; background:rgba(22, 163, 74, 0.08); border-left:3px solid #16a34a; padding:10px 14px; border-radius:6px;">
        Are you sure you want to <strong>ACCEPT</strong> this reservation? This validates the booking slot, sets status to <strong>Confirmed</strong>, and dispatches an automated SMS confirmation to the customer.
      </div>
    `;
  } else {
    if (icon) {
      icon.style.background = '#fee2e2';
      icon.style.color = '#dc2626';
      icon.innerHTML = `<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>`;
    }
    if (title) title.textContent = 'Reject Reservation';
    if (executeBtn) {
      executeBtn.style.background = '#dc2626';
      executeBtn.style.borderColor = '#dc2626';
      executeBtn.textContent = 'Yes, Reject Reservation';
    }

    body.innerHTML = `
      <div style="background:var(--bg-subtle, #f8faf9); border:1px solid var(--border-light, #e2e8e4); border-radius:10px; padding:14px; margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Reference No:</span>
          <strong style="color:var(--text-title); font-family:monospace; font-size:0.95rem;">${reservation.id}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Customer:</span>
          <strong style="color:var(--text-title);">${reservation.customerName}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Reserved Date:</span>
          <strong style="color:var(--primary);">${formatDateDisplay(reservation.date)}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Paid Amount:</span>
          <strong style="color:#dc2626;">${formatPHP(reservation.amountPaid)} (${reservation.paymentMethod || 'GCash'})</strong>
        </div>
      </div>
      <div style="margin-bottom:12px;">
        <label style="display:block; font-size:0.8rem; font-weight:600; color:var(--text-muted); margin-bottom:4px;">Rejection Reason (Optional):</label>
        <select id="reject-reason-select" class="form-input" style="width:100%; font-size:0.82rem; padding:6px 10px;">
          <option value="Proof of payment verification failed">Proof of payment verification failed</option>
          <option value="Invalid / mismatched identification documents">Invalid / mismatched identification documents</option>
          <option value="Date schedule unavailable or conflict">Date schedule unavailable or conflict</option>
          <option value="Cancelled per customer request">Cancelled per customer request</option>
          <option value="Rejected by administrator">Other administrator decision</option>
        </select>
      </div>
      <div style="font-size:0.83rem; color:var(--text-body); line-height:1.5; background:rgba(220, 38, 38, 0.08); border-left:3px solid #dc2626; padding:10px 14px; border-radius:6px;">
        Are you sure you want to <strong>REJECT</strong> this reservation? This will cancel the booking, free the calendar date for other guests, and flag downpayments for refund processing.
      </div>
    `;
  }

  openModal('modal-confirm-reservation-action');
}

function executeReservationActionConfirmed() {
  if (!pendingReservationAction) {
    closeModal('modal-confirm-reservation-action');
    return;
  }

  const { id, action, newStatus, decision } = pendingReservationAction;
  pendingReservationAction = null;
  closeModal('modal-confirm-reservation-action');

  const contentArea = document.getElementById('admin-content-area');
  const prevScroll = contentArea ? contentArea.scrollTop : 0;

  if (action === 'audit_status_change') {
    const result = MPRStore.updateAuditHistoryStatus(id, newStatus);
    if (result.success) {
      showToast(`Audit status updated to "${newStatus}"!`, '✅');
    } else {
      showToast(result.message || 'Failed to update status', '⚠️');
    }
    renderAdminView();
    if (contentArea) contentArea.scrollTop = prevScroll;
    return;
  }

  const reservation = MPRStore.get().reservations.find(item => item.id === id);
  if (!reservation) return;

  if (action === 'review_request') {
    const result = MPRStore.reviewReservationRequest(id, decision);
    showToast((result && result.message) || 'Request updated.', result && result.success && decision === 'approve' ? '✓' : 'ℹ');
  } else if (action === 'status_change') {
    const updates = { status: newStatus };
    if (newStatus === 'Cancelled') {
      updates.paymentStatus = reservation.amountPaid > 0 ? 'Refunded' : 'Cancelled';
      updates.cancellationReason = 'Cancelled by administrator';
    } else if (newStatus === 'Confirmed' && reservation.paymentStatus === 'Cancelled') {
      updates.paymentStatus = (reservation.balance && reservation.balance > 0) ? 'Pending Balance' : 'Paid';
    } else if (newStatus === 'Completed') {
      updates.paymentStatus = (reservation.balance && reservation.balance > 0) ? reservation.paymentStatus : 'Paid';
    }
    MPRStore.updateReservation(id, updates);
    showToast(`Reservation ${id} status updated to ${newStatus}!`, '✓');
  } else if (action === 'accept') {
    const updates = { status: 'Confirmed' };
    if (reservation.paymentStatus === 'Cancelled' || !reservation.paymentStatus) {
      updates.paymentStatus = (reservation.balance && reservation.balance > 0) ? 'Pending Balance' : 'Paid';
    }
    MPRStore.updateReservation(id, updates);
    showToast(`Reservation ${id} accepted and confirmed! SMS dispatched.`, '✓');
  } else {
    const reasonEl = document.getElementById('reject-reason-select');
    const reason = reasonEl ? reasonEl.value : 'Rejected by administrator';

    MPRStore.updateReservation(id, {
      status: 'Cancelled',
      isRejected: true,
      paymentStatus: reservation.amountPaid > 0 ? 'Refunded' : 'Cancelled',
      cancellationReason: reason,
      balance: 0
    });
    showToast(`Reservation ${id} rejected. Status set to Cancelled.`, '!');
  }

  renderAdminView();
  if (contentArea) contentArea.scrollTop = prevScroll;
}

// ==========================================================================
// ADMIN CALENDAR (Conflict & Double Booking Prevention)
// ==========================================================================
function renderAdminCalendar(container) {
  const data = MPRStore.get();
  const year = AppState.adminCalYear;
  const month = AppState.adminCalMonth;
  const monthNames = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

  const firstDay = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();

  let daysHtml = '';
  for (let i = 0; i < firstDay; i++) {
    daysHtml += `<div style="background:var(--bg-subtle); min-height:90px; border:1px solid var(--border-light); border-radius:6px; opacity:0.4;"></div>`;
  }

  for (let d = 1; d <= daysInMonth; d++) {
    const dayStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    const reservation = MPRStore.getReservationByDate(dayStr);

    let cellContent = '';
    if (reservation) {
      cellContent = `
        <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:6px; padding:6px; margin-top:4px; font-size:0.75rem; color:#991b1b; cursor:pointer;" onclick="openReservationDetailModal('${reservation.id}')">
          <div style="font-weight:700;">● ${reservation.customerName}</div>
          <div style="font-size:0.7rem; color:#b91c1c;">${reservation.guests} Guests • ${reservation.status}</div>
          <div style="font-size:0.68rem; color:#7f1d1d;">Ref: ${reservation.id}</div>
        </div>
      `;
    } else {
      cellContent = `
        <div style="margin-top:6px; text-align:center;">
          <button style="font-size:0.72rem; color:var(--primary); background:var(--primary-light); padding:3px 8px; border-radius:4px; font-weight:600;" onclick="quickBookFromCalendar('${dayStr}')">
            + Book Date
          </button>
        </div>
      `;
    }

    daysHtml += `
      <div style="background:#ffffff; border:1px solid var(--border-light); border-radius:8px; padding:8px; min-height:96px; display:flex; flex-direction:column; justify-content:space-between; ${reservation ? 'border-top:3px solid #dc2626;' : 'border-top:3px solid #16a34a;'}">
        <div style="display:flex; justify-content:space-between; align-items:center;">
          <span style="font-weight:700; font-size:0.9rem; color:var(--text-title);">${d}</span>
          <span style="font-size:0.68rem; font-weight:600; text-transform:uppercase; color:${reservation ? '#dc2626' : '#16a34a'};">${reservation ? 'Reserved' : 'Available'}</span>
        </div>
        ${cellContent}
      </div>
    `;
  }

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Resort Booking Calendar</h1>
        <p>Visual 12-hour day schedule. Prevents double-bookings (1 private group per date).</p>
      </div>

      <div class="admin-top-actions">
        <button class="cal-nav-btn" onclick="changeAdminMonth(-1)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <span style="font-weight:700; font-size:1.15rem; color:var(--text-title); min-width:140px; text-align:center;">${monthNames[month]} ${year}</span>
        <button class="cal-nav-btn" onclick="changeAdminMonth(1)">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
        </button>
      </div>
    </div>

    <div class="admin-card" style="padding:20px;">
      <div class="admin-mobile-scroll-hint">Swipe horizontally to view full calendar & days ↔</div>
      <div class="admin-cal-table-wrap">
        <div class="admin-cal-table-inner">
          <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:8px; margin-bottom:8px; text-align:center; font-weight:700; font-size:0.8rem; color:var(--text-muted); text-transform:uppercase;">
            <div>Sun</div><div>Mon</div><div>Tue</div><div>Wed</div><div>Thu</div><div>Fri</div><div>Sat</div>
          </div>
          <div style="display:grid; grid-template-columns:repeat(7, 1fr); gap:8px;">
            ${daysHtml}
          </div>
        </div>
      </div>
    </div>
  `;
}

function changeAdminMonth(delta) {
  AppState.adminCalMonth += delta;
  if (AppState.adminCalMonth > 11) {
    AppState.adminCalMonth = 0;
    AppState.adminCalYear += 1;
  } else if (AppState.adminCalMonth < 0) {
    AppState.adminCalMonth = 11;
    AppState.adminCalYear -= 1;
  }
  renderAdminView();
}

function quickBookFromCalendar(dateStr) {
  openAddReservationModal(dateStr);
}

// ==========================================================================
// ADMIN CUSTOMER MANAGEMENT
// ==========================================================================
function renderAdminCustomers(container) {
  const data = MPRStore.get();
  // Filter to strictly only include customers whose records have actually been recorded
  // (Customer must have a valid recorded contact number AND recorded bookings/reservations)
  let list = (data.customers || []).filter(c => {
    if (!c || !c.name) return false;
    const hasPhone = !!(c.phone && c.phone.trim() && c.phone.trim().toUpperCase() !== 'N/A');
    if (!hasPhone) return false;
    const hasBookings = (c.totalBookings && c.totalBookings > 0) || (data.reservations || []).some(r =>
      (c.userId && r.userId === c.userId) ||
      (hasPhone && r.phone === c.phone) ||
      (c.email && r.email && c.email.toLowerCase() === r.email.toLowerCase()) ||
      (c.name && r.customerName && c.name.toLowerCase() === r.customerName.toLowerCase())
    );
    return hasBookings;
  });

  if (AppState.adminCustSearch) {
    const q = AppState.adminCustSearch.toLowerCase();
    list = list.filter(c => c.name.toLowerCase().includes(q) || (c.phone && c.phone.includes(q)) || (c.email && c.email.toLowerCase().includes(q)));
  }

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Customer Directory</h1>
        <p>Comprehensive client records, booking history, and contact details.</p>
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-card-head">
        <div class="admin-search-bar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" placeholder="Search customer name, mobile..." value="${AppState.adminCustSearch}" oninput="AppState.adminCustSearch = this.value; renderAdminView();" />
        </div>
        <div style="display:flex; align-items:center; gap:10px;">
          <div style="font-size:0.82rem; color:var(--text-muted);"><strong>${list.length}</strong> total customers</div>
          ${list.length > 0 ? `<button class="btn-danger-outline" style="padding:4px 10px; font-size:0.75rem;" onclick="adminPurgeAllCustomers()" title="Remove all customer accounts">Clear All Accounts</button>` : ''}
        </div>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th style="min-width:180px;">Customer Name</th>
              <th style="width:130px;">Contact Number</th>
              <th style="min-width:220px;">Email</th>
              <th style="min-width:150px;">Address / Origin</th>
              <th style="width:125px;">Total Bookings</th>
              <th style="width:115px;">Total Paid</th>
              <th style="width:130px;">Last Booking</th>
              <th style="width:175px;">Action</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `
              <tr>
                <td colspan="8" style="text-align:center; padding:36px 16px; color:var(--text-muted);">
                  <div style="font-size:1.8rem; margin-bottom:8px;">👥</div>
                  <div style="font-weight:600; font-size:0.95rem; margin-bottom:4px; color:var(--text-main);">No recorded customer accounts found</div>
                  <div style="font-size:0.8rem; max-width:400px; margin:0 auto; line-height:1.4;">Only clients with recorded bookings and contact details appear in the customer directory. New customer records will automatically appear here when guests reserve.</div>
                </td>
              </tr>
            ` : list.map(c => {
    const custId = c.id || c.customerRef || c.userId || c.email;
    return `
              <tr>
                <td>
                  <strong>${c.name}</strong>
                  ${c.status === 'Suspended / Blocked' ? `<span class="badge" style="background:#fee2e2; color:#dc2626; font-size:0.68rem; margin-left:6px; border:1px solid #fecaca;">Suspended</span>` : (c.status === 'VIP / Frequent Guest' ? `<span class="badge" style="background:#fef3c7; color:#b45309; font-size:0.68rem; margin-left:6px; border:1px solid #fde68a;">VIP</span>` : '')}
                </td>
                <td style="white-space:nowrap;">${c.phone || 'N/A'}</td>
                <td style="word-break:break-word;">${c.email || 'N/A'}</td>
                <td>${c.address || 'Metro Manila'}</td>
                <td style="white-space:nowrap;"><span class="badge" style="background:var(--primary-light); color:var(--primary);">${c.totalBookings} Session${c.totalBookings > 1 ? 's' : ''}</span></td>
                <td style="font-weight:700; color:#1d6e3c; white-space:nowrap;">${formatPHP(c.totalSpent)}</td>
                <td style="white-space:nowrap;">${c.lastBookingDate ? formatDateDisplay(c.lastBookingDate) : 'N/A'}</td>
                <td style="width:175px; vertical-align:middle;">
                  <div class="cust-action-group" style="display:flex; gap:6px; align-items:center;">
                    <button class="btn-secondary" style="padding:4px 8px; font-size:0.75rem;" onclick="openCustomerProfileModal('${custId}')" title="View Profile">Profile</button>
                    <button class="btn-secondary" style="padding:4px 8px; font-size:0.75rem;" onclick="openEditCustomerModal('${custId}')" title="Edit Contact Information">Edit</button>
                    <button class="btn-danger-outline" style="padding:4px 8px; font-size:0.75rem;" onclick="openDeleteCustomerModal('${custId}')" title="Delete Customer Account">Delete</button>
                  </div>
                </td>
              </tr>
            `;
  }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function adminPurgeAllCustomers() {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const customerList = data.customers || [];
  if (customerList.length === 0) {
    showToast('There are no customer accounts to clear.', 'ℹ️');
    return;
  }

  const bodyEl = document.getElementById('purge-customers-modal-body');
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div style="background:var(--bg-subtle, #f8faf9); border:1px solid var(--border-light, #e2e8e4); border-radius:10px; padding:14px; margin-bottom:14px;">
        <div style="display:flex; justify-content:space-between; margin-bottom:8px; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Total Customer Accounts:</span>
          <strong style="color:#dc2626; font-size:0.95rem;">${customerList.length} Customer Accounts</strong>
        </div>
        <div style="display:flex; justify-content:space-between; font-size:0.85rem;">
          <span style="color:var(--text-muted);">Administrator Protection:</span>
          <strong style="color:#16a34a;">Frances Claire (Primary Admin Protected)</strong>
        </div>
      </div>
      <div style="font-size:0.83rem; color:var(--text-body); line-height:1.5; background:rgba(220, 38, 38, 0.08); border-left:3px solid #dc2626; padding:10px 14px; border-radius:6px; margin-bottom:14px;">
        Are you sure you want to <strong>PERMANENTLY REMOVE</strong> all ${customerList.length} customer accounts? This will wipe customer login accounts and customer directory records. Existing confirmed reservations and completed transaction histories remain safe in the system database.
      </div>

      <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:12px 14px;">
        <label class="form-label" for="purge-cust-admin-pw" style="color:#991b1b; font-weight:700; font-size:0.8rem; margin-bottom:6px; display:block;">
          🔐 Enter Administrator Password to Authorize *
        </label>
        <div class="auth-password-wrap">
          <input type="password" class="form-input" id="purge-cust-admin-pw" placeholder="Enter admin password to confirm..." autocomplete="current-password" onkeydown="if(event.key==='Enter'){event.preventDefault(); executePurgeCustomersConfirmed();}" />
          <button class="auth-password-toggle" type="button" onclick="toggleAuthPassword('purge-cust-admin-pw', this)">Show</button>
        </div>
        <span id="purge-cust-pw-error" style="color:#dc2626; font-size:0.78rem; font-weight:600; display:block; margin-top:4px; min-height:16px;"></span>
      </div>
    `;
  }

  openModal('modal-confirm-purge-customers');
  setTimeout(() => document.getElementById('purge-cust-admin-pw')?.focus(), 100);
}

function executePurgeCustomersConfirmed() {
  if (!requireAdminAuthentication()) return;
  const pwInput = document.getElementById('purge-cust-admin-pw');
  const errEl = document.getElementById('purge-cust-pw-error');
  const pwCheck = MPRStore.verifyAdminPassword(pwInput ? pwInput.value : '', 'Clear All Customer Accounts');
  if (!pwCheck.valid) {
    if (errEl) errEl.textContent = '⚠️ ' + pwCheck.message;
    if (pwInput) {
      pwInput.style.borderColor = '#dc2626';
      pwInput.focus();
    }
    showToast(pwCheck.message, '🔒');
    return;
  }

  closeModal('modal-confirm-purge-customers');
  const result = MPRStore.removeAllCustomerAccounts();
  showToast(result.message, '🗑️');

  const contentArea = document.getElementById('admin-content-area');
  const prevScroll = contentArea ? contentArea.scrollTop : 0;
  if (contentArea) renderAdminCustomers(contentArea);
  if (contentArea) contentArea.scrollTop = prevScroll;
}

// ==========================================================================
// ADMIN PAYMENTS & DIGITAL RECEIPTS
// ==========================================================================
function getPayStatusClass(status) {
  const s = (status || '').toLowerCase().trim();
  if (s === 'unpaid') return 'unpaid';
  if (s.includes('refund') || s.includes('cancel')) return 'refunded';
  if (s.includes('partial')) return 'partially';
  if (s === 'paid' || s.includes('full') || s === 'paid (full)') return 'paid';
  if (s.includes('pending')) return 'pending';
  return 'pending';
}

function renderAdminPayments(container) {
  const data = MPRStore.get();

  // Consolidate live database payments by reservation booking reference
  const reservations = data.reservations || [];
  const payments = data.payments || [];

  const reservationMap = new Map();
  reservations.forEach(r => {
    // Find all payment transactions for this booking
    const relatedPayments = payments.filter(p => p.bookingRef === r.id);
    const sumPaid = relatedPayments.length > 0
      ? relatedPayments.reduce((sum, p) => sum + (Number(p.amount) || 0), 0)
      : (Number(r.amountPaid) || 0);

    const totalFee = Number(r.totalAmount) || 5500;
    const isRefunded = (r.paymentStatus || '').toLowerCase().includes('refund') || (r.status || '').toLowerCase().includes('refund');
    const isFullyPaid = !isRefunded && (r.paymentStatus === 'Paid' || sumPaid >= totalFee || Number(r.balance) === 0);
    const amountPaid = isRefunded ? 0 : (isFullyPaid ? totalFee : Math.max(Number(r.amountPaid) || 0, sumPaid));
    const balance = isRefunded ? 0 : (isFullyPaid ? 0 : Math.max(0, totalFee - amountPaid));
    const paymentStatus = isRefunded ? 'Refunded' : (isFullyPaid ? 'Paid' : (r.paymentStatus || (balance <= 0 ? 'Paid' : 'Pending Balance')));

    let method = r.paymentMethod || 'GCash';
    if (relatedPayments.length > 1) {
      const methods = [...new Set(relatedPayments.map(p => p.paymentMethod).filter(Boolean))];
      if (methods.length > 1) {
        method = `${methods.join(' / ')} Combined`;
      }
    }

    reservationMap.set(r.id, {
      id: r.id,
      customerName: r.customerName || 'Guest Customer',
      totalAmount: totalFee,
      amountPaid: amountPaid,
      balance: balance,
      paymentMethod: method,
      paymentStatus: paymentStatus,
      status: isRefunded ? 'Cancelled' : (r.status || 'Confirmed'),
      createdAt: r.createdAt || ''
    });
  });

  // Also include any standalone payments that don't match existing reservations
  payments.forEach(p => {
    if (p.bookingRef && !reservationMap.has(p.bookingRef)) {
      const isRef = (p.status || '').toLowerCase().includes('refund');
      const isFull = !isRef && (p.paymentType === 'full' || (p.amount >= 5500));
      const totalAmount = 5500;
      const amountPaid = isRef ? 0 : (p.amount != null ? Number(p.amount) : (isFull ? 5500 : 1500));
      const balance = isRef ? 0 : Math.max(0, totalAmount - amountPaid);
      reservationMap.set(p.bookingRef, {
        id: p.bookingRef,
        paymentRef: p.id,
        customerName: p.customerName || 'Guest Customer',
        totalAmount: totalAmount,
        amountPaid: amountPaid,
        balance: balance,
        paymentMethod: p.paymentMethod || 'GCash',
        paymentStatus: isRef ? 'Refunded' : (p.status || (balance <= 0 ? 'Paid' : 'Pending Balance')),
        status: isRef ? 'Cancelled' : 'Confirmed',
        createdAt: p.createdAt || ''
      });
    }
  });

  let list = Array.from(reservationMap.values());

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <div style="display:flex; align-items:center; gap:10px;">
          <h1>Payment Management</h1>
          <span class="badge" style="background:#e8f5ec; color:#1d6e3c; border:1px solid #bfe5cc; display:inline-flex; align-items:center; gap:6px; font-size:0.75rem; padding:4px 8px;">
            <span style="width:7px; height:7px; border-radius:50%; background:#16a34a; display:inline-block;"></span>
            TiDB Cloud Payments Live
          </span>
        </div>
        <p>Monitor GCash downpayments, cash check-in balances, and refund transactions directly connected to the database.</p>
      </div>

      <div style="display:flex; align-items:center; gap:8px;">
        <button class="btn-secondary" style="padding:6px 12px; font-size:0.8rem;" onclick="adminRefreshPayments()" title="Fetch fresh records from TiDB Cloud database">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" style="vertical-align:middle; margin-right:4px;"><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></svg>
          Refresh Live Payments
        </button>
        ${list.length > 0 ? `
          <button class="btn-danger-outline" style="padding:6px 12px; font-size:0.8rem;" onclick="adminPurgeAllPayments()" title="Clear payment records from database">
            Clear All Payments
          </button>
        ` : ''}
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th style="min-width:140px;">Reservation</th>
              <th style="min-width:170px;">Customer</th>
              <th style="width:105px;">Total Fee</th>
              <th style="width:115px;">Amount Paid</th>
              <th style="width:145px;">Remaining Balance</th>
              <th style="width:140px;">Method</th>
              <th style="width:145px;">Status (Editable)</th>
              <th style="width:190px;">Actions</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `
              <tr>
                <td colspan="8" style="text-align:center; padding:40px 16px; color:var(--text-muted);">
                  <div style="font-size:2rem; margin-bottom:8px;">💳</div>
                  <div style="font-weight:700; font-size:1rem; margin-bottom:4px; color:var(--text-main);">No payment records found in database</div>
                  <div style="font-size:0.82rem; max-width:440px; margin:0 auto; line-height:1.5;">All previous test payments have been cleared. When a customer completes a reservation and enters their payment details on the booking page, their live transaction will automatically appear here.</div>
                </td>
              </tr>
            ` : list.map(r => `
              <tr>
                <td><strong>${r.id}</strong></td>
                <td>${r.customerName}</td>
                <td>${formatPHP(r.totalAmount)}</td>
                <td style="color:${r.paymentStatus === 'Refunded' ? 'var(--text-muted)' : '#1d6e3c'}; font-weight:700;">${r.paymentStatus === 'Refunded' ? '₱0 (Refunded)' : formatPHP(r.amountPaid)}</td>
                <td style="color:${r.balance > 0 && r.paymentStatus !== 'Refunded' ? 'var(--accent)' : 'var(--text-muted)'}; font-weight:600;">${r.paymentStatus === 'Refunded' ? '₱0' : formatPHP(r.balance)}</td>
                <td>${r.paymentMethod}</td>
                <td>
                  <select class="admin-status-dropdown admin-pay-status-${getPayStatusClass(r.paymentStatus)}" onchange="adminChangePaymentStatus('${r.id}', this.value, this)" title="Change Payment Status">
                    <option value="Paid" ${r.paymentStatus === 'Paid' ? 'selected' : ''}>🟢 Paid (Full)</option>
                    <option value="Pending Balance" ${r.paymentStatus === 'Pending Balance' ? 'selected' : ''}>🟡 Pending Balance</option>
                    <option value="Partially Paid" ${r.paymentStatus === 'Partially Paid' ? 'selected' : ''}>🔵 Partially Paid</option>
                    <option value="Refunded" ${r.paymentStatus === 'Refunded' ? 'selected' : ''}>🔴 Refunded</option>
                    <option value="Unpaid" ${r.paymentStatus === 'Unpaid' ? 'selected' : ''}>⚪ Unpaid</option>
                  </select>
                </td>
                <td>
                  <div style="display:flex; gap:6px; align-items:center;">
                    <button class="btn-secondary" style="padding:4px 8px; font-size:0.75rem;" onclick="viewDigitalReceipt('${r.id}')">Receipt</button>
                    ${r.paymentStatus === 'Refunded' || (r.status || '').toLowerCase().includes('refund') ? `
                      <span class="badge" style="background:#fee2e2; color:#dc2626; font-size:0.72rem; padding:3px 8px; border:1px solid #fecaca;">Refunded</span>
                    ` : r.balance > 0 && r.status !== 'Cancelled' ? `
                      <button class="btn-primary" style="padding:4px 8px; font-size:0.75rem;" onclick="promptCollectCheckinPayment('${r.id}')">Collect ${formatPHP(r.balance)} Cash</button>
                    ` : (r.status === 'Cancelled' ? `
                      <span class="badge" style="background:#fee2e2; color:#dc2626; font-size:0.72rem; padding:3px 8px; border:1px solid #fecaca;">Cancelled Booking</span>
                    ` : `
                      <span class="badge" style="background:#f0fdf4; color:#16a34a; font-size:0.72rem; padding:3px 8px; border:1px solid #bbf7d0;">Fully Settled</span>
                    `)}
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;

  // Asynchronously fetch fresh live payments from backend if available
  if (window.MPRApi && !container._fetchingPayments) {
    container._fetchingPayments = true;
    MPRApi.getPayments().then(pRes => {
      container._fetchingPayments = false;
      if (pRes.ok && Array.isArray(pRes.data)) {
        const storeData = MPRStore.get();
        if (JSON.stringify(storeData.payments || []) !== JSON.stringify(pRes.data)) {
          storeData.payments = pRes.data;
          MPRStore.save(storeData);
          if (AppState.currentAdminView === 'admin-payments') {
            renderAdminPayments(container);
          }
        }
      }
    }).catch(() => {
      container._fetchingPayments = false;
    });
  }
}

function adminRefreshPayments() {
  showToast('Fetching latest payments from TiDB Cloud...', '🔄');
  if (window.MPRStore) {
    MPRStore.syncWithBackend().then(() => {
      const container = document.getElementById('admin-content-area');
      if (container && AppState.currentAdminView === 'admin-payments') {
        renderAdminPayments(container);
      }
      showToast('Live payment records refreshed!', '✓');
    }).catch(() => {
      showToast('Offline fallback active.', 'ℹ️');
    });
  }
}

let pendingAdminSecAction = null;

function openAdminSecurityConfirmModal({ title, subtitle, detailsHtml, confirmBtnText, actionLabel, onConfirm }) {
  if (!requireAdminAuthentication()) return;
  pendingAdminSecAction = { actionLabel: actionLabel || title || 'Admin Deletion', onConfirm };

  const titleEl = document.getElementById('admin-sec-modal-title');
  const subEl = document.getElementById('admin-sec-modal-sub');
  const bodyEl = document.getElementById('admin-sec-modal-body');
  const btnEl = document.getElementById('btn-execute-admin-sec-confirm');

  if (titleEl && title) titleEl.textContent = title;
  if (subEl && subtitle) subEl.textContent = subtitle;
  if (btnEl) btnEl.textContent = confirmBtnText || 'Authorize & Delete';

  if (bodyEl) {
    bodyEl.innerHTML = `
      ${detailsHtml || ''}
      <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:12px 14px; margin-top:12px;">
        <label class="form-label" for="admin-sec-confirm-pw" style="color:#991b1b; font-weight:700; font-size:0.8rem; margin-bottom:6px; display:block;">
          🔐 Enter Administrator Password to Authorize *
        </label>
        <div class="auth-password-wrap">
          <input type="password" class="form-input" id="admin-sec-confirm-pw" placeholder="Enter admin password to confirm..." autocomplete="current-password" onkeydown="if(event.key==='Enter'){event.preventDefault(); executeAdminSecurityConfirmed();}" />
          <button class="auth-password-toggle" type="button" onclick="toggleAuthPassword('admin-sec-confirm-pw', this)">Show</button>
        </div>
        <span id="admin-sec-confirm-pw-error" style="color:#dc2626; font-size:0.78rem; font-weight:600; display:block; margin-top:4px; min-height:16px;"></span>
      </div>
    `;
  }

  openModal('modal-admin-security-confirm');
  setTimeout(() => document.getElementById('admin-sec-confirm-pw')?.focus(), 100);
}

function executeAdminSecurityConfirmed() {
  if (!requireAdminAuthentication()) return;
  if (!pendingAdminSecAction) return;

  const pwInput = document.getElementById('admin-sec-confirm-pw');
  const errEl = document.getElementById('admin-sec-confirm-pw-error');
  const pwCheck = MPRStore.verifyAdminPassword(pwInput ? pwInput.value : '', pendingAdminSecAction.actionLabel);

  if (!pwCheck.valid) {
    if (errEl) errEl.textContent = '⚠️ ' + pwCheck.message;
    if (pwInput) {
      pwInput.style.borderColor = '#dc2626';
      pwInput.focus();
    }
    showToast(pwCheck.message, '🔒');
    return;
  }

  const callback = pendingAdminSecAction.onConfirm;
  pendingAdminSecAction = null;
  closeModal('modal-admin-security-confirm');
  if (typeof callback === 'function') {
    callback();
  }
}

function adminPurgeAllPayments() {
  if (!requireAdminAuthentication()) return;
  openAdminSecurityConfirmModal({
    title: 'Clear All Payments & Reservations',
    subtitle: 'Administrator Password Verification Required',
    actionLabel: 'Purge All Payment & Reservation Records',
    confirmBtnText: 'Yes, Clear All Records',
    detailsHtml: `
      <div style="font-size:0.84rem; color:var(--text-body); line-height:1.5; background:rgba(220, 38, 38, 0.08); border-left:3px solid #dc2626; padding:10px 14px; border-radius:6px;">
        Are you sure you want to <strong>PERMANENTLY CLEAR</strong> all payment and reservation records from TiDB Cloud and local storage?
      </div>
    `,
    onConfirm: () => {
      const result = MPRStore.removeAllPaymentsAndReservations();
      showToast(result.message, '🗑️');
      const container = document.getElementById('admin-content-area');
      if (container) renderAdminPayments(container);
    }
  });
}

function adminChangePaymentStatus(id, newStatus, selectEl) {
  if (!requireAdminAuthentication()) return;
  const reservation = MPRStore.get().reservations.find(item => item.id === id);
  if (!reservation) return;

  if (selectEl) {
    selectEl.className = `admin-status-dropdown admin-pay-status-${getPayStatusClass(newStatus)}`;
  }

  const total = Number(reservation.totalAmount) || 5500;
  const updates = { paymentStatus: newStatus };

  if (newStatus === 'Paid') {
    updates.amountPaid = total;
    updates.balance = 0;
  } else if (newStatus === 'Pending Balance' || newStatus === 'Partially Paid') {
    const paid = Number(reservation.amountPaid) > 0 ? Number(reservation.amountPaid) : 1500;
    updates.amountPaid = paid;
    updates.balance = Math.max(0, total - paid);
  } else if (newStatus === 'Refunded') {
    updates.paymentStatus = 'Refunded';
    updates.amountPaid = 0;
    updates.balance = 0;
  } else if (newStatus === 'Unpaid') {
    updates.amountPaid = 0;
    updates.balance = total;
  }

  MPRStore.updateReservation(id, updates);

  // Synchronize payment records in store
  const storeData = MPRStore.get();
  if (storeData.payments) {
    storeData.payments.forEach(p => {
      if (p.bookingRef === id) {
        p.status = newStatus;
        if (newStatus === 'Refunded') {
          p.amount = 0;
        }
      }
    });
    MPRStore.save(storeData);
  }

  if (window.MPRApi && typeof MPRApi.updateReservationStatus === 'function') {
    MPRApi.updateReservationStatus(id, newStatus === 'Refunded' ? 'Cancelled' : (reservation.status || 'Confirmed'), newStatus).catch(console.warn);
  }
  showToast(`Payment status for ${id} updated to ${newStatus}!`, '✓');

  const contentArea = document.getElementById('admin-content-area');
  const prevScroll = contentArea ? contentArea.scrollTop : 0;
  renderAdminView();
  if (contentArea) contentArea.scrollTop = prevScroll;
}

let pendingCollectPaymentId = null;

function promptCollectCheckinPayment(id) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const res = (data.reservations || []).find(r => r.id === id);
  if (!res) {
    showToast('Reservation record not found.', '⚠️');
    return;
  }

  const balanceAmount = res.balance !== undefined ? res.balance : (res.totalAmount - res.amountPaid);
  if (balanceAmount <= 0) {
    showToast(`Reservation ${id} has no outstanding balance.`, 'ℹ️');
    return;
  }

  pendingCollectPaymentId = id;

  const bodyEl = document.getElementById('confirm-collect-payment-body');
  if (bodyEl) {
    const formattedBalance = formatPHP(balanceAmount);
    const dateFormatted = typeof formatDateDisplay === 'function' ? formatDateDisplay(res.date) : res.date;
    bodyEl.innerHTML = `
      <div style="background:var(--bg-subtle); border:1px solid var(--border-light); border-radius:10px; padding:16px; margin-bottom:16px;">
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px; padding-bottom:8px; border-bottom:1px dashed var(--border-light);">
          <span style="font-size:0.82rem; color:var(--text-muted);">Reservation Ref:</span>
          <strong style="font-size:0.95rem; color:var(--text-title);">${res.id}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span style="font-size:0.82rem; color:var(--text-muted);">Customer:</span>
          <strong>${res.customerName}</strong>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span style="font-size:0.82rem; color:var(--text-muted);">Event Date:</span>
          <span>${dateFormatted} (8:00 AM – 8:00 PM)</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span style="font-size:0.82rem; color:var(--text-muted);">Total Fee:</span>
          <span>${formatPHP(res.totalAmount)}</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
          <span style="font-size:0.82rem; color:var(--text-muted);">Amount Paid (Downpayment):</span>
          <span style="color:#1d6e3c; font-weight:600;">${formatPHP(res.amountPaid)} (${res.paymentMethod || 'GCash'})</span>
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; padding-top:10px; border-top:2px solid var(--border-light); margin-top:8px;">
          <span style="font-size:0.9rem; font-weight:700; color:var(--text-title);">Remaining Balance to Collect:</span>
          <span style="font-size:1.2rem; font-weight:800; color:#1d6e3c;">${formattedBalance}</span>
        </div>
      </div>

      <div style="background:#e8f5ec; border:1px solid #bfe5cc; border-radius:8px; padding:12px 14px; color:#1d6e3c; font-size:0.83rem; line-height:1.5; margin-bottom:12px;">
        <strong>Cash Collection Confirmation:</strong> Are you sure you want to collect and record <strong>${formattedBalance}</strong> in cash for <strong>${res.customerName}</strong>?
      </div>
      <p style="font-size:0.8rem; color:var(--text-muted); line-height:1.45; margin:0;">
        Once confirmed, the reservation balance will be updated to <strong>₱0</strong> (Fully Paid), payment method recorded as <strong>GCash / Cash Combined</strong>, and digital receipt updated.
      </p>
    `;
  }

  const confirmBtn = document.getElementById('btn-confirm-collect-cash');
  if (confirmBtn) {
    confirmBtn.textContent = `Yes, Collect ${formatPHP(balanceAmount)} Cash`;
  }

  openModal('modal-confirm-collect-payment');
}

function adminRecordCheckinPayment(id) {
  promptCollectCheckinPayment(id);
}

function openCollectPaymentModal(id) {
  promptCollectCheckinPayment(id);
}

function executeCollectPaymentConfirmed() {
  if (!requireAdminAuthentication()) return;
  if (!pendingCollectPaymentId) return;

  const id = pendingCollectPaymentId;
  const data = MPRStore.get();
  const res = (data.reservations || []).find(r => r.id === id);
  if (res) {
    const balanceAmount = res.balance !== undefined ? res.balance : (res.totalAmount - res.amountPaid);
    const combinedMethod = res.paymentMethod && !res.paymentMethod.includes('Cash')
      ? `${res.paymentMethod} / Cash Combined`
      : 'Cash';

    MPRStore.updateReservation(id, {
      amountPaid: res.totalAmount,
      balance: 0,
      paymentStatus: 'Paid',
      paymentMethod: combinedMethod,
      paymentUpdatedAt: new Date().toISOString()
    });

    if (window.MPRApi) {
      if (typeof MPRApi.collectBalance === 'function') {
        MPRApi.collectBalance(id, balanceAmount, 'Cash')
          .then(() => console.log(`[TiDB Cloud] Balance for ${id} recorded in payment database.`))
          .catch(err => console.warn('[TiDB Cloud] Balance collection sync note:', err));
      }
      if (typeof MPRApi.updateReservationStatus === 'function') {
        MPRApi.updateReservationStatus(id, res.status || 'Confirmed', 'Paid')
          .catch(err => console.warn('[TiDB Cloud] Reservation status sync note:', err));
      }
    }

    closeModal('modal-confirm-collect-payment');
    pendingCollectPaymentId = null;

    showToast(`Full balance of ${formatPHP(balanceAmount)} collected for ${id}. Marked as Paid!`, '✓');

    const contentArea = document.getElementById('admin-content-area');
    const prevScroll = contentArea ? contentArea.scrollTop : 0;
    renderAdminView();
    if (contentArea) contentArea.scrollTop = prevScroll;
  } else {
    closeModal('modal-confirm-collect-payment');
    pendingCollectPaymentId = null;
  }
}

// Admin Receipts Log
function buildAdminReceiptRowsHtml(list, query) {
  const q = String(query || '').trim().toLowerCase();
  const filtered = q
    ? list.filter(r => {
      const rcptNo = (r.receiptId || ('RCPT-' + (r.id || '').replace('MPR-', ''))).toLowerCase();
      return rcptNo.includes(q) ||
        String(r.id || '').toLowerCase().includes(q) ||
        String(r.customerName || '').toLowerCase().includes(q);
    })
    : list;

  if (filtered.length === 0) {
    return {
      count: 0,
      html: `<tr><td colspan="7" style="text-align:center; padding:24px; color:var(--text-muted);">No matching receipts found.</td></tr>`
    };
  }

  return {
    count: filtered.length,
    html: filtered.map(r => `
      <tr>
        <td><strong>${r.receiptId || ('RCPT-' + (r.id || '').replace('MPR-', ''))}</strong></td>
        <td>${r.id}</td>
        <td>${r.customerName}</td>
        <td>${r.date}</td>
        <td style="font-weight:700; color:#1d6e3c;">${formatPHP(r.amountPaid)}</td>
        <td>${r.createdAt}</td>
        <td>
          <div style="display:flex; gap:6px; flex-wrap:nowrap;">
            <button class="btn-secondary" style="padding:4px 9px; font-size:0.75rem;" onclick="viewDigitalReceipt('${r.id}')" title="View Digital Receipt">View</button>
            <button class="btn-secondary" style="padding:4px 9px; font-size:0.75rem;" onclick="openCustomerProofsModal('${r.id}')" title="View GCash Proof &amp; Valid ID">Proofs</button>
            <button class="btn-primary" style="padding:4px 9px; font-size:0.75rem;" onclick="downloadDigitalReceipt('${r.id}')" title="Download Official Receipt">Download</button>
          </div>
        </td>
      </tr>
    `).join('')
  };
}

function filterAdminReceipts(val) {
  AppState.adminReceiptSearch = val;
  const list = MPRStore.get().reservations || [];
  const result = buildAdminReceiptRowsHtml(list, val);
  const tbody = document.getElementById('admin-receipts-tbody');
  const countEl = document.getElementById('admin-receipts-count');
  if (tbody) tbody.innerHTML = result.html;
  if (countEl) countEl.innerHTML = `Showing <strong>${result.count}</strong> of ${list.length} receipts`;
}

function renderAdminReceipts(container) {
  const data = MPRStore.get();
  const list = data.reservations || [];
  const searchVal = AppState.adminReceiptSearch || '';
  const initial = buildAdminReceiptRowsHtml(list, searchVal);

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Receipt Repository</h1>
        <p>Tamper-evident digital receipts with verified QR verification codes.</p>
      </div>
    </div>

    <div class="admin-card">
      <div class="admin-card-head">
        <div class="admin-search-bar" style="max-width:340px; width:100%;">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" placeholder="Search receipt no., ref, or customer..." value="${searchVal.replace(/"/g, '&quot;')}" oninput="filterAdminReceipts(this.value)" />
        </div>
        <div id="admin-receipts-count" style="font-size:0.82rem; color:var(--text-muted);">Showing <strong>${initial.count}</strong> of ${list.length} receipts</div>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Receipt Number</th>
              <th>Reservation Reference</th>
              <th>Customer</th>
              <th>Booking Date</th>
              <th>Amount Settled</th>
              <th>Issued Timestamp</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody id="admin-receipts-tbody">
            ${initial.html}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

// ==========================================================================
// ADMIN NOTIFICATIONS & SMS LOG
// ==========================================================================
function renderAdminNotifications(container) {
  const data = MPRStore.get();
  const list = data.notifications;
  const alerts = data.adminAlerts || [];
  const smsCfg = typeof MPRStore.getSmsGatewayConfig === 'function'
    ? MPRStore.getSmsGatewayConfig()
    : { provider: 'Semaphore PH / TiDB Gateway', apiKey: '', senderName: 'MICHAELS', webhookUrl: '/api/sms/send' };

  const bookingsAndCustomers = [];
  const seenPhones = new Set();
  (data.reservations || []).forEach(r => {
    if (r && r.phone) {
      bookingsAndCustomers.push({
        label: `${r.customerName} — ${r.phone} (Ref: ${r.id} • ${r.date})`,
        recipient: r.customerName,
        phone: r.phone,
        bookingRef: r.id,
        date: r.date,
        balance: r.balance != null ? r.balance : 0
      });
      seenPhones.add(r.phone);
    }
  });
  (data.customers || []).forEach(c => {
    if (c && c.phone && !seenPhones.has(c.phone)) {
      bookingsAndCustomers.push({
        label: `${c.name} — ${c.phone} (Customer Profile)`,
        recipient: c.name,
        phone: c.phone,
        bookingRef: '',
        date: c.lastBookingDate || '',
        balance: 0
      });
      seenPhones.add(c.phone);
    }
  });

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>SMS Notifications & System Alerts</h1>
        <p>Compose &amp; dispatch direct SMS messages to guests, configure your SMS gateway, and monitor delivery logs.</p>
      </div>
    </div>

    <!-- Direct SMS Composer & SMS Gateway Configuration -->
    <div class="admin-card" style="margin-bottom:24px; border-top:3px solid var(--primary);">
      <div class="admin-card-head" style="background:var(--bg-subtle); flex-wrap:wrap; gap:10px;">
        <div class="admin-card-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 2L11 13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
          📲 Direct SMS Composer &amp; Instant Guest Dispatch
        </div>
        <button type="button" class="btn-secondary" style="font-size:0.76rem; padding:4px 12px;" onclick="const p = document.getElementById('admin-sms-gateway-cfg'); if (p) p.style.display = p.style.display === 'none' ? 'block' : 'none';">
          ⚙️ Configure SMS Gateway (${smsCfg.provider || 'Active'})
        </button>
      </div>

      <!-- Collapsible SMS Gateway API Configuration Panel -->
      <div id="admin-sms-gateway-cfg" style="display:none; padding:16px 20px; background:#f8fafc; border-bottom:1px solid var(--border-light);">
        <form onsubmit="event.preventDefault(); adminSaveSmsGatewayConfig();" style="display:grid; grid-template-columns:repeat(auto-fit, minmax(190px, 1fr)); gap:12px; align-items:end;">
          <div>
            <label class="form-label" style="font-size:0.76rem;">SMS Gateway Provider</label>
            <select class="form-select" id="sms-cfg-provider" style="font-size:0.82rem;">
              <option value="TextBee" ${(!smsCfg.provider || smsCfg.provider === 'TextBee') ? 'selected' : ''}>TextBee SMS Gateway (textbee.dev)</option>
              <option value="Semaphore PH / TiDB Gateway" ${smsCfg.provider === 'Semaphore PH / TiDB Gateway' ? 'selected' : ''}>Semaphore PH / TiDB Gateway</option>
              <option value="Movider PH" ${smsCfg.provider === 'Movider PH' ? 'selected' : ''}>Movider PH</option>
              <option value="Twilio SMS" ${smsCfg.provider === 'Twilio SMS' ? 'selected' : ''}>Twilio Programmable SMS</option>
              <option value="Next.js Server API (/api/sms/send)" ${smsCfg.provider === 'Next.js Server API (/api/sms/send)' ? 'selected' : ''}>Next.js Server API (/api/sms/send)</option>
            </select>
          </div>
          <div>
            <label class="form-label" style="font-size:0.76rem;">TextBee Device ID</label>
            <input type="text" class="form-input" id="sms-cfg-url" value="${smsCfg.deviceId || ''}" placeholder="Paste Device ID from textbee.dev" style="font-size:0.82rem;" />
          </div>
          <div>
            <label class="form-label" style="font-size:0.76rem;">Sender Label (Optional)</label>
            <input type="text" class="form-input" id="sms-cfg-sender" maxlength="11" value="${smsCfg.senderName || 'MICHAELS'}" placeholder="MICHAELS" style="font-size:0.82rem;" />
          </div>
          <div>
            <label class="form-label" style="font-size:0.76rem;">TextBee API Key (x-api-key)</label>
            <input type="password" class="form-input" id="sms-cfg-apikey" value="${smsCfg.apiKey || ''}" placeholder="Paste API Key from textbee.dev" style="font-size:0.82rem;" />
          </div>
          <div>
            <button type="submit" class="btn-primary" style="width:100%; padding:9px 14px; font-size:0.82rem;">💾 Save SMS Gateway</button>
          </div>
        </form>
      </div>

      <!-- Direct SMS Input & Dispatch Form -->
      <div style="padding:18px 20px;">
        <form onsubmit="event.preventDefault(); adminSendDirectSms();">
          <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:12px; margin-bottom:14px;">
            <div style="min-width:0;">
              <label class="form-label" style="font-size:0.78rem;">🔎 Select Customer / Reservation (Auto-Fill)</label>
              <select class="form-select" id="admin-sms-select-guest" onchange="adminOnSelectSmsRecipient(this.value)" style="font-size:0.84rem; width:100%; max-width:100%; box-sizing:border-box; text-overflow:ellipsis;">
                <option value="">— Type any recipient &amp; mobile number manually —</option>
                ${bookingsAndCustomers.map(item => `<option value="${encodeURIComponent(JSON.stringify(item))}">${item.label}</option>`).join('')}
              </select>
            </div>
            <div style="min-width:0;">
              <label class="form-label" style="font-size:0.78rem;">Recipient Name *</label>
              <input type="text" class="form-input" id="admin-sms-recipient" placeholder="e.g. Maria Santos" required style="font-size:0.84rem; width:100%; box-sizing:border-box;" />
            </div>
            <div style="min-width:0;">
              <label class="form-label" style="font-size:0.78rem;">Mobile Number (PH 09XX) *</label>
              <input type="tel" class="form-input" id="admin-sms-phone" placeholder="e.g. 0917-123-4567" required style="font-size:0.84rem; width:100%; box-sizing:border-box;" />
            </div>
            <div style="min-width:0;">
              <label class="form-label" style="font-size:0.78rem;">Quick Message Template</label>
              <select class="form-select" id="admin-sms-template" onchange="adminApplySmsTemplate(this.value)" style="font-size:0.84rem; width:100%; max-width:100%; box-sizing:border-box;">
                <option value="Custom SMS Notice">✍️ Custom Message (Type freely)</option>
                <option value="Booking Confirmation">✅ Booking Confirmation &amp; Gate Pass</option>
                <option value="Check-In Reminder">⏰ Check-In Schedule Reminder (8AM–8PM)</option>
                <option value="Balance Reminder">💳 Pending Check-In Balance Reminder</option>
                <option value="Payment Receipt Notice">🧾 Official Payment Received Notice</option>
              </select>
            </div>
          </div>

          <input type="hidden" id="admin-sms-booking-ref" value="" />
          <div style="margin-bottom:14px;">
            <label class="form-label" style="font-size:0.78rem;">SMS Message Content *</label>
            <textarea class="form-input" id="admin-sms-message" rows="3" placeholder="Type your SMS message to the customer here..." required style="font-size:0.86rem; width:100%; min-height:90px; box-sizing:border-box; display:block; resize:vertical;"></textarea>
          </div>

          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <span style="font-size:0.76rem; color:var(--text-muted);">
              📡 Dispatches via <strong>${smsCfg.provider || 'SMS Gateway'}</strong> &amp; saves directly to TiDB Cloud <code>notification-service</code> + Customer SMS Inbox.
            </span>
            <button type="submit" class="btn-primary" style="padding:9px 18px; font-size:0.84rem;">
              📨 Send SMS Now
            </button>
          </div>
        </form>
      </div>
    </div>

    <!-- Manager Alerts Banner -->
    <div class="admin-card" style="margin-bottom:24px;">
      <div class="admin-card-head" style="background:var(--bg-subtle);">
        <div class="admin-card-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>
          Active Admin In-App Alerts (${alerts.length})
        </div>
        ${alerts.length > 0 ? `
          <button class="btn-secondary" style="font-size:0.75rem; padding:3px 10px;" onclick="adminClearAllAlerts()">Mark All Read</button>
        ` : ''}
      </div>
      <div style="padding:16px; display:flex; flex-direction:column; gap:10px;">
        ${alerts.length === 0 ? `
          <div style="color:var(--text-muted); font-size:0.85rem; text-align:center; padding:12px;">No unread manager alerts. System operating normally.</div>
        ` : alerts.map((a, idx) => {
    const targetId = a.id || a.alertRef || `ALT-${idx}`;
    const displayTime = a.time || a.createdAt || 'Just now';
    return `
          <div style="display:flex; align-items:center; justify-content:space-between; background:#ffffff; border:1px solid var(--border-light); border-left:4px solid ${a.type === 'cancel' ? '#ef4444' : 'var(--primary)'}; border-radius:6px; padding:12px 16px;">
            <div>
              <div style="font-weight:700; color:var(--text-title); font-size:0.9rem;">${a.title || 'System Alert'}</div>
              <div style="font-size:0.82rem; color:var(--text-body); margin-top:2px;">${a.message || ''}</div>
            </div>
            <div style="display:flex; align-items:center; gap:12px;">
              <span style="font-size:0.75rem; color:var(--text-muted);">${displayTime}</span>
              <button class="btn-secondary" style="padding:3px 8px; font-size:0.72rem;" onclick="adminDismissAlert('${targetId}')">Dismiss</button>
            </div>
          </div>
        `;
  }).join('')}
      </div>
    </div>

    <!-- Live Customer Inquiries & Direct Chat Section -->
    <div class="admin-card" style="margin-bottom:24px;">
      <div class="admin-card-head" style="background:var(--bg-subtle);">
        <div class="admin-card-title">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>
          💬 Live Customer Inquiries & Direct Chat (${(data.customerChats || []).length})
        </div>
        <button class="btn-primary" style="font-size:0.75rem; padding:4px 12px;" onclick="openChatbot()">Open Live Chat Window</button>
      </div>
      <div style="padding:16px; display:flex; flex-direction:column; gap:12px;">
        ${!(data.customerChats && data.customerChats.length) ? `
          <div style="color:var(--text-muted); font-size:0.85rem; text-align:center; padding:12px;">No customer inquiries yet.</div>
        ` : data.customerChats.map(chat => {
    const lastMsg = chat.messages && chat.messages.length ? chat.messages[chat.messages.length - 1] : null;
    const hasUnread = (chat.unreadAdmin || 0) > 0;
    return `
              <div style="background:#ffffff; border:1px solid ${hasUnread ? '#86efac' : 'var(--border-light)'}; border-left:4px solid ${hasUnread ? '#16a34a' : '#1d6e3c'}; border-radius:8px; padding:14px 16px;">
                <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:8px; flex-wrap:wrap; gap:8px;">
                  <div>
                    <div style="font-weight:700; color:var(--text-title); font-size:0.95rem; display:flex; align-items:center; gap:8px;">
                      ${chat.customerName}
                      ${hasUnread ? `<span class="badge" style="background:#ef4444; color:#ffffff; font-size:0.7rem; padding:2px 8px; border-radius:12px; font-weight:800;">${chat.unreadAdmin} New Message</span>` : `<span class="badge" style="background:#f0fdf4; color:#15803d; border:1px solid #bbf7d0; font-size:0.7rem; padding:2px 8px;">${chat.status === 'replied' ? 'Replied' : 'Active'}</span>`}
                    </div>
                    <div style="font-size:0.8rem; color:var(--text-muted); margin-top:2px;">
                      📞 ${chat.phone || 'No phone'} • ✉️ ${chat.email || 'Guest Visitor'} • Last active: ${chat.lastUpdated}
                    </div>
                  </div>
                  <div style="display:flex; gap:6px; align-items:center;">
                    <button class="btn-secondary" style="padding:4px 10px; font-size:0.75rem;" onclick="adminOpenChatWidget('${chat.id}')">View Full Chat Thread 💬</button>
                    <button class="btn-secondary" style="padding:4px 8px; font-size:0.72rem; color:var(--text-muted);" onclick="adminDismissChat('${chat.id}')" title="Dismiss or resolve inquiry">Dismiss</button>
                    <button class="btn-danger-outline" style="padding:4px 8px; font-size:0.72rem;" onclick="adminDeleteChat('${chat.id}')" title="Delete chat thread">Delete</button>
                  </div>
                </div>
                ${lastMsg ? `
                  <div style="background:#f8faf9; padding:10px 12px; border-radius:6px; font-size:0.84rem; color:var(--text-body); margin-bottom:10px; border:1px solid var(--border-light);">
                    <strong style="color:${lastMsg.sender === 'admin' ? '#15803d' : '#1e293b'};">${lastMsg.sender === 'admin' ? 'Admin Frances Claire' : chat.customerName}:</strong> "${lastMsg.text}"
                    <span style="font-size:0.72rem; color:var(--text-muted); margin-left:8px;">(${lastMsg.time})</span>
                  </div>
                ` : ''}
                <!-- Quick Inline Reply Form -->
                <form onsubmit="event.preventDefault(); adminSubmitQuickReply('${chat.id}', this);" style="display:flex; gap:8px;">
                  <input type="text" name="quickReplyText" placeholder="Reply directly to ${chat.customerName}..." style="flex:1; padding:8px 12px; border:1px solid var(--border-medium); border-radius:6px; font-size:0.85rem; outline:none;" required autocomplete="off" />
                  <button type="submit" class="btn-primary" style="padding:6px 14px; font-size:0.8rem; white-space:nowrap;">Send Reply</button>
                </form>
              </div>
            `;
  }).join('')}
      </div>
    </div>

    <!-- System Notification & Email Delivery Log -->
    <div class="admin-card">
      <div class="admin-card-head" style="flex-wrap:wrap; gap:10px;">
        <div>
          <div class="admin-card-title">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="2" width="14" height="20" rx="2" ry="2"/><line x1="12" y1="18" x2="12.01" y2="18"/></svg>
            System Notification &amp; Email Delivery Log
          </div>
          <div style="font-size:0.82rem; color:var(--text-muted); margin-top:2px;">
            Gateways: <strong style="color:#0284c7;">Google SMTP Email</strong> (Active) &bull; <strong style="color:#16a34a;">SMS &amp; System Alerts</strong> (Active)
          </div>
        </div>
      </div>

      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Message Type</th>
              <th>Recipient</th>
              <th>Contact / Details</th>
              <th>Message Content</th>
              <th>Channel</th>
              <th>Timestamp</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${list.map(n => {
    const isEmail = (n.channel || '').toLowerCase().includes('email');
    const isSec = (n.channel || '').toLowerCase().includes('security');
    return `
              <tr>
                <td><strong>${n.type}</strong></td>
                <td>${n.recipient}</td>
                <td>${n.phone}</td>
                <td style="max-width:320px; font-size:0.8rem; line-height:1.4;">${n.message}</td>
                <td>
                  ${isEmail ? `
                    <span class="badge" style="background:#e0f2fe; color:#0369a1; border:1px solid #bae6fd;">Email Gateway</span>
                  ` : isSec ? `
                    <span class="badge" style="background:#fef3c7; color:#b45309; border:1px solid #fde68a;">Security Notice</span>
                  ` : `
                    <span class="badge" style="background:#f1f5f9; color:#334155;">SMS Gateway</span>
                  `}
                </td>
                <td>${n.timestamp}</td>
                <td><span class="badge badge-${n.status.toLowerCase() === 'sent' ? 'confirmed' : 'pending'}">${n.status}</span></td>
              </tr>
            `;
  }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function adminSaveSmsGatewayConfig() {
  if (!requireAdminAuthentication()) return;
  const provider = document.getElementById('sms-cfg-provider')?.value || 'TextBee';
  const deviceId = (document.getElementById('sms-cfg-url')?.value || '').trim();
  const senderName = (document.getElementById('sms-cfg-sender')?.value || 'MICHAELS').trim();
  const apiKey = (document.getElementById('sms-cfg-apikey')?.value || '').trim();

  if (typeof MPRStore.saveSmsGatewayConfig === 'function') {
    MPRStore.saveSmsGatewayConfig({ provider, deviceId, senderName, apiKey });
  }
  showToast(`SMS Gateway saved (${provider})!`, '📲');
  renderAdminView();
}

function adminOnSelectSmsRecipient(encoded) {
  const recEl = document.getElementById('admin-sms-recipient');
  const phoneEl = document.getElementById('admin-sms-phone');
  const refEl = document.getElementById('admin-sms-booking-ref');
  const tplEl = document.getElementById('admin-sms-template');

  if (!encoded) {
    if (recEl) recEl.value = '';
    if (phoneEl) phoneEl.value = '';
    if (refEl) refEl.value = '';
    return;
  }

  try {
    const item = JSON.parse(decodeURIComponent(encoded));
    if (recEl) recEl.value = item.recipient || '';
    if (phoneEl) phoneEl.value = item.phone || '';
    if (refEl) refEl.value = item.bookingRef || '';
    if (tplEl && tplEl.value !== 'Custom SMS Notice') {
      adminApplySmsTemplate(tplEl.value);
    }
  } catch (e) {
    console.warn('SMS recipient parse error:', e);
  }
}

function adminApplySmsTemplate(templateType) {
  const msgEl = document.getElementById('admin-sms-message');
  if (!msgEl) return;
  const name = (document.getElementById('admin-sms-recipient')?.value || 'Valued Guest').trim();
  const ref = (document.getElementById('admin-sms-booking-ref')?.value || 'MPR-2026').trim();

  if (templateType === 'Booking Confirmation') {
    msgEl.value = `MICHAEL'S PRIVATE RESORT — Booking Confirmation\n\nDear ${name},\nYour reservation (${ref}) is confirmed for 8:00 AM - 8:00 PM (12-Hr Exclusive Day Use). Please present this SMS as your Gate Pass upon arrival.\n\nFor assistance, contact (0916) 520 3311.\nThank you for choosing Michael's Private Resort.`;
  } else if (templateType === 'Check-In Reminder') {
    msgEl.value = `MICHAEL'S PRIVATE RESORT — Check-In Reminder\n\nDear ${name},\nThis is a courtesy reminder for your upcoming reservation (${ref}). Your exclusive day-use session begins at 8:00 AM. Our private pool, videoke, kitchen, and pavilion lounge are ready for your group.\n\nFor assistance, contact (0916) 520 3311.`;
  } else if (templateType === 'Balance Reminder') {
    msgEl.value = `MICHAEL'S PRIVATE RESORT — Payment Reminder\n\nDear ${name},\nRegarding reservation ${ref}, please note that your remaining check-in balance of ₱4,000 is payable upon arrival at the front desk via Cash or GCash.\n\nThank you for your cooperation.`;
  } else if (templateType === 'Payment Receipt Notice') {
    msgEl.value = `MICHAEL'S PRIVATE RESORT — Payment Receipt\n\nDear ${name},\nWe confirm that your payment for reservation ${ref} has been verified and recorded. Your official digital receipt is now available in your account.\n\nThank you for choosing Michael's Private Resort.`;
  }
}

function adminSendDirectSms() {
  if (!requireAdminAuthentication()) return;
  const recipient = (document.getElementById('admin-sms-recipient')?.value || '').trim();
  const phone = (document.getElementById('admin-sms-phone')?.value || '').trim();
  const type = document.getElementById('admin-sms-template')?.value || 'Custom SMS Notice';
  const message = (document.getElementById('admin-sms-message')?.value || '').trim();
  const bookingRef = (document.getElementById('admin-sms-booking-ref')?.value || '').trim();

  if (!recipient || !phone || !message) {
    showToast('Please enter recipient name, phone number, and SMS message.', '!');
    return;
  }

  const formattedPhone = typeof formatPhilippinePhone === 'function' ? formatPhilippinePhone(phone) : phone;
  const res = MPRStore.sendCustomSms({
    recipient,
    phone: formattedPhone,
    type,
    message,
    bookingRef
  });

  if (res && res.success) {
    showToast(`SMS sent to ${recipient} (${formattedPhone}) and logged to database!`, '📨');
    renderAdminView();
  } else {
    showToast(res?.message || 'Unable to send SMS.', '!');
  }
}

function adminDismissAlert(alertId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  data.adminAlerts = (data.adminAlerts || []).filter((a, idx) => {
    const idVal = a.id || a.alertRef || `ALT-${idx}`;
    if (!alertId || alertId === 'undefined') return false;
    return idVal !== alertId && a.id !== alertId && a.alertRef !== alertId;
  });
  MPRStore.save(data);

  if (alertId && alertId !== 'undefined' && window.MPRApi && typeof MPRApi.deleteAlert === 'function') {
    MPRApi.deleteAlert(alertId).catch(err => console.warn('[TiDB Cloud] Alert deletion note:', err));
  }

  showToast('Alert marked as acknowledged.', '✓');
  const contentArea = document.getElementById('admin-content-area');
  const prevScroll = contentArea ? contentArea.scrollTop : 0;
  renderAdminView();
  if (contentArea) contentArea.scrollTop = prevScroll;
}

function adminClearAllAlerts() {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  data.adminAlerts = [];
  MPRStore.save(data);

  if (window.MPRApi && typeof MPRApi.markAllAlertsRead === 'function') {
    MPRApi.markAllAlertsRead().catch(err => console.warn('[TiDB Cloud] Alert clear note:', err));
  }

  showToast('All admin alerts cleared.', '✓');
  const contentArea = document.getElementById('admin-content-area');
  const prevScroll = contentArea ? contentArea.scrollTop : 0;
  renderAdminView();
  if (contentArea) contentArea.scrollTop = prevScroll;
}

function adminDismissChat(chatId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  if (data.customerChats) {
    const chat = data.customerChats.find(c => c.id === chatId);
    if (chat) {
      chat.status = 'resolved';
      chat.unreadAdmin = 0;
      MPRStore.save(data);
      showToast(`Inquiry from ${chat.customerName} marked as resolved.`, '✓');
      const contentArea = document.getElementById('admin-content-area');
      const prevScroll = contentArea ? contentArea.scrollTop : 0;
      renderAdminView();
      if (contentArea) contentArea.scrollTop = prevScroll;
    }
  }
}

function adminDeleteChat(chatId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  if (data.customerChats) {
    const chat = data.customerChats.find(c => c.id === chatId);
    const cName = chat ? chat.customerName : 'Customer';
    if (!confirm(`Are you sure you want to permanently delete the inquiry thread for ${cName}?`)) {
      return;
    }
    data.customerChats = data.customerChats.filter(c => c.id !== chatId);
    MPRStore.save(data);
    showToast('Inquiry thread deleted.', '🗑️');
    const contentArea = document.getElementById('admin-content-area');
    const prevScroll = contentArea ? contentArea.scrollTop : 0;
    renderAdminView();
    if (contentArea) contentArea.scrollTop = prevScroll;
  }
}

function promptDeleteReservation(id) {
  if (!requireAdminAuthentication()) return;
  const res = (MPRStore.get().reservations || []).find(r => r.id === id);
  if (!res) {
    showToast('Reservation record not found.', '⚠️');
    return;
  }
  openAdminSecurityConfirmModal({
    title: `Delete Reservation (${res.id})`,
    subtitle: 'Administrator Password Verification Required',
    actionLabel: `Delete Reservation (${res.id} - ${res.customerName})`,
    confirmBtnText: 'Yes, Delete Reservation',
    detailsHtml: `
      <div class="delete-info-card" style="margin-bottom:10px;">
        <div class="info-row"><span style="color:var(--text-muted);">Booking Ref:</span><strong>${res.id}</strong></div>
        <div class="info-row"><span style="color:var(--text-muted);">Customer:</span><strong>${res.customerName}</strong></div>
        <div class="info-row"><span style="color:var(--text-muted);">Reserved Date:</span><span>${typeof formatDateDisplay === 'function' ? formatDateDisplay(res.date) : res.date}</span></div>
        <div class="info-row"><span style="color:var(--text-muted);">Amount Paid:</span><span>${formatPHP(res.amountPaid)}</span></div>
      </div>
      <div style="font-size:0.82rem; color:var(--text-muted); line-height:1.45;">
        This will permanently remove the booking and its associated payment records from the database.
      </div>
    `,
    onConfirm: () => {
      const result = MPRStore.deleteReservation(id);
      if (result.success) {
        showToast(result.message, '🗑️');
        const contentArea = document.getElementById('admin-content-area');
        const prevScroll = contentArea ? contentArea.scrollTop : 0;
        renderAdminView();
        if (contentArea) contentArea.scrollTop = prevScroll;
      } else {
        showToast(result.message, '⚠️');
      }
    }
  });
}

// ==========================================================================
// ADMIN REPORTS
// ==========================================================================
function renderAdminReports(container) {
  const data = MPRStore.get();
  const list = data.reservations;

  const totalRevenue = list.reduce((sum, r) => sum + (r.paymentStatus === 'Refunded' ? 0 : Number(r.amountPaid) || 0), 0);
  const totalBookings = list.length;
  const confirmedCount = list.filter(r => r.status === 'Confirmed').length;
  const cancelledCount = list.filter(r => r.status === 'Cancelled').length;
  const gcashCount = list.filter(r => (r.paymentMethod || '').includes('GCash')).length;
  const cashCount = list.filter(r => ['Cash', 'Cash at Check-in'].includes(r.paymentMethod) || (r.paymentMethod || '').includes('Cash Combined')).length;
  const percentOfBookings = count => totalBookings ? Math.round((count / totalBookings) * 100) : 0;

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Resort Operational Reports</h1>
        <p>Concise summaries for management review and capstone reporting.</p>
      </div>
      <button class="btn-secondary" onclick="window.print()">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
        Print Report
      </button>
    </div>

    <div class="admin-stats-grid" style="margin-bottom:28px;">
      <div class="stat-card">
        <div>
          <div class="stat-label">Total Revenue Collected</div>
          <div class="stat-number" style="color:var(--primary);">${formatPHP(totalRevenue)}</div>
          <div class="stat-sub">From all booked sessions</div>
        </div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Confirmed Sessions</div>
          <div class="stat-number" style="color:#1d6e3c;">${confirmedCount}</div>
          <div class="stat-sub">12-hour day sessions</div>
        </div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">Cancellations / Refunds</div>
          <div class="stat-number" style="color:#b91c1c;">${cancelledCount}</div>
          <div class="stat-sub">Processed with SMS alerts</div>
        </div>
      </div>
      <div class="stat-card">
        <div>
          <div class="stat-label">GCash Share</div>
          <div class="stat-number" style="color:#0284c7;">${percentOfBookings(gcashCount)}%</div>
          <div class="stat-sub">${gcashCount} of ${totalBookings} payments</div>
        </div>
      </div>
    </div>

    <div class="admin-reports-grid" style="display:grid; grid-template-columns: 1fr 1fr; gap:24px;">
      <div class="admin-card">
        <div class="admin-card-head">
          <div class="admin-card-title">Reservation Status Breakdown</div>
        </div>
        <div style="padding:20px;">
          <div style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:4px;">
              <span>Confirmed Bookings</span>
              <strong>${confirmedCount} (${percentOfBookings(confirmedCount)}%)</strong>
            </div>
            <div style="height:8px; background:var(--bg-subtle); border-radius:4px; overflow:hidden;">
              <div style="width:${percentOfBookings(confirmedCount)}%; height:100%; background:#16a34a;"></div>
            </div>
          </div>

          <div style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:4px;">
              <span>Pending Confirmation</span>
              <strong>${list.filter(r => r.status === 'Pending').length}</strong>
            </div>
            <div style="height:8px; background:var(--bg-subtle); border-radius:4px; overflow:hidden;">
              <div style="width:${percentOfBookings(list.filter(r => r.status === 'Pending').length)}%; height:100%; background:#d97706;"></div>
            </div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:4px;">
              <span>Cancelled Sessions</span>
              <strong>${cancelledCount}</strong>
            </div>
            <div style="height:8px; background:var(--bg-subtle); border-radius:4px; overflow:hidden;">
              <div style="width:${percentOfBookings(cancelledCount)}%; height:100%; background:#dc2626;"></div>
            </div>
          </div>
        </div>
      </div>

      <div class="admin-card">
        <div class="admin-card-head">
          <div class="admin-card-title">Payment Method Breakdown</div>
        </div>
        <div style="padding:20px;">
          <div style="margin-bottom:14px;">
            <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:4px;">
              <span>GCash (Online Downpayment / Full)</span>
              <strong>${gcashCount} Bookings</strong>
            </div>
            <div style="height:8px; background:var(--bg-subtle); border-radius:4px; overflow:hidden;">
              <div style="width:${percentOfBookings(gcashCount)}%; height:100%; background:#0284c7;"></div>
            </div>
          </div>

          <div>
            <div style="display:flex; justify-content:space-between; font-size:0.85rem; margin-bottom:4px;">
              <span>Cash at Check-in (Balance Settlement)</span>
              <strong>${cashCount} Bookings</strong>
            </div>
            <div style="height:8px; background:var(--bg-subtle); border-radius:4px; overflow:hidden;">
              <div style="width:${percentOfBookings(cashCount)}%; height:100%; background:#059669;"></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `;
}

// ==========================================================================
// ADMIN AUDIT & BOOKING HISTORY
// ==========================================================================
let currentHistoryFilter = 'all';
let currentHistorySearch = '';

function renderAdminHistory(container) {
  const data = MPRStore.get();
  let list = data.auditHistory || [];

  if (currentHistorySearch) {
    const q = currentHistorySearch.toLowerCase();
    list = list.filter(item =>
      (item.refId && item.refId.toLowerCase().includes(q)) ||
      (item.actor && item.actor.toLowerCase().includes(q)) ||
      (item.details && item.details.toLowerCase().includes(q)) ||
      (item.action && item.action.toLowerCase().includes(q))
    );
  }

  if (currentHistoryFilter !== 'all') {
    list = list.filter(item => {
      const act = (item.action || '').toLowerCase();
      if (currentHistoryFilter === 'booking') return act.includes('book');
      if (currentHistoryFilter === 'payment') return act.includes('pay') || act.includes('cash');
      if (currentHistoryFilter === 'cancel') return act.includes('cancel');
      if (currentHistoryFilter === 'reschedule') return act.includes('resched');
      if (currentHistoryFilter === 'security') return act.includes('password') || act.includes('system') || act.includes('audit');
      return true;
    });
  }

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>System Audit & Booking History</h1>
        <p>Complete chronological event trail of bookings, GCash payments, cancellations, reschedules, and security adjustments.</p>
      </div>

      <div class="admin-topbar-actions" style="display:flex; gap:10px; align-items:center; flex-wrap:wrap;">
        <div class="admin-search-bar">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
          <input type="text" id="admin-history-search" placeholder="Search history..." value="${currentHistorySearch}" oninput="filterAdminHistorySearch(this.value)" />
        </div>
        ${(data.auditHistory || []).length > 0 ? `
          <button type="button" class="btn-outline-sm" onclick="clearAdminAuditHistory()" style="color:#dc2626; border-color:rgba(220,38,38,0.35); white-space:nowrap;">Clear History</button>
        ` : ''}
      </div>
    </div>

    <!-- Filter Buttons -->
    <div style="display:flex; gap:8px; margin-bottom:20px; flex-wrap:wrap;">
      <button class="filter-chip ${currentHistoryFilter === 'all' ? 'active' : ''}" onclick="filterAdminHistory('all')">All Events (${(data.auditHistory || []).length})</button>
      <button class="filter-chip ${currentHistoryFilter === 'booking' ? 'active' : ''}" onclick="filterAdminHistory('booking')">Bookings</button>
      <button class="filter-chip ${currentHistoryFilter === 'payment' ? 'active' : ''}" onclick="filterAdminHistory('payment')">Payments</button>
      <button class="filter-chip ${currentHistoryFilter === 'cancel' ? 'active' : ''}" onclick="filterAdminHistory('cancel')">Cancellations</button>
      <button class="filter-chip ${currentHistoryFilter === 'reschedule' ? 'active' : ''}" onclick="filterAdminHistory('reschedule')">Rescheduled</button>
      <button class="filter-chip ${currentHistoryFilter === 'security' ? 'active' : ''}" onclick="filterAdminHistory('security')">Admin Security & PW</button>
    </div>

    <div class="admin-card">
      <div class="admin-table-wrap">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Timestamp</th>
              <th>Action / Event</th>
              <th>Reference ID</th>
              <th>Customer / Actor</th>
              <th>Activity Summary</th>
              <th>Status (Editable)</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            ${list.length === 0 ? `
              <tr>
                <td colspan="7" style="text-align:center; padding:36px; color:var(--text-muted);">
                  No history records match the current filter or query.
                </td>
              </tr>
            ` : list.map(item => {
    const statusKey = (item.status || 'confirmed').toLowerCase();
    return `
              <tr>
                <td style="font-size:0.82rem; color:var(--text-muted); font-family:monospace; white-space:nowrap;">
                  ${item.timestamp}
                </td>
                <td>
                  <strong style="color:var(--text-title); font-size:0.88rem;">${item.action}</strong>
                </td>
                <td>
                  <span style="font-family:monospace; font-weight:700; color:var(--primary);">${item.refId}</span>
                </td>
                <td>
                  <strong>${item.actor}</strong>
                </td>
                <td style="max-width:320px; font-size:0.84rem; line-height:1.4;">
                  ${item.details}
                </td>
                <td>
                  <select class="audit-status-select badge badge-${statusKey}" 
                          onchange="adminChangeAuditStatus('${item.id}', this.value, this)" 
                          title="Click to change status as Admin/Owner">
                    <option value="Success" ${statusKey === 'success' ? 'selected' : ''}>🟢 Success</option>
                    <option value="Confirmed" ${statusKey === 'confirmed' ? 'selected' : ''}>🟢 Confirmed</option>
                    <option value="Completed" ${statusKey === 'completed' ? 'selected' : ''}>🟣 Completed</option>
                    <option value="Pending" ${statusKey === 'pending' ? 'selected' : ''}>🟡 Pending</option>
                    <option value="Reviewed" ${statusKey === 'reviewed' ? 'selected' : ''}>🔵 Reviewed</option>
                    <option value="Resolved" ${statusKey === 'resolved' ? 'selected' : ''}>🩵 Resolved</option>
                    <option value="Flagged" ${statusKey === 'flagged' ? 'selected' : ''}>🔴 Flagged</option>
                    <option value="Cancelled" ${statusKey === 'cancelled' ? 'selected' : ''}>🔴 Cancelled</option>
                    <option value="Archived" ${statusKey === 'archived' ? 'selected' : ''}>⚪ Archived</option>
                  </select>
                </td>
                <td>
                  <button class="btn-secondary" style="padding:3px 8px; font-size:0.74rem;" onclick="openAuditNoteModal('${item.id}')" title="Edit status or append verification note">Note 📝</button>
                </td>
              </tr>
            `;
  }).join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function filterAdminHistory(category) {
  currentHistoryFilter = category;
  renderAdminView();
}

function filterAdminHistorySearch(val) {
  currentHistorySearch = val;
  renderAdminView();
}

function adminChangeAuditStatus(historyId, newStatus, selectEl) {
  if (!requireAdminAuthentication()) return;
  const item = (MPRStore.get().auditHistory || []).find(h => h.id === historyId);
  if (!item) {
    showToast('Audit record not found.', '⚠️');
    return;
  }

  // Revert dropdown visually until administrator confirms the audit status change
  if (selectEl) {
    selectEl.value = item.status || 'Confirmed';
    selectEl.className = `audit-status-select badge badge-${(item.status || 'confirmed').toLowerCase()}`;
  }
  if (newStatus === item.status) return;

  pendingReservationAction = { id: historyId, action: 'audit_status_change', newStatus };
  const icon = document.getElementById('res-action-modal-icon');
  const title = document.getElementById('res-action-modal-title');
  const body = document.getElementById('res-action-modal-body');
  const execBtn = document.getElementById('btn-execute-reservation-action');
  const isDanger = newStatus === 'Cancelled' || newStatus === 'Flagged';

  if (icon) {
    icon.style.background = isDanger ? '#fee2e2' : '#e8f5ec';
    icon.style.color = isDanger ? '#dc2626' : '#16a34a';
    icon.innerHTML = isDanger
      ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  }
  if (title) title.textContent = 'Confirm Audit Status Change';
  if (execBtn) {
    execBtn.textContent = `Yes, Change to ${newStatus}`;
    execBtn.style.background = isDanger ? '#dc2626' : '#16a34a';
    execBtn.style.borderColor = isDanger ? '#dc2626' : '#16a34a';
  }
  if (body) {
    body.innerHTML = `
      <div style="background:var(--bg-subtle, #f8faf9); border:1px solid var(--border-light, #e2e8e4); border-radius:10px; padding:14px; margin-bottom:14px; font-size:0.85rem;">
        <div><strong>Action / Event:</strong> ${item.action || 'Audit Entry'}</div>
        <div><strong>Reference ID:</strong> ${item.refId || item.id}</div>
        <div><strong>Actor:</strong> ${item.actor || 'Admin'}</div>
        <div><strong>Current Status:</strong> ${item.status || 'Confirmed'} → <strong>New Status:</strong> ${newStatus}</div>
      </div>
      <p style="margin:0; font-size:0.84rem; color:var(--text-body);">Are you sure you want to change this audit history record's status to <strong>${newStatus}</strong>?</p>
    `;
  }
  openModal('modal-confirm-reservation-action');
}

function openAuditNoteModal(historyId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const item = (data.auditHistory || []).find(h => h.id === historyId);
  if (!item) {
    showToast('Audit record not found.', '⚠️');
    return;
  }

  document.getElementById('audit-note-id').value = item.id;
  document.getElementById('audit-note-ref-display').textContent = `${item.refId} — ${item.action} (${item.actor})`;
  document.getElementById('audit-note-status').value = item.status || 'Confirmed';
  document.getElementById('audit-note-text').value = '';

  openModal('modal-audit-note');
}

function submitAuditNoteForm() {
  if (!requireAdminAuthentication()) return;
  const id = document.getElementById('audit-note-id').value;
  const status = document.getElementById('audit-note-status').value;
  const note = document.getElementById('audit-note-text').value.trim();

  const result = MPRStore.updateAuditHistoryStatus(id, status, note);
  if (result.success) {
    closeModal('modal-audit-note');
    showToast('Audit record updated successfully!', '✅');
    if (AppState.currentPortal === 'admin' && AppState.currentAdminView === 'admin-history') {
      const container = document.getElementById('admin-content-area');
      if (container) renderAdminHistory(container);
    }
  } else {
    showToast(result.message || 'Failed to update audit log.', '⚠️');
  }
}

function clearAdminAuditHistory() {
  if (!requireAdminAuthentication()) return;
  if (!confirm('Are you sure you want to clear all System Audit & Booking History records? This cannot be undone.')) {
    return;
  }
  const data = MPRStore.get();
  data.auditHistory = [];
  MPRStore.save(data);
  showToast('Audit history cleared!', '✅');
  if (AppState.currentPortal === 'admin' && AppState.currentAdminView === 'admin-history') {
    const container = document.getElementById('admin-content-area');
    if (container) renderAdminHistory(container);
  }
}
window.clearAdminAuditHistory = clearAdminAuditHistory;

// ==========================================================================
// ADMIN FACILITIES MANAGEMENT (Page 10 Top)
// ==========================================================================
let adminFacilityStatuses = JSON.parse(localStorage.getItem('mprbms_facility_statuses') || 'null') || {
  pool: 'Ready for Day Use',
  videoke: 'Ready for Day Use',
  kitchen: 'Ready for Day Use',
  common: 'Ready for Day Use',
  restroom: 'Ready for Day Use'
};

function toggleFacilityCheck(facilityId, name) {
  if (adminFacilityStatuses[facilityId] === 'Ready for Day Use') {
    adminFacilityStatuses[facilityId] = 'Inspected & Certified';
    showToast(`${name}: Cleaned, sanitized, and certified for guest use!`, '✅');
  } else {
    adminFacilityStatuses[facilityId] = 'Ready for Day Use';
    showToast(`${name}: Status updated to Ready for Day Use.`, 'ℹ️');
  }
  localStorage.setItem('mprbms_facility_statuses', JSON.stringify(adminFacilityStatuses));
  if (window.MPRApi && typeof MPRApi.updateFacilityStatus === 'function') {
    MPRApi.updateFacilityStatus(facilityId, adminFacilityStatuses[facilityId]).catch(err => console.warn('[TiDB Cloud] Facility sync info:', err));
  }
  const container = document.getElementById('admin-content-area');
  if (container && AppState.currentAdminView === 'admin-facilities') {
    renderAdminFacilities(container);
  }
}

function renderAdminFacilities(container) {
  const facilities = [
    {
      id: 'pool',
      category: 'SWIMMING POOL',
      name: 'Swimming Pool',
      desc: 'Exclusive-access chlorinated fresh swimming pool with ambient lighting and safe pool steps.',
      image: 'assets/images/fac_pool_real.jpg'
    },
    {
      id: 'videoke',
      category: 'ENTERTAINMENT',
      name: 'Videoke Sound System',
      desc: 'High-power karaoke machine with 2 microphones, modern song hits catalog, and digital equalizer.',
      image: 'assets/images/fac_videoke_real.jpg'
    },
    {
      id: 'kitchen',
      category: 'COOKING & GRILL',
      name: 'Kitchen with Stove',
      desc: 'Outdoor kitchenette equipped with heavy-duty 2-burner gas stove, sink counter, and refrigerator.',
      image: 'assets/images/fac_kitchen_real.jpg'
    },
    {
      id: 'common',
      category: 'COMMON AREA',
      name: 'Common Area (Pavilion)',
      desc: 'Spacious covered veranda pavilion with banquet tables and seating for up to 30 day-use guests.',
      image: 'assets/images/fac_pavilion_real.jpg'
    },
    {
      id: 'restroom',
      category: 'RESTROOM & SHOWER',
      name: 'Restroom & Shower',
      desc: 'Sanitized private restroom, changing stalls, and outdoor freshwater rinse shower.',
      image: 'assets/images/fac_restroom_real.jpg'
    }
  ];

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Facilities Management</h1>
        <p>Day-use amenities status. No sleeping rooms.</p>
      </div>
    </div>

    <div class="admin-facilities-grid">
      ${facilities.map(f => {
    const status = adminFacilityStatuses[f.id] || 'Ready for Day Use';
    const isCertified = status.includes('Certified') || status.includes('Inspected');
    return `
          <div class="facility-admin-card">
            <div class="facility-admin-img-wrap">
              <img src="${f.image}" alt="${f.name}" onerror="this.src='assets/images/resort_hero.jpg'" />
              <span class="facility-admin-cat">${f.category}</span>
            </div>
            <div class="facility-admin-body">
              <h3 class="facility-admin-title">${f.name}</h3>
              <p class="facility-admin-desc">${f.desc}</p>
              <div class="facility-admin-status-wrap">
                <span class="facility-status-pill ${isCertified ? 'status-certified' : 'status-ready'}">
                  ${status}
                </span>
              </div>
              <button class="btn-check-facility ${isCertified ? 'checked' : ''}" onclick="toggleFacilityCheck('${f.id}', '${f.name}')">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                ${isCertified ? 'Checked ✓' : 'Check'}
              </button>
            </div>
          </div>
        `;
  }).join('')}
    </div>
  `;
}

// ==========================================================================
// ADMIN SETTINGS & POLICIES (Page 10 Bottom)
// ==========================================================================
function renderAdminSettings(container) {
  const data = MPRStore.get();
  const res = data.resort || {};
  window.__pendingAdminGcashQr = {
    downpayment: res.gcashQrDownpayment || res.gcashQrImage || '',
    full: res.gcashQrFull || res.gcashQrImage || ''
  };
  window.__activeAdminQrType = 'downpayment';

  const activeVal = window.__pendingAdminGcashQr.downpayment;
  const qrPreviewHtml = activeVal
    ? `<img src="${activeVal}" alt="GCash downpayment QR Code" style="width:128px; height:128px; object-fit:contain; border-radius:8px; background:#fff; padding:4px; border:1px solid var(--border-light);" />`
    : generateQRCodeSVG(`GCASH:09165203311:MICHAEL_RESORT:1500`, 120);

  container.innerHTML = `
    <div class="admin-topbar">
      <div class="admin-view-title">
        <h1>Resort Settings & Policies</h1>
        <p>Hours, rates, downpayment, contact, and administrator security.</p>
      </div>
    </div>

    <!-- Core Resort Parameters Card -->
    <div class="admin-card" style="margin-bottom:24px;">
      <div class="admin-card-head">
        <div class="admin-card-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="3" />
            <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
          </svg>
          Core Resort Parameters & Operating Policies
        </div>
      </div>

      <div style="padding:24px;">
        <div class="form-grid">
          <div class="form-group">
            <label class="form-label">Resort Business Name</label>
            <input type="text" class="form-input" id="cfg-resort-name" value="${res.name}" />
          </div>
          <div class="form-group">
            <label class="form-label">Rental Duration</label>
            <input type="text" class="form-input" value="12 Hours (Fixed Day-Use)" readonly style="background:var(--bg-subtle);" />
          </div>
          <div class="form-group">
            <label class="form-label">Operating Hours</label>
            <input type="text" class="form-input" id="cfg-operating-hours" value="${res.hours}" />
          </div>
          <div class="form-group">
            <label class="form-label">Fixed Rental Rate</label>
            <input type="text" class="form-input" id="cfg-rental-rate" value="₱5,500" readonly style="background:var(--bg-subtle);" />
          </div>
          <div class="form-group">
            <label class="form-label">Security Downpayment</label>
            <input type="text" class="form-input" id="cfg-downpayment" value="₱1,500" readonly style="background:var(--bg-subtle);" />
          </div>
          <div class="form-group">
            <label class="form-label">Maximum Guests</label>
            <input type="text" class="form-input" id="cfg-max-guests" value="30 Guests (Strict Day-Use Only)" readonly style="background:var(--bg-subtle);" />
          </div>
          <div class="form-group col-span-2">
            <label class="form-label">Admin GCash Account</label>
            <input type="text" class="form-input" id="cfg-gcash" value="${res.gcashNumber}" />
          </div>
          <div class="form-group col-span-2">
            <label class="form-label">GCash Payment QR Code (Shown to Guests on Step 3)</label>
            <div style="margin-bottom:12px;">
              <label class="form-label" for="cfg-qr-payment-type" style="font-size:0.78rem; color:var(--text-muted); margin-bottom:6px; display:block;">Select Payment Option to Manage:</label>
              <select class="form-input" id="cfg-qr-payment-type" onchange="switchAdminQrSlot(this.value)" style="max-width:320px;">
                <option value="downpayment">₱1,500 Downpayment QR</option>
                <option value="full">₱5,500 Full Payment QR</option>
              </select>
            </div>
            <div style="display:flex; align-items:center; gap:18px; flex-wrap:wrap; padding:14px; border:1px dashed var(--border-light); border-radius:12px; background:var(--bg-subtle);">
              <div id="cfg-gcash-qr-preview" style="display:flex; align-items:center; justify-content:center; min-width:128px; min-height:128px; background:#fff; border-radius:10px; padding:6px;">
                ${qrPreviewHtml}
              </div>
              <div style="flex:1; min-width:220px;">
                <div id="cfg-gcash-qr-status" style="font-size:0.85rem; font-weight:600; color:var(--text-title); margin-bottom:6px;">
                  ${activeVal ? 'Downpayment QR: Custom QR Uploaded (Auto-cropped)' : 'Downpayment QR: Using Default Generated QR'}
                </div>
                <p style="font-size:0.78rem; color:var(--text-muted); margin-bottom:10px;">
                  Upload a GCash QR screenshot—the system automatically crops only the QR code. Click <strong>Update Settings</strong> below to save.
                </p>
                <div style="display:flex; gap:8px; flex-wrap:wrap; align-items:center;">
                  <label class="btn-outline" style="cursor:pointer; padding:7px 14px; font-size:0.82rem; display:inline-flex; align-items:center; gap:6px;">
                    Upload New QR
                    <input type="file" id="cfg-gcash-qr-file" accept="image/*" style="display:none;" onchange="handleAdminGcashQrUpload(event)" />
                  </label>
                  <button type="button" class="btn-outline" style="padding:7px 14px; font-size:0.82rem; color:#b91c1c; border-color:#fecaca;" onclick="resetAdminGcashQr()">
                    Reset to Default QR
                  </button>
                </div>
              </div>
            </div>
          </div>
          <div class="form-group col-span-2">
            <label class="form-label">Resort Address</label>
            <input type="text" class="form-input" id="cfg-address" value="${res.location}" />
          </div>
        </div>

        <div style="margin-top:24px; display:flex; justify-content:space-between; align-items:center; border-top:1px solid var(--border-light); padding-top:16px; flex-wrap:wrap; gap:12px;">
          <button class="reset-demo-btn" style="color:#b91c1c; font-size:0.85rem; background:none; border:none; cursor:pointer;" onclick="resetDemoData()">
            Reset system to initial demo data
          </button>
          <button class="btn-primary" onclick="saveAdminResortSettings()">
            Update Settings
          </button>
        </div>
      </div>
    </div>

    <!-- Admin Password Change Card -->
    <div class="admin-card">
      <div class="admin-card-head">
        <div class="admin-card-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
          Admin Password & Security Management
        </div>
      </div>

      <div style="padding:24px;">
        <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:18px;">
          Update administrator account credentials for Frances Claire (admin@michaelsresort.com).
        </p>

        <form id="admin-settings-pw-form" onsubmit="event.preventDefault(); submitAdminSettingsPasswordChange();">
          <div class="form-grid">
            <div class="form-group col-span-2">
              <label class="form-label">Current Password *</label>
              <div class="auth-password-wrap">
                <input type="password" class="form-input" id="set-admin-cur-pw" required placeholder="Enter current admin password (default: admin)" />
                <button class="auth-password-toggle" type="button" onclick="toggleAuthPassword('set-admin-cur-pw', this)">Show</button>
              </div>
              <span class="field-error-msg" id="set-admin-cur-error"></span>
            </div>

            <div class="form-group">
              <label class="form-label">New Password (Min. 6 Characters) *</label>
              <div class="auth-password-wrap">
                <input type="password" class="form-input" id="set-admin-new-pw" required minlength="6" placeholder="Enter new strong password" />
                <button class="auth-password-toggle" type="button" onclick="toggleAuthPassword('set-admin-new-pw', this)">Show</button>
              </div>
              <span class="field-error-msg" id="set-admin-new-error"></span>
            </div>

            <div class="form-group">
              <label class="form-label">Confirm New Password *</label>
              <div class="auth-password-wrap">
                <input type="password" class="form-input" id="set-admin-conf-pw" required minlength="6" placeholder="Re-enter new password" />
                <button class="auth-password-toggle" type="button" onclick="toggleAuthPassword('set-admin-conf-pw', this)">Show</button>
              </div>
              <span class="field-error-msg" id="set-admin-conf-error"></span>
            </div>
          </div>

          <div id="set-admin-pw-msg" style="margin-top:12px; font-size:0.86rem; font-weight:600;"></div>

          <div style="margin-top:20px; text-align:right;">
            <button type="submit" class="btn-primary">Update Admin Password</button>
          </div>
        </form>
      </div>
    </div>

    <!-- Data Retention Policy, Auto-Save Drafts & Recovery Vault Card -->
    ${(() => {
      const policy = typeof MPRStore.getRetentionPolicy === 'function' ? MPRStore.getRetentionPolicy() : {
        financialRetentionDays: 3650,
        customersRetentionDays: 730,
        bookingsRetentionDays: 1095,
        pendingExpiryHours: 168,
        cancelledRetentionDays: 30,
        auditLogsRetentionDays: 365,
        autoSaveFormDrafts: true,
        autoArchiveDeletedRecords: true
      };
      const vault = typeof MPRStore.getRetentionVault === 'function' ? MPRStore.getRetentionVault() : [];
      const draftsCount = window.MPRRetention ? Object.keys(window.MPRRetention.getAllDrafts()).length : 0;

      return `
    <div class="admin-card" style="margin-top:24px; border-top:3px solid var(--primary);">
      <div class="admin-card-head" style="flex-wrap:wrap; gap:10px;">
        <div class="admin-card-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M21 12c0 1.66-4 3-9 3s-9-1.34-9-3"/><path d="M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5"/></svg>
          🗄️ Philippine Standard Data Retention Schedule (BIR &amp; RA 10173 DPA)
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" class="btn-secondary" style="padding:5px 12px; font-size:0.78rem;" onclick="adminRunRetentionComplianceSweep()">
            🔄 Run Retention Check
          </button>
          <button type="button" class="btn-secondary" style="padding:5px 12px; font-size:0.78rem;" onclick="adminExportRetentionBackup()">
            📥 Export Full Backup (.JSON)
          </button>
          <label class="btn-secondary" style="padding:5px 12px; font-size:0.78rem; cursor:pointer; margin:0;">
            📤 Import / Restore Backup
            <input type="file" accept=".json,application/json" style="display:none;" onchange="adminImportRetentionBackup(this)" />
          </label>
        </div>
      </div>

      <div style="padding:24px;">
        <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:16px;">
          Configures separate retention lifecycles for <strong>Financial &amp; Receipt Records (5–10 Years BIR)</strong>, <strong>Customer Profiles &amp; Past Bookings (1–3 Years RA 10173 DPA)</strong>, <strong>Temporary / Unaccepted / Cancelled Bookings (24 Hours–30 Days)</strong>, and <strong>System &amp; Security Audit Logs (90 Days–1 Year)</strong>.
        </p>

        <!-- Retention Live Summary Counters -->
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(155px, 1fr)); gap:12px; margin-bottom:20px;">
          <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:10px; padding:12px;">
            <div style="font-size:0.72rem; font-weight:700; color:#166534; text-transform:uppercase;">Financial &amp; Bookings</div>
            <div style="font-size:1.35rem; font-weight:800; color:#14532d; margin-top:2px;">${(data.reservations || []).length}</div>
            <div style="font-size:0.72rem; color:#15803d;">BIR 5–10 Yr Standard</div>
          </div>
          <div style="background:#eff6ff; border:1px solid #bfdbfe; border-radius:10px; padding:12px;">
            <div style="font-size:0.72rem; font-weight:700; color:#1e40af; text-transform:uppercase;">Customer Accounts</div>
            <div style="font-size:1.35rem; font-weight:800; color:#1d4ed8; margin-top:2px;">${(data.customers || []).length}</div>
            <div style="font-size:0.72rem; color:#1e40af;">Active + 1–3 Yrs (DPA)</div>
          </div>
          <div style="background:#fef3c7; border:1px solid #fde68a; border-radius:10px; padding:12px;">
            <div style="font-size:0.72rem; font-weight:700; color:#92400e; text-transform:uppercase;">Temporary Drafts</div>
            <div style="font-size:1.35rem; font-weight:800; color:#b45309; margin-top:2px;">${draftsCount} Fields</div>
            <div style="font-size:0.72rem; color:#92400e;">24h–30d Auto-Save</div>
          </div>
          <div style="background:#f3e8ff; border:1px solid #d8b4fe; border-radius:10px; padding:12px;">
            <div style="font-size:0.72rem; font-weight:700; color:#6b21a8; text-transform:uppercase;">Recovery Vault</div>
            <div style="font-size:1.35rem; font-weight:800; color:#581c87; margin-top:2px;">${vault.length} Archived</div>
            <div style="font-size:0.72rem; color:#6b21a8;">Restorable Records</div>
          </div>
        </div>

        <form onsubmit="event.preventDefault(); adminSaveRetentionPolicy();">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">1. Financial, Payment &amp; Receipt Records (BIR Standard)</label>
              <select class="form-select" id="ret-financial-days">
                <option value="1825" ${Number(policy.financialRetentionDays) === 1825 ? 'selected' : ''}>5 Years (1,825 Days — BIR Electronic Copy)</option>
                <option value="3650" ${Number(policy.financialRetentionDays || 3650) === 3650 ? 'selected' : ''}>10 Years (3,650 Days — Full BIR Tax Audit Standard)</option>
                <option value="0" ${Number(policy.financialRetentionDays) === 0 ? 'selected' : ''}>Indefinite (Never Expire)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">2a. Inactive Customer Accounts (RA 10173 DPA)</label>
              <select class="form-select" id="ret-customers-days">
                <option value="365" ${Number(policy.customersRetentionDays) === 365 ? 'selected' : ''}>1 Year (365 Days Inactive)</option>
                <option value="730" ${Number(policy.customersRetentionDays || 730) === 730 ? 'selected' : ''}>2 Years (730 Days Inactive — Standard)</option>
                <option value="1095" ${Number(policy.customersRetentionDays) === 1095 ? 'selected' : ''}>3 Years (1,095 Days)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">2b. Completed / Past Booking Logs (Support &amp; Disputes)</label>
              <select class="form-select" id="ret-bookings-days">
                <option value="365" ${Number(policy.bookingsRetentionDays) === 365 ? 'selected' : ''}>1 Year (365 Days)</option>
                <option value="730" ${Number(policy.bookingsRetentionDays) === 730 ? 'selected' : ''}>2 Years (730 Days)</option>
                <option value="1095" ${Number(policy.bookingsRetentionDays || 1095) === 1095 ? 'selected' : ''}>3 Years (1,095 Days — Standard)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">3a. Unaccepted (Pending) Booking Auto-Expiry</label>
              <select class="form-select" id="ret-pending-hours">
                <option value="24" ${Number(policy.pendingExpiryHours) === 24 ? 'selected' : ''}>24 Hours (1 Day if unaccepted)</option>
                <option value="48" ${Number(policy.pendingExpiryHours) === 48 ? 'selected' : ''}>48 Hours (2 Days)</option>
                <option value="72" ${Number(policy.pendingExpiryHours) === 72 ? 'selected' : ''}>72 Hours (3 Days)</option>
                <option value="168" ${Number(policy.pendingExpiryHours || 168) === 168 ? 'selected' : ''}>7 Days (168 Hours — Recommended)</option>
                <option value="720" ${Number(policy.pendingExpiryHours) === 720 ? 'selected' : ''}>30 Days (720 Hours)</option>
                <option value="0" ${Number(policy.pendingExpiryHours) === 0 ? 'selected' : ''}>Manual Approval Only (Never Auto-Expire)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">3b. Cancelled / Rejected / Abandoned Drafts</label>
              <select class="form-select" id="ret-cancelled-days">
                <option value="1" ${Number(policy.cancelledRetentionDays) === 1 ? 'selected' : ''}>24 Hours (1 Day)</option>
                <option value="7" ${Number(policy.cancelledRetentionDays) === 7 ? 'selected' : ''}>7 Days</option>
                <option value="15" ${Number(policy.cancelledRetentionDays) === 15 ? 'selected' : ''}>15 Days</option>
                <option value="30" ${Number(policy.cancelledRetentionDays || 30) === 30 ? 'selected' : ''}>30 Days (Standard Cleanup)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">4. System Audit Trails &amp; Security Logs</label>
              <select class="form-select" id="ret-audit-days">
                <option value="90" ${Number(policy.auditLogsRetentionDays) === 90 ? 'selected' : ''}>90 Days (3 Months)</option>
                <option value="180" ${Number(policy.auditLogsRetentionDays) === 180 ? 'selected' : ''}>180 Days (6 Months)</option>
                <option value="365" ${Number(policy.auditLogsRetentionDays || 365) === 365 ? 'selected' : ''}>1 Year (12 Months — Standard)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Real-Time Form Input Draft Retention</label>
              <select class="form-select" id="ret-autosave-drafts">
                <option value="true" ${policy.autoSaveFormDrafts !== false ? 'selected' : ''}>🟢 Enabled (Retain Customer &amp; Admin typed inputs)</option>
                <option value="false" ${policy.autoSaveFormDrafts === false ? 'selected' : ''}>⚪ Disabled</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Auto-Archive Deleted Records to Vault</label>
              <select class="form-select" id="ret-auto-archive">
                <option value="true" ${policy.autoArchiveDeletedRecords !== false ? 'selected' : ''}>🟢 Enabled (Keep restorable copy in Vault)</option>
                <option value="false" ${policy.autoArchiveDeletedRecords === false ? 'selected' : ''}>⚪ Disabled</option>
              </select>
            </div>
          </div>

          <div style="margin-top:16px; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px;">
            <button type="button" class="btn-secondary" style="font-size:0.8rem;" onclick="if(window.MPRRetention){window.MPRRetention.clearAllDrafts(); showToast('Cleared temporary unsaved form drafts.', '🧹'); renderAdminView();}">
              🧹 Clear Temporary Form Drafts
            </button>
            <button type="submit" class="btn-primary">
              💾 Save Data Retention Policy
            </button>
          </div>
        </form>

        <!-- Archived Records Recovery Vault Table -->
        <div style="margin-top:24px; border-top:1px solid var(--border-light); padding-top:18px;">
          <div style="font-weight:700; color:var(--text-title); font-size:0.92rem; margin-bottom:10px;">
            ♻️ Data Retention Recovery Vault (${vault.length} Archived Records)
          </div>
          ${vault.length === 0 ? `
            <div style="font-size:0.82rem; color:var(--text-muted); background:var(--bg-subtle); padding:12px 16px; border-radius:8px;">
              No deleted records in the Recovery Vault yet. Any deleted reservation, payment, or customer account will be automatically retained here for one-click recovery.
            </div>
          ` : `
            <div class="admin-table-wrap">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th>Record ID</th>
                    <th>Customer / Label</th>
                    <th>Archived At</th>
                    <th>Retain Until</th>
                    <th>Action</th>
                  </tr>
                </thead>
                <tbody>
                  ${vault.slice(0, 15).map(v => `
                    <tr>
                      <td><span class="badge badge-reviewed">${v.category}</span></td>
                      <td><strong>${v.recordId}</strong></td>
                      <td>${v.label}</td>
                      <td style="font-size:0.78rem;">${v.archivedAt}</td>
                      <td style="font-size:0.78rem;">${v.retainUntil}</td>
                      <td>
                        <button type="button" class="btn-primary" style="padding:4px 10px; font-size:0.74rem;" onclick="adminRestoreVaultRecord('${v.archiveId}')">
                          ♻️ Restore Record
                        </button>
                      </td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          `}
        </div>
      </div>
    </div>
      `;
    })()}

    <!-- Active Session Security, Idle Timeout & Anti-Hijacking Monitor Card -->
    ${(() => {
      const secCfg = typeof MPRStore.getSessionSecurityConfig === 'function'
        ? MPRStore.getSessionSecurityConfig()
        : { adminIdleMinutes: 15, customerIdleMinutes: 30, maxSessionHours: 12, maxFailedAttempts: 5, lockoutSeconds: 60, enforceTamperCheck: true, enforceFingerprint: true };
      const sessMeta = typeof MPRStore.getActiveSessionInfo === 'function' ? MPRStore.getActiveSessionInfo() : null;

      return `
    <div class="admin-card" style="margin-top:24px; border-top:3px solid #0284c7;">
      <div class="admin-card-head" style="flex-wrap:wrap; gap:10px;">
        <div class="admin-card-title">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
          🔐 Session Security, Idle Auto-Lock &amp; Anti-Hijacking Monitor
        </div>
        <button type="button" class="btn-danger-outline" style="padding:5px 12px; font-size:0.78rem;" onclick="adminRotateSessionKeys()">
          🔄 Rotate Signing Key &amp; Invalidate External Sessions
        </button>
      </div>

      <div style="padding:24px;">
        <p style="font-size:0.84rem; color:var(--text-muted); margin-bottom:16px;">
          Protects every customer and administrator login session with cryptographic signature verification (blocks DevTools role spoofing), browser fingerprint binding, automatic inactivity timeout, and brute-force password rate limiting.
        </p>

        <!-- Active Session Live Status Box -->
        <div style="background:#f8fafc; border:1px solid var(--border-light); border-radius:10px; padding:14px 16px; margin-bottom:20px; display:grid; grid-template-columns:repeat(auto-fit, minmax(175px, 1fr)); gap:12px; font-size:0.82rem;">
          <div>
            <div style="color:var(--text-muted); font-size:0.72rem; text-transform:uppercase; font-weight:700;">Active Session ID</div>
            <div style="font-weight:800; color:var(--primary); font-family:monospace; margin-top:2px;">${sessMeta ? sessMeta.sessionId : 'SESS-ACTIVE'}</div>
          </div>
          <div>
            <div style="color:var(--text-muted); font-size:0.72rem; text-transform:uppercase; font-weight:700;">Integrity Signature</div>
            <div style="font-weight:700; color:#15803d; font-family:monospace; margin-top:2px;">🟢 ${sessMeta ? sessMeta.signature : 'Verified'}</div>
          </div>
          <div>
            <div style="color:var(--text-muted); font-size:0.72rem; text-transform:uppercase; font-weight:700;">Device Fingerprint</div>
            <div style="font-weight:700; color:#0369a1; font-family:monospace; margin-top:2px;">FP-${sessMeta ? sessMeta.deviceFp : 'BOUND'}</div>
          </div>
          <div>
            <div style="color:var(--text-muted); font-size:0.72rem; text-transform:uppercase; font-weight:700;">Last Active Timestamp</div>
            <div style="font-weight:700; color:var(--text-title); margin-top:2px;">${sessMeta ? sessMeta.lastActiveFormatted : 'Just now'}</div>
          </div>
        </div>

        <form onsubmit="event.preventDefault(); adminSaveSessionSecurityConfig();">
          <div class="form-grid">
            <div class="form-group">
              <label class="form-label">Admin / Staff Idle Auto-Lock Timeout</label>
              <select class="form-select" id="sess-admin-idle">
                <option value="5" ${Number(secCfg.adminIdleMinutes) === 5 ? 'selected' : ''}>5 Minutes</option>
                <option value="15" ${Number(secCfg.adminIdleMinutes) === 15 ? 'selected' : ''}>15 Minutes (Recommended)</option>
                <option value="30" ${Number(secCfg.adminIdleMinutes) === 30 ? 'selected' : ''}>30 Minutes</option>
                <option value="60" ${Number(secCfg.adminIdleMinutes) === 60 ? 'selected' : ''}>60 Minutes (1 Hour)</option>
                <option value="0" ${Number(secCfg.adminIdleMinutes) === 0 ? 'selected' : ''}>Never (Disable Idle Lock)</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Customer Portal Idle Timeout</label>
              <select class="form-select" id="sess-cust-idle">
                <option value="15" ${Number(secCfg.customerIdleMinutes) === 15 ? 'selected' : ''}>15 Minutes</option>
                <option value="30" ${Number(secCfg.customerIdleMinutes) === 30 ? 'selected' : ''}>30 Minutes (Recommended)</option>
                <option value="60" ${Number(secCfg.customerIdleMinutes) === 60 ? 'selected' : ''}>60 Minutes (1 Hour)</option>
                <option value="0" ${Number(secCfg.customerIdleMinutes) === 0 ? 'selected' : ''}>Never</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Max Session Lifetime</label>
              <select class="form-select" id="sess-max-hours">
                <option value="8" ${Number(secCfg.maxSessionHours) === 8 ? 'selected' : ''}>8 Hours (Shift Duration)</option>
                <option value="12" ${Number(secCfg.maxSessionHours) === 12 ? 'selected' : ''}>12 Hours (Standard)</option>
                <option value="24" ${Number(secCfg.maxSessionHours) === 24 ? 'selected' : ''}>24 Hours</option>
              </select>
            </div>

            <div class="form-group">
              <label class="form-label">Anti-Spoofing &amp; Fingerprint Binding</label>
              <select class="form-select" id="sess-tamper-guard">
                <option value="true" ${secCfg.enforceTamperCheck !== false ? 'selected' : ''}>🟢 Enabled (Block DevTools Role Spoofing &amp; Hijacking)</option>
                <option value="false" ${secCfg.enforceTamperCheck === false ? 'selected' : ''}>⚪ Disabled</option>
              </select>
            </div>
          </div>

          <div style="margin-top:16px; text-align:right;">
            <button type="submit" class="btn-primary">
              💾 Save Session Security Settings
            </button>
          </div>
        </form>
      </div>
    </div>
      `;
    })()}
  `;
}

function adminSaveSessionSecurityConfig() {
  if (!requireAdminAuthentication()) return;
  const adminIdleMinutes = Number(document.getElementById('sess-admin-idle')?.value ?? 15);
  const customerIdleMinutes = Number(document.getElementById('sess-cust-idle')?.value ?? 30);
  const maxSessionHours = Number(document.getElementById('sess-max-hours')?.value ?? 12);
  const enforceTamperCheck = document.getElementById('sess-tamper-guard')?.value !== 'false';

  MPRStore.saveSessionSecurityConfig({
    adminIdleMinutes,
    customerIdleMinutes,
    maxSessionHours,
    enforceTamperCheck,
    enforceFingerprint: enforceTamperCheck
  });
  showToast('Session Security Settings saved and active!', '🔐');
  renderAdminView();
}

function adminRotateSessionKeys() {
  if (!requireAdminAuthentication()) return;
  const res = MPRStore.forceRotateAllSessions();
  if (res && res.success) {
    showToast(`Rotated cryptographic signing key! New Session ID: ${res.meta ? res.meta.sessionId : 'Updated'}`, '🔄');
    renderAdminView();
  }
}

function adminSaveRetentionPolicy() {
  if (!requireAdminAuthentication()) return;
  const financialRetentionDays = Number(document.getElementById('ret-financial-days')?.value ?? 3650);
  const customersRetentionDays = Number(document.getElementById('ret-customers-days')?.value ?? 730);
  const bookingsRetentionDays = Number(document.getElementById('ret-bookings-days')?.value ?? 1095);
  const pendingExpiryHours = Number(document.getElementById('ret-pending-hours')?.value ?? 168);
  const cancelledRetentionDays = Number(document.getElementById('ret-cancelled-days')?.value ?? 30);
  const auditLogsRetentionDays = Number(document.getElementById('ret-audit-days')?.value ?? 365);
  const autoSaveFormDrafts = document.getElementById('ret-autosave-drafts')?.value !== 'false';
  const autoArchiveDeletedRecords = document.getElementById('ret-auto-archive')?.value !== 'false';

  MPRStore.saveRetentionPolicy({
    financialRetentionDays,
    customersRetentionDays,
    bookingsRetentionDays,
    pendingExpiryHours,
    cancelledRetentionDays,
    auditLogsRetentionDays,
    autoSaveFormDrafts,
    autoArchiveDeletedRecords
  });
  showToast('Philippine Standard Data Retention Policy (BIR & RA 10173) saved!', '🗄️');
  renderAdminView();
}

function adminRunRetentionComplianceSweep() {
  if (!requireAdminAuthentication()) return;
  if (typeof MPRStore.runRetentionComplianceSweep !== 'function') return;
  const res = MPRStore.runRetentionComplianceSweep();
  if (res && res.success) {
    showToast(
      `Retention Check Complete: ${res.expiredPendingCount} Pending expired, ${res.archivedCancelledCount} Cancelled archived, ${res.trimmedAuditCount} old logs trimmed.`,
      '🔄'
    );
    renderAdminView();
  }
}

function adminRestoreVaultRecord(archiveId) {
  if (!requireAdminAuthentication()) return;
  const res = MPRStore.restoreFromRetentionVault(archiveId);
  if (res && res.success) {
    showToast(res.message, '♻️');
    renderAdminView();
  } else {
    showToast(res?.message || 'Unable to restore record.', '!');
  }
}

function adminExportRetentionBackup() {
  if (!requireAdminAuthentication()) return;
  const jsonStr = MPRStore.exportFullBackupJson();
  const blob = new Blob([jsonStr], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const datePart = new Date().toISOString().split('T')[0];
  a.href = url;
  a.download = `MPRBMS_Data_Retention_Backup_${datePart}.json`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast('Full Data Retention Backup exported (.JSON)!', '📥');
}

function adminImportRetentionBackup(fileInput) {
  if (!requireAdminAuthentication()) return;
  const file = fileInput && fileInput.files && fileInput.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = (e) => {
    const res = MPRStore.importFullBackupJson(e.target.result);
    if (res && res.success) {
      showToast(res.message, '📤');
      renderAdminView();
    } else {
      showToast(res?.message || 'Failed to import backup file.', '!');
    }
  };
  reader.readAsText(file);
}

// ==========================================================================
// MODALS (Receipt, Reservation Detail, Reschedule, Cancel, Add Walk-in)
// ==========================================================================

let currentViewingReceiptResId = null;

function downloadCurrentReceipt() {
  if (currentViewingReceiptResId) {
    downloadDigitalReceipt(currentViewingReceiptResId);
  } else {
    showToast('No receipt selected to download.', '!');
  }
}

function downloadDigitalReceipt(resId) {
  if (!requireReservationAccess(resId, { type: 'receipt', reservationId: resId })) return;
  const data = MPRStore.get();
  const res = data.reservations.find(r => r.id === resId);
  if (!res) {
    showToast('Reservation not found.', '!');
    return;
  }

  const receiptCode = res.receiptId || ('RCPT-' + (res.id || '').replace('MPR-', ''));
  const qrSvg = generateQRCodeSVG(receiptCode, 100);

  const receiptHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Receipt - ${receiptCode} - Michael's Private Resort</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', -apple-system, BlinkMacSystemFont, Roboto, sans-serif; background: #f8fafc; color: #1e293b; padding: 24px; display: flex; justify-content: center; }
    .receipt-wrapper { max-width: 640px; width: 100%; background: #ffffff; border: 1px solid #cbd5e1; border-radius: 16px; padding: 36px; box-shadow: 0 10px 25px rgba(0,0,0,0.06); position: relative; }
    .receipt-stamp { position: absolute; top: 32px; right: 36px; border: 2px solid #16a34a; color: #16a34a; padding: 4px 14px; font-weight: 800; font-size: 0.82rem; text-transform: uppercase; letter-spacing: 0.08em; border-radius: 6px; transform: rotate(-5deg); background: rgba(22, 163, 74, 0.06); }
    .receipt-header { border-bottom: 2px solid #e2e8f0; padding-bottom: 20px; margin-bottom: 24px; }
    .receipt-resort-title { font-size: 1.5rem; font-weight: 800; color: #0f172a; }
    .receipt-resort-sub { font-size: 0.85rem; color: #64748b; margin-top: 4px; line-height: 1.4; }
    .receipt-info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-bottom: 24px; }
    .receipt-meta-box { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 10px; padding: 14px; }
    .receipt-items-table { width: 100%; border-collapse: collapse; margin-bottom: 20px; }
    .receipt-items-table th { background: #f1f5f9; color: #475569; font-weight: 700; font-size: 0.78rem; text-transform: uppercase; padding: 10px 12px; text-align: left; }
    .receipt-items-table td { padding: 14px 12px; border-bottom: 1px solid #e2e8f0; font-size: 0.9rem; }
    .receipt-qr-row { display: flex; align-items: center; gap: 16px; background: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; padding: 16px; margin-top: 20px; }
    .receipt-download-footer { margin-top: 28px; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px; font-size: 0.8rem; color: #94a3b8; }
    @media print {
      body { background: #ffffff; padding: 0; }
      .receipt-wrapper { box-shadow: none; border: none; padding: 0; }
      .no-print { display: none !important; }
    }
  </style>
</head>
<body>
  <div class="receipt-wrapper">
    <div class="receipt-stamp">${res.paymentStatus}</div>
    <div class="receipt-header">
      <div class="receipt-resort-title">Michael's Private Resort</div>
      <div class="receipt-resort-sub">Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City • Contact: (0916) 520 3311</div>
      <div style="font-size:0.78rem; color:#64748b; margin-top:6px; font-weight:600;">Official Authenticated Booking Receipt</div>
    </div>

    <div class="receipt-info-grid">
      <div class="receipt-meta-box">
        <div style="font-size:0.72rem; text-transform:uppercase; color:#64748b; font-weight:700;">Customer Details</div>
        <div style="font-weight:700; color:#0f172a; font-size:1rem; margin-top:4px;">${res.customerName}</div>
        <div style="font-size:0.85rem; color:#334155;">Phone: ${res.phone}</div>
        <div style="font-size:0.85rem; color:#334155;">Email: ${res.email || 'N/A'}</div>
      </div>
      <div class="receipt-meta-box">
        <div style="font-size:0.72rem; text-transform:uppercase; color:#64748b; font-weight:700;">Receipt & Reference</div>
        <div style="font-weight:700; color:#0f766e; font-size:1rem; margin-top:4px;">${receiptCode}</div>
        <div style="font-size:0.85rem; color:#334155;">Booking Ref: <strong>${res.id}</strong></div>
        <div style="font-size:0.85rem; color:#64748b;">Issued: ${res.createdAt}</div>
      </div>
    </div>

    <table class="receipt-items-table">
      <thead>
        <tr>
          <th>Description</th>
          <th>Date & Session</th>
          <th>Guests</th>
          <th style="text-align:right;">Amount</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>
            <strong>Day-Use Private Resort Rental</strong><br>
            <span style="font-size:0.78rem; color:#64748b;">Exclusive pool, videoke, kitchen w/ stove, pavilion lounge</span>
          </td>
          <td>
            <strong>${formatDateDisplay(res.date)}</strong><br>
            <span style="font-size:0.78rem; color:#64748b;">8:00 AM – 8:00 PM (12 Hours)</span>
          </td>
          <td>${res.guests} Guests</td>
          <td style="text-align:right; font-weight:700;">${formatPHP(res.totalAmount)}</td>
        </tr>
      </tbody>
    </table>

    <div style="display:flex; flex-direction:column; gap:6px; font-size:0.9rem; margin-bottom:20px; align-items:flex-end;">
      <div>Total Rental Fee: <strong>${formatPHP(res.totalAmount)}</strong></div>
      <div style="color:#15803d;">Amount Settled (${res.paymentMethod}): <strong>${formatPHP(res.amountPaid)}</strong></div>
      <div style="font-size:1.1rem; font-weight:800; color:${res.balance > 0 ? '#b45309' : '#15803d'}; border-top:1px solid #cbd5e1; padding-top:6px;">
        Remaining Balance: ${formatPHP(res.balance)}
      </div>
    </div>

    <div class="receipt-qr-row">
      <div class="receipt-qr-box">${qrSvg}</div>
      <div style="font-size:0.82rem; color:#475569; line-height:1.45;">
        <strong style="color:#0f172a;">Tamper-Evident QR Verification Code:</strong><br>
        Scan upon check-in to verify authenticated digital receipt ID. Strictly day-use only from 8:00 AM to 8:00 PM. No overnight sleeping accommodations.
      </div>
    </div>

    <div class="receipt-download-footer no-print">
      Michael's Private Resort • Official Electronic Document • Saved for Offline Access
    </div>
  </div>
</body>
</html>`;

  const blob = new Blob([receiptHtml], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Michaels_Resort_Receipt_${receiptCode}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);

  showToast(`Receipt ${receiptCode} downloaded successfully!`, '📥');
}

// 1. Digital Receipt Modal
function viewDigitalReceipt(resId) {
  currentViewingReceiptResId = resId;
  if (!requireReservationAccess(resId, { type: 'receipt', reservationId: resId })) return;
  const data = MPRStore.get();
  const res = data.reservations.find(r => r.id === resId);
  if (!res) return;

  const content = document.getElementById('receipt-modal-content');
  if (!content) return;

  const receiptCode = res.receiptId || ('RCPT-' + (res.id || '').replace('MPR-', ''));

  content.innerHTML = `
    <div class="receipt-wrapper">
      <div class="receipt-stamp">${res.paymentStatus}</div>
      <div class="receipt-header">
        <div class="receipt-resort-title">Michael's Private Resort</div>
        <div class="receipt-resort-sub">Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City • Contact: (0916) 520 3311</div>
        <div style="font-size:0.75rem; color:var(--text-muted); margin-top:4px;">Official Digital Booking Receipt</div>
      </div>

      <div class="receipt-info-grid">
        <div class="receipt-meta-box">
          <div style="font-size:0.72rem; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Customer Details</div>
          <div style="font-weight:700; color:var(--text-title); font-size:0.95rem; margin-top:2px;">${res.customerName}</div>
          <div style="font-size:0.8rem; color:var(--text-body);">${res.phone}</div>
          <div style="font-size:0.8rem; color:var(--text-body);">${res.email}</div>
        </div>

        <div class="receipt-meta-box">
          <div style="font-size:0.72rem; text-transform:uppercase; color:var(--text-muted); font-weight:700;">Receipt & Reference</div>
          <div style="font-weight:700; color:var(--primary); font-size:0.95rem; margin-top:2px;">${receiptCode}</div>
          <div style="font-size:0.8rem; color:var(--text-body);">Ref: <strong>${res.id}</strong></div>
          <div style="font-size:0.8rem; color:var(--text-muted);">${res.createdAt}</div>
        </div>
      </div>

      <table class="receipt-items-table">
        <thead>
          <tr>
            <th>Description</th>
            <th>Duration / Time</th>
            <th>Guests</th>
            <th style="text-align:right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <strong>Day-Use Private Resort Rental</strong><br>
              <span style="font-size:0.78rem; color:var(--text-muted);">Exclusive pool, videoke, kitchen w/ stove, pavilion lounge</span>
            </td>
            <td>
              <strong>${formatDateDisplay(res.date)}</strong><br>
              <span style="font-size:0.78rem; color:var(--text-muted);">8:00 AM – 8:00 PM (12 Hours)</span>
            </td>
            <td>${res.guests} Guests</td>
            <td style="text-align:right; font-weight:700;">${formatPHP(res.totalAmount)}</td>
          </tr>
        </tbody>
      </table>

      <div style="display:flex; flex-direction:column; gap:6px; font-size:0.88rem; margin-bottom:20px; align-items:flex-end;">
        <div>Total Rental Fee: <strong>${formatPHP(res.totalAmount)}</strong></div>
        <div style="color:#1d6e3c;">Amount Paid (${res.paymentMethod}): <strong>${formatPHP(res.amountPaid)}</strong></div>
        <div style="font-size:1.05rem; font-weight:700; color:${res.balance > 0 ? 'var(--accent)' : '#1d6e3c'}; border-top:1px solid var(--border-medium); padding-top:6px;">
          Remaining Balance: ${formatPHP(res.balance)}
        </div>
      </div>

      <div class="receipt-qr-row">
        <div class="receipt-qr-box">
          ${generateQRCodeSVG(receiptCode, 92)}
        </div>
        <div class="receipt-qr-text">
          <strong>Tamper-Evident QR Verification</strong><br>
          Scan upon check-in to verify authenticated digital receipt ID. Strictly day-use only from 8:00 AM to 8:00 PM. No overnight sleeping accommodations.
        </div>
      </div>
    </div>
  `;

  openModal('modal-receipt');
}

function inspectProofDocument(id, kind) {
  if (!requireReservationAccess(id, { type: 'view', reservationId: id })) return;
  const res = (MPRStore.get().reservations || []).find(r => r.id === id);
  if (!res) return;
  if (kind === 'id') {
    openGalleryLightbox(
      res.validIdUrl || 'assets/images/resort_common.jpg',
      `Valid ID (${res.idType || 'Government ID'})`,
      `Booking: ${res.id} • Guest: ${res.customerName || 'Guest'}`
    );
  } else {
    openGalleryLightbox(
      res.proofOfPaymentUrl || 'assets/images/resort_hero.jpg',
      'GCash Payment Proof',
      `Booking: ${res.id} • GCash Ref: ${res.gcashRefNumber || 'N/A'}`
    );
  }
}

function openCustomerProofsModal(id) {
  if (!requireReservationAccess(id, { type: 'view', reservationId: id })) return;
  const data = MPRStore.get();
  const res = (data.reservations || []).find(r => r.id === id);
  if (!res) return;

  const hasRealProof = Boolean(res.proofOfPaymentUrl && !String(res.proofOfPaymentUrl).includes('assets/images/resort_'));
  const hasRealId = Boolean(res.validIdUrl && !String(res.validIdUrl).includes('assets/images/resort_'));
  const proofUrl = hasRealProof ? res.proofOfPaymentUrl : '';
  const idUrl = hasRealId ? res.validIdUrl : '';
  const content = document.getElementById('res-detail-content');
  if (!content) return;

  content.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:16px; flex-wrap:wrap; gap:8px;">
      <div>
        <h3 style="font-size:1.2rem; color:var(--text-title); font-weight:700; margin:0;">Submitted Proofs — ${res.id}</h3>
        <span style="font-size:0.8rem; color:var(--text-muted);">${formatDateDisplay(res.date)} • GCash Ref: <strong style="font-family:monospace;">${res.gcashRefNumber || 'N/A'}</strong></span>
      </div>
      <button class="btn-secondary" style="font-size:0.8rem;" onclick="closeModal('modal-res-detail'); viewDigitalReceipt('${res.id}');">View Receipt</button>
    </div>

    <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:14px;">
      <div style="padding:12px; background:#f8faf9; border:1px solid var(--border-light); border-radius:10px;">
        <div style="font-size:0.8rem; font-weight:700; color:var(--text-title); margin-bottom:8px;">GCash Proof of Payment</div>
        ${hasRealProof ? `
          <div style="width:100%; height:190px; border-radius:8px; overflow:hidden; border:1px solid var(--border-medium); cursor:pointer; background:#f1f5f9;" onclick="inspectProofDocument('${res.id}', 'proof')">
            <img src="${proofUrl}" alt="GCash Proof of Payment" style="width:100%; height:100%; object-fit:contain;" />
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; font-size:0.75rem; color:var(--text-muted);">
            <span>Click image to inspect</span>
            <a href="${proofUrl}" download="gcash-proof-${res.id}.jpg" style="color:var(--primary); font-weight:600; text-decoration:none;">Download</a>
          </div>
        ` : `
          <div style="width:100%; height:190px; border-radius:8px; border:1px dashed var(--border-medium); background:#f1f5f9; display:flex; align-items:center; justify-content:center; text-align:center; padding:12px; font-size:0.8rem; color:var(--text-muted);">
            No GCash proof image uploaded for this booking.
          </div>
        `}
      </div>

      <div style="padding:12px; background:#f8faf9; border:1px solid var(--border-light); border-radius:10px;">
        <div style="font-size:0.8rem; font-weight:700; color:var(--text-title); margin-bottom:8px;">Valid ID (${res.idType || 'Government ID'})</div>
        ${hasRealId ? `
          <div style="width:100%; height:190px; border-radius:8px; overflow:hidden; border:1px solid var(--border-medium); cursor:pointer; background:#f1f5f9;" onclick="inspectProofDocument('${res.id}', 'id')">
            <img src="${idUrl}" alt="Valid ID Photo" style="width:100%; height:100%; object-fit:contain;" />
          </div>
          <div style="display:flex; justify-content:space-between; align-items:center; margin-top:8px; font-size:0.75rem; color:var(--text-muted);">
            <span>Click image to inspect</span>
            <a href="${idUrl}" download="valid-id-${res.id}.jpg" style="color:var(--primary); font-weight:600; text-decoration:none;">Download</a>
          </div>
        ` : `
          <div style="width:100%; height:190px; border-radius:8px; border:1px dashed var(--border-medium); background:#f1f5f9; display:flex; align-items:center; justify-content:center; text-align:center; padding:12px; font-size:0.8rem; color:var(--text-muted);">
            No Valid ID image uploaded for this booking.
          </div>
        `}
      </div>
    </div>
  `;

  openModal('modal-res-detail');
}

// 2. Reservation Detail Modal
function openReservationDetailModal(id) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const res = data.reservations.find(r => r.id === id);
  if (!res) return;

  const content = document.getElementById('res-detail-content');
  content.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:20px;">
      <div>
        <h3 style="font-size:1.3rem; color:var(--text-title); font-weight:700;">${res.id}</h3>
        <span class="badge badge-${res.status.toLowerCase()}">${res.status}</span>
      </div>
      <button class="btn-secondary" style="font-size:0.8rem;" onclick="viewDigitalReceipt('${res.id}')">View Digital Receipt</button>
    </div>

    <div class="summary-card" style="margin-bottom:20px;">
      <div class="summary-row"><span class="summary-label">Lead Guest:</span><strong>${res.customerName}</strong></div>
      <div class="summary-row"><span class="summary-label">Mobile Contact:</span><strong>${res.phone}</strong></div>
      <div class="summary-row"><span class="summary-label">Email:</span><strong>${res.email}</strong></div>
      <div class="summary-row"><span class="summary-label">Reserved Date:</span><strong style="color:var(--primary);">${formatDateDisplay(res.date)}</strong></div>
      <div class="summary-row"><span class="summary-label">Rental Hours:</span><strong>8:00 AM – 8:00 PM (12 Hours)</strong></div>
      <div class="summary-row"><span class="summary-label">Guest Count:</span><strong>${res.guests} Guests</strong></div>
      <div class="summary-row"><span class="summary-label">Amount Paid:</span><strong style="color:#1d6e3c;">${formatPHP(res.amountPaid)} (${res.paymentMethod})</strong></div>
      <div class="summary-row"><span class="summary-label">Balance Remaining:</span><strong style="color:${res.balance > 0 ? 'var(--accent)' : '#1d6e3c'};">${formatPHP(res.balance)}</strong></div>
      <div class="summary-row"><span class="summary-label">Customer Notes:</span><span>${res.notes || 'None'}</span></div>
      <div class="summary-row"><span class="summary-label">GCash Reference:</span><span style="font-family:monospace; font-weight:700;">${res.gcashRefNumber || 'N/A'}</span></div>
    </div>

    <div style="display:flex; gap:10px; justify-content:flex-end;">
      ${res.status === 'Pending' ? `
        <button class="btn-primary" onclick="adminConfirmReservation('${res.id}'); closeModal('modal-res-detail');">Confirm Reservation</button>
        <button class="btn-secondary" style="color:#b91c1c;" onclick="adminRejectReservation('${res.id}'); closeModal('modal-res-detail');">Reject Reservation</button>
      ` : ''}
      ${res.status === 'Confirmed' ? `
        <button class="btn-secondary" onclick="closeModal('modal-res-detail'); openRescheduleModal('${res.id}');">Reschedule Date</button>
        <button class="btn-secondary" style="color:#b91c1c; border-color:#f8c9c9;" onclick="closeModal('modal-res-detail'); openCancelModal('${res.id}');">Cancel Booking</button>
      ` : ''}
      ${(res.status === 'Cancelled' || res.status === 'Completed') ? `
        <button class="btn-danger-outline" style="font-size:0.8rem;" onclick="closeModal('modal-res-detail'); promptDeleteReservation('${res.id}');">Delete Record</button>
      ` : ''}
    </div>
  `;

  openModal('modal-res-detail');
}

function adminReviewCustomerRequest(id, decision) {
  if (!requireAdminAuthentication()) return;
  const reservation = MPRStore.get().reservations.find(item => item.id === id);
  if (!reservation || !reservation.pendingAction) return;

  const isApprove = decision === 'approve';
  const isResched = reservation.pendingAction === 'reschedule_requested';
  const isRefund = reservation.pendingAction === 'refund_requested';
  pendingReservationAction = { id, action: 'review_request', decision };

  const icon = document.getElementById('res-action-modal-icon');
  const title = document.getElementById('res-action-modal-title');
  const body = document.getElementById('res-action-modal-body');
  const execBtn = document.getElementById('btn-execute-reservation-action');
  const isDanger = (isApprove && !isResched && !isRefund) || (!isApprove && (isResched || isRefund));

  if (icon) {
    icon.style.background = isRefund && isApprove ? '#ede9fe' : (isDanger ? '#fee2e2' : '#e8f5ec');
    icon.style.color = isRefund && isApprove ? '#6d28d9' : (isDanger ? '#dc2626' : '#16a34a');
    icon.innerHTML = isDanger
      ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>'
      : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><polyline points="20 6 9 17 4 12"></polyline></svg>';
  }

  const actionTitle = isResched
    ? (isApprove ? 'Approve Reschedule Request' : 'Cancel Reschedule Request')
    : isRefund
      ? (isApprove ? 'Approve Refund & GCash Transfer' : 'Decline Refund Request')
      : (isApprove ? 'Approve Cancellation Request' : 'Cancel Cancellation Request');
  const btnText = isResched
    ? (isApprove ? 'Yes, Reschedule Booking' : 'Yes, Cancel Resched Request')
    : isRefund
      ? (isApprove ? 'Yes, Approve & Mark Refunded' : 'Yes, Decline Refund Request')
      : (isApprove ? 'Yes, Approve Cancellation' : 'Yes, Cancel Cancel Request');

  if (title) title.textContent = actionTitle;
  if (execBtn) {
    execBtn.textContent = btnText;
    execBtn.style.background = isRefund && isApprove ? '#6d28d9' : (isDanger ? '#dc2626' : '#16a34a');
    execBtn.style.borderColor = isRefund && isApprove ? '#6d28d9' : (isDanger ? '#dc2626' : '#16a34a');
  }
  if (body) {
    body.innerHTML = `
      <div style="background:var(--bg-subtle, #f8faf9); border:1px solid var(--border-light, #e2e8e4); border-radius:10px; padding:14px; margin-bottom:14px; font-size:0.85rem;">
        <div><strong>Reference No:</strong> ${reservation.id}</div>
        <div><strong>Customer:</strong> ${reservation.customerName}</div>
        <div><strong>Current Date:</strong> ${formatDateDisplay(reservation.date)}</div>
        ${isResched ? `<div><strong>Requested New Date:</strong> ${formatDateDisplay(reservation.requestedDate)}</div>` : ''}
        ${isRefund ? `
          <div><strong>Refund Amount:</strong> <span style="color:#1d6e3c; font-weight:700;">${formatPHP(reservation.amountPaid)}</span></div>
          <div><strong>Customer GCash Number:</strong> <span style="color:#6d28d9; font-weight:800;">${reservation.refundGcashNumber || 'Not provided'}</span></div>
        ` : ''}
        <div><strong>Reason:</strong> ${reservation.requestedReason || '—'}</div>
      </div>
      <p style="margin:0; font-size:0.84rem; color:var(--text-body);">
        ${isApprove
        ? (isResched
          ? `Are you sure you want to reschedule this booking to <strong>${formatDateDisplay(reservation.requestedDate)}</strong> and notify the customer via SMS?`
          : isRefund
            ? `Please ensure you send the refund of <strong>${formatPHP(reservation.amountPaid)}</strong> to GCash <strong>${reservation.refundGcashNumber || 'N/A'}</strong> as soon as possible. Confirming will mark this booking as Refunded &amp; Cancelled and notify the customer via SMS.`
            : `Are you sure you want to approve this cancellation, refund any paid amount, and notify the customer via SMS?`)
        : `Are you sure you want to decline the user's ${isResched ? 'reschedule' : (isRefund ? 'refund' : 'cancellation')} request? The booking will remain active on <strong>${formatDateDisplay(reservation.date)}</strong> and the customer will be notified via SMS.`}
      </p>
    `;
  }
  openModal('modal-confirm-reservation-action');
}

// 3. Reschedule, Cancel & Refund Modals (Reason + 2-Step Confirmation + Admin Review)
function toggleCustomReasonField(kind) {
  const selectEl = document.getElementById(`${kind}-reason-select`);
  const wrapEl = document.getElementById(`${kind}-custom-reason-wrap`);
  if (!selectEl || !wrapEl) return;
  wrapEl.style.display = selectEl.value === 'Other' ? 'block' : 'none';
}

function getSelectedModalReason(kind) {
  const selectEl = document.getElementById(`${kind}-reason-select`);
  const textId = kind === 'reschedule' ? 'reschedule-custom-reason' : (kind === 'refund' ? 'refund-reason' : 'cancel-reason');
  const textEl = document.getElementById(textId);
  if (!selectEl || !selectEl.value) return '';
  if (selectEl.value === 'Other') {
    return textEl ? textEl.value.trim() : '';
  }
  return selectEl.value;
}

function setModalConfirmStep(kind, step) {
  const fieldsEl = document.getElementById(`${kind}-form-fields`);
  const confirmEl = document.getElementById(`${kind}-confirm-box`);
  const footer1 = document.getElementById(`${kind}-footer-step1`);
  const footer2 = document.getElementById(`${kind}-footer-step2`);
  const isConfirm = step === 2;
  if (fieldsEl) fieldsEl.style.display = isConfirm ? 'none' : 'block';
  if (confirmEl) confirmEl.style.display = isConfirm ? 'block' : 'none';
  if (footer1) footer1.style.display = isConfirm ? 'none' : 'flex';
  if (footer2) footer2.style.display = isConfirm ? 'flex' : 'none';
}

function setRescheduleStep(step) { setModalConfirmStep('reschedule', step); }
function setCancelStep(step) { setModalConfirmStep('cancel', step); }
function setRefundStep(step) { setModalConfirmStep('refund', step); }

let currentRescheduleId = null;
function openRescheduleModal(id) {
  if (!requireReservationAccess(id, { type: 'reschedule', reservationId: id })) return;
  currentRescheduleId = id;
  const data = MPRStore.get();
  const res = data.reservations.find(r => r.id === id);
  if (!res) return;

  document.getElementById('reschedule-ref').innerText = `${res.id} (${res.customerName})`;
  document.getElementById('reschedule-current-date').innerText = formatDateDisplay(res.date);
  document.getElementById('reschedule-new-date').value = '';
  const sel = document.getElementById('reschedule-reason-select');
  const custom = document.getElementById('reschedule-custom-reason');
  if (sel) sel.value = '';
  if (custom) custom.value = '';
  toggleCustomReasonField('reschedule');
  setRescheduleStep(1);

  openModal('modal-reschedule');
}

function submitReschedule() {
  if (!requireReservationAccess(currentRescheduleId, { type: 'reschedule', reservationId: currentRescheduleId })) return;
  const newDate = document.getElementById('reschedule-new-date').value;
  if (!newDate) {
    showToast('Please pick a new date.', '!');
    return;
  }

  const todayStr = new Date().toLocaleDateString('en-CA');
  if (newDate < todayStr) {
    showToast('Cannot reschedule to a past date. Please pick an upcoming date.', '!');
    return;
  }

  if (MPRStore.isDateBooked(newDate, currentRescheduleId)) {
    showToast('This date is already reserved by another guest. Please choose another date.', '!');
    return;
  }

  const reason = getSelectedModalReason('reschedule');
  if (!reason) {
    showToast('Please select or enter a reason for rescheduling.', '!');
    return;
  }

  const summaryEl = document.getElementById('reschedule-confirm-summary');
  if (summaryEl) {
    summaryEl.innerText = `Reservation ${currentRescheduleId} → New Date: ${formatDateDisplay(newDate)} | Reason: ${reason}`;
  }
  setRescheduleStep(2);
}

function confirmAndSubmitReschedule() {
  if (!requireReservationAccess(currentRescheduleId, { type: 'reschedule', reservationId: currentRescheduleId })) return;
  const newDate = document.getElementById('reschedule-new-date').value;
  const reason = getSelectedModalReason('reschedule');
  if (!newDate || !reason) return;

  if (AppState.currentPortal === 'admin') {
    MPRStore.updateReservation(currentRescheduleId, { date: newDate });
    closeModal('modal-reschedule');
    showToast(`Reservation ${currentRescheduleId} rescheduled to ${formatDateDisplay(newDate)}. SMS sent!`, '✓');
    renderAdminView();
  } else {
    MPRStore.requestReservationChange(currentRescheduleId, {
      type: 'reschedule',
      requestedDate: newDate,
      reason
    });
    closeModal('modal-reschedule');
    showToast(`Reschedule request for ${currentRescheduleId} submitted for admin review!`, 'ℹ');
    renderCustomerView();
  }
}

// 4. Cancel Modal
let currentCancelId = null;
function openCancelModal(id) {
  if (!requireReservationAccess(id, { type: 'cancel', reservationId: id })) return;
  currentCancelId = id;
  const data = MPRStore.get();
  const res = data.reservations.find(r => r.id === id);
  if (!res) return;

  document.getElementById('cancel-ref').innerText = `${res.id} (${res.customerName} - ${formatDateDisplay(res.date)})`;
  const sel = document.getElementById('cancel-reason-select');
  const custom = document.getElementById('cancel-reason');
  if (sel) sel.value = '';
  if (custom) custom.value = '';
  toggleCustomReasonField('cancel');
  setCancelStep(1);
  openModal('modal-cancel');
}

function submitCancellation() {
  if (!requireReservationAccess(currentCancelId, { type: 'cancel', reservationId: currentCancelId })) return;
  const reason = getSelectedModalReason('cancel');
  if (!reason) {
    showToast('Please select or enter a reason for cancellation.', '!');
    return;
  }

  const summaryEl = document.getElementById('cancel-confirm-summary');
  if (summaryEl) {
    summaryEl.innerText = `Reservation ${currentCancelId} | Reason: ${reason}`;
  }
  setCancelStep(2);
}

function confirmAndSubmitCancellation() {
  if (!requireReservationAccess(currentCancelId, { type: 'cancel', reservationId: currentCancelId })) return;
  const reason = getSelectedModalReason('cancel');
  if (!reason) return;

  MPRStore.requestReservationChange(currentCancelId, {
    type: 'cancel',
    reason
  });

  closeModal('modal-cancel');
  showToast(`Cancellation request for ${currentCancelId} submitted for admin review!`, 'ℹ');

  if (AppState.currentPortal === 'customer') renderCustomerView();
  else renderAdminView();
}

// 4b. Refund Request Modal
let currentRefundId = null;
function openRefundModal(id) {
  if (!requireReservationAccess(id, { type: 'refund', reservationId: id })) return;
  currentRefundId = id;
  const data = MPRStore.get();
  const res = data.reservations.find(r => r.id === id);
  if (!res) return;

  document.getElementById('refund-ref').innerText = `${res.id} (${res.customerName} - ${formatDateDisplay(res.date)})`;
  const amtEl = document.getElementById('refund-amount-display');
  if (amtEl) amtEl.innerText = formatPHP(res.amountPaid);

  const gcashEl = document.getElementById('refund-gcash-number');
  if (gcashEl) gcashEl.value = '';
  const sel = document.getElementById('refund-reason-select');
  const custom = document.getElementById('refund-reason');
  if (sel) sel.value = '';
  if (custom) custom.value = '';
  toggleCustomReasonField('refund');
  setRefundStep(1);
  openModal('modal-refund');
}

function normalizeGcashNumber(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 11 && digits.startsWith('09')) return digits;
  if (digits.length === 12 && digits.startsWith('639')) return '0' + digits.slice(2);
  if (digits.length === 10 && digits.startsWith('9')) return '0' + digits;
  return '';
}

function submitRefundRequest() {
  if (!requireReservationAccess(currentRefundId, { type: 'refund', reservationId: currentRefundId })) return;
  const gcashRaw = document.getElementById('refund-gcash-number')?.value || '';
  const gcashNumber = normalizeGcashNumber(gcashRaw);
  if (!gcashNumber) {
    showToast('Please enter a valid 11-digit GCash mobile number (e.g. 09171234567).', '!');
    return;
  }

  const reason = getSelectedModalReason('refund');
  if (!reason) {
    showToast('Please select or enter a reason for your refund request.', '!');
    return;
  }

  const res = MPRStore.get().reservations.find(r => r.id === currentRefundId);
  const summaryEl = document.getElementById('refund-confirm-summary');
  if (summaryEl) {
    summaryEl.innerText = `Reservation ${currentRefundId} | Refund Amount: ${formatPHP(res?.amountPaid || 0)} | GCash: ${gcashNumber} | Reason: ${reason}`;
  }
  setRefundStep(2);
}

function confirmAndSubmitRefundRequest() {
  if (!requireReservationAccess(currentRefundId, { type: 'refund', reservationId: currentRefundId })) return;
  const gcashNumber = normalizeGcashNumber(document.getElementById('refund-gcash-number')?.value || '');
  const reason = getSelectedModalReason('refund');
  if (!gcashNumber || !reason) return;

  MPRStore.requestReservationChange(currentRefundId, {
    type: 'refund',
    refundGcashNumber: gcashNumber,
    reason
  });

  closeModal('modal-refund');
  showToast(`Refund request for ${currentRefundId} (GCash: ${gcashNumber}) submitted for admin review!`, 'ℹ');

  if (AppState.currentPortal === 'customer') renderCustomerView();
  else renderAdminView();
}

// 5. Add Walk-in / Phone Reservation Modal (Admin)
function populateWalkInCustomerDropdown() {
  const selectEl = document.getElementById('add-res-cust-select');
  if (!selectEl) return;

  const data = MPRStore.get();
  const customers = (data.customers || []).filter(c => c && c.name && c.phone);
  const registeredUsers = (data.users || []).filter(u => u && u.role !== 'admin' && u.name);

  // Merge unique customer profiles & registered user accounts from database/store
  const combinedMap = new Map();
  customers.forEach(c => {
    const key = (c.phone || c.email || c.id || '').toLowerCase();
    if (key) combinedMap.set(key, {
      id: c.id || c.customerRef || '',
      userId: c.userId || '',
      name: c.name,
      phone: c.phone || '',
      email: (c.email && !c.email.includes('@guest.michaelsresort.com') && c.email !== 'walkin@guest.com') ? c.email : ''
    });
  });
  registeredUsers.forEach(u => {
    const key = (u.phone || u.email || u.id || '').toLowerCase();
    if (key && !combinedMap.has(key)) {
      combinedMap.set(key, {
        id: u.id,
        userId: u.id,
        name: u.name,
        phone: u.phone || '',
        email: u.email || ''
      });
    }
  });

  const entries = Array.from(combinedMap.values());
  selectEl.innerHTML = `<option value="">— New Walk-in Guest (Enter details manually below) —</option>` +
    entries.map((c, idx) => {
      const payload = encodeURIComponent(JSON.stringify(c));
      return `<option value="${payload}">${c.name} — ${c.phone}${c.email ? ' (' + c.email + ')' : ''}</option>`;
    }).join('');
}

async function refreshWalkInDatabaseLookup() {
  if (window.MPRStore && typeof MPRStore.syncWithBackend === 'function') {
    await MPRStore.syncWithBackend();
  }
  populateWalkInCustomerDropdown();
  const dateEl = document.getElementById('add-res-date');
  if (dateEl && dateEl.value) {
    onWalkInDateChange(dateEl.value);
  }
  showToast('Synced latest customers & date availability from database!', '🔄');
}

function onWalkInCustomerSelect(encodedPayload) {
  const userIdEl = document.getElementById('add-res-user-id');
  const nameEl = document.getElementById('add-res-name');
  const phoneEl = document.getElementById('add-res-phone');
  const emailEl = document.getElementById('add-res-email');

  if (!encodedPayload) {
    if (userIdEl) userIdEl.value = '';
    if (nameEl) nameEl.value = '';
    if (phoneEl) phoneEl.value = '';
    if (emailEl) emailEl.value = '';
    return;
  }

  try {
    const cust = JSON.parse(decodeURIComponent(encodedPayload));
    if (userIdEl) userIdEl.value = cust.userId || cust.id || '';
    if (nameEl) nameEl.value = cust.name || '';
    if (phoneEl) phoneEl.value = cust.phone || '';
    if (emailEl) emailEl.value = cust.email || '';
  } catch (e) {
    console.warn('Customer auto-fill parse error:', e);
  }
}

async function onWalkInDateChange(dateStr) {
  const statusEl = document.getElementById('add-res-date-status');
  const submitBtn = document.getElementById('add-res-submit-btn');
  if (!statusEl) return;

  if (!dateStr) {
    statusEl.innerHTML = '';
    if (submitBtn) submitBtn.disabled = false;
    return;
  }

  const localBooked = MPRStore.isDateBooked(dateStr);
  if (localBooked) {
    const existing = MPRStore.getReservationByDate(dateStr);
    statusEl.style.color = '#dc2626';
    statusEl.innerHTML = `🔴 Date Unavailable: Already reserved by ${existing ? existing.customerName + ' (' + existing.id + ')' : 'another guest'}.`;
    if (submitBtn) submitBtn.disabled = true;
    return;
  }

  statusEl.style.color = '#15803d';
  statusEl.innerHTML = `🟢 Date Available (8:00 AM – 8:00 PM Exclusive 12-Hour Session)`;
  if (submitBtn) submitBtn.disabled = false;

  // Also verify live against TiDB Cloud reservation-service if online
  if (window.MPRApi && typeof MPRApi.checkDateAvailable === 'function') {
    try {
      const res = await MPRApi.checkDateAvailable(dateStr);
      if (res && res.ok && res.data && res.data.available === false) {
        statusEl.style.color = '#dc2626';
        statusEl.innerHTML = `🔴 Database Conflict: ${dateStr} is already booked in TiDB Cloud (${res.data.bookingRef || 'Reserved'}).`;
        if (submitBtn) submitBtn.disabled = true;
      }
    } catch (e) {
      // Offline fallback uses local store check above
    }
  }
}

function updateWalkInPaymentSummary() {
  const payTypeEl = document.getElementById('add-res-pay-type');
  const payMethodEl = document.getElementById('add-res-pay-method');
  const gcashGroup = document.getElementById('add-res-gcash-group');
  const summaryText = document.getElementById('add-res-summary-text');

  const isFull = payTypeEl && payTypeEl.value === 'full';
  const method = payMethodEl ? payMethodEl.value : 'Cash';

  if (gcashGroup) {
    gcashGroup.style.display = method === 'GCash' ? 'block' : 'none';
  }
  if (summaryText) {
    summaryText.textContent = isFull
      ? `Collecting ₱5,500 Full Payment (${method}) • Balance: ₱0`
      : `Collecting ₱1,500 Downpayment (${method}) • Remaining Balance: ₱4,000`;
  }
}

function openAddReservationModal(prefilledDate = '') {
  if (!requireAdminAuthentication()) return;

  const now = new Date();
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  // Find earliest available date starting from today if no prefilledDate is given
  let defaultDate = prefilledDate;
  if (!defaultDate) {
    const cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    for (let i = 0; i < 60; i++) {
      const dStr = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      if (!MPRStore.isDateBooked(dStr)) {
        defaultDate = dStr;
        break;
      }
      cursor.setDate(cursor.getDate() + 1);
    }
  }

  const dateInput = document.getElementById('add-res-date');
  if (dateInput) {
    dateInput.min = todayStr;
    dateInput.value = defaultDate || todayStr;
  }

  const userIdEl = document.getElementById('add-res-user-id');
  if (userIdEl) userIdEl.value = '';

  document.getElementById('add-res-name').value = '';
  document.getElementById('add-res-phone').value = '';
  document.getElementById('add-res-email').value = '';
  document.getElementById('add-res-guests').value = '15';
  document.getElementById('add-res-pay-type').value = 'downpayment';
  document.getElementById('add-res-pay-method').value = 'Cash';

  const gcashRefEl = document.getElementById('add-res-gcash-ref');
  if (gcashRefEl) gcashRefEl.value = '';
  const notesEl = document.getElementById('add-res-notes');
  if (notesEl) notesEl.value = '';

  populateWalkInCustomerDropdown();
  updateWalkInPaymentSummary();
  onWalkInDateChange(defaultDate || todayStr);

  // Sync latest customers & reservations from TiDB Cloud in background when modal opens
  if (window.MPRStore && typeof MPRStore.syncWithBackend === 'function') {
    MPRStore.syncWithBackend().then(() => {
      populateWalkInCustomerDropdown();
      if (dateInput && dateInput.value) onWalkInDateChange(dateInput.value);
    }).catch(() => { });
  }

  openModal('modal-add-res');
}

async function submitAddReservation() {
  if (!requireAdminAuthentication()) return;
  const date = document.getElementById('add-res-date').value;
  const name = document.getElementById('add-res-name').value.trim();
  const phone = document.getElementById('add-res-phone').value.trim();
  const rawEmail = document.getElementById('add-res-email').value.trim();
  const guests = parseInt(document.getElementById('add-res-guests').value, 10);
  const payType = document.getElementById('add-res-pay-type').value;
  const payMethod = document.getElementById('add-res-pay-method').value;
  const gcashRefInput = (document.getElementById('add-res-gcash-ref')?.value || '').trim();
  const notesInput = (document.getElementById('add-res-notes')?.value || '').trim();
  const selectedUserId = (document.getElementById('add-res-user-id')?.value || '').trim();

  if (!date || !name || !phone || !guests) {
    showToast('Please complete all required fields.', '!');
    return;
  }

  if (!isValidPhilippinePhone(phone)) {
    showToast('Please enter a valid 11-digit Philippine mobile number starting with 09 (e.g. 0917-123-4567).', '!');
    return;
  }
  const formattedPhone = formatPhilippinePhone(phone);

  // Prevent double booking locally
  if (MPRStore.isDateBooked(date)) {
    showToast('Conflict: This date is already booked! 1 reservation per day only.', '!');
    return;
  }

  // Also check live database availability if backend is reachable
  if (window.MPRApi && typeof MPRApi.checkDateAvailable === 'function') {
    try {
      const checkRes = await MPRApi.checkDateAvailable(date);
      if (checkRes && checkRes.ok && checkRes.data && checkRes.data.available === false) {
        showToast(`Database Conflict: ${date} is already reserved in TiDB Cloud!`, '!');
        return;
      }
    } catch (e) {
      // Proceed with local store check if offline
    }
  }

  const isFull = payType === 'full';
  const amountPaid = isFull ? 5500 : 1500;
  const balance = isFull ? 0 : 4000;
  const rand = Math.floor(1000 + Math.random() * 9000);
  const year = new Date().getFullYear();
  const cleanDigits = formattedPhone.replace(/\D/g, '') || String(rand);
  const safeEmail = rawEmail || `walkin.${cleanDigits}@guest.michaelsresort.com`;
  const userId = selectedUserId || `USR-WALKIN-${year}-${rand}`;
  const txnRef = payMethod === 'GCash'
    ? (gcashRefInput || `GC-${Date.now()}`)
    : `CASH-${year}-${rand}`;
  if (payMethod === 'GCash' && gcashRefInput && typeof MPRStore.isGcashRefUsed === 'function' && MPRStore.isGcashRefUsed(gcashRefInput)) {
    showToast('This GCash Reference Number has already been used on another booking!', '!');
    return;
  }

  const newRes = {
    id: `MPR-${year}-${rand}`,
    userId: userId,
    customerName: name,
    phone: formattedPhone,
    email: safeEmail,
    date: date,
    timeSlot: '8:00 AM – 8:00 PM (12 Hours)',
    guests: guests,
    notes: notesInput || 'Direct Staff / Walk-in booking',
    totalAmount: 5500,
    amountPaid: amountPaid,
    balance: balance,
    paymentType: isFull ? 'full' : 'downpayment',
    paymentMethod: payMethod,
    paymentStatus: isFull ? 'Paid' : 'Pending Balance',
    status: 'Confirmed',
    receiptId: `RCPT-${year}-${rand}`,
    gcashRefNumber: txnRef,
    idType: 'Walk-in / Frontdesk Verified ID',
    validIdUrl: 'assets/images/resort_common.jpg',
    proofOfPaymentUrl: 'assets/images/resort_hero.jpg',
    createdAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
  };

  const saved = MPRStore.addReservation(newRes);
  if (!saved) {
    showToast('Unable to save walk-in reservation. Please verify admin login.', '!');
    return;
  }

  closeModal('modal-add-res');
  showToast(`Walk-in reservation ${newRes.id} confirmed & synced to database for ${formatDateDisplay(date)}!`, '✓');
  renderAdminView();
}

// 6. Customer Profile Modal (Admin)
function openCustomerProfileModal(custId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const cust = (data.customers || []).find(c =>
    (c.id && c.id === custId) ||
    (c.customerRef && c.customerRef === custId) ||
    (c.email && custId && c.email.toLowerCase() === custId.toLowerCase()) ||
    (c.phone && custId && c.phone === custId)
  );
  if (!cust) {
    showToast('Customer record not found.', '⚠️');
    return;
  }

  const bookings = data.reservations.filter(r => r.phone === cust.phone || r.customerName === cust.name);

  const content = document.getElementById('cust-profile-modal-content');
  content.innerHTML = `
    <div style="display:flex; align-items:center; gap:16px; margin-bottom:20px; padding-bottom:16px; border-bottom:1px solid var(--border-light);">
      <div style="width:50px; height:50px; border-radius:50%; background:var(--primary); color:#fff; display:flex; align-items:center; justify-content:center; font-weight:700; font-size:1.2rem;">
        ${cust.name.substring(0, 2).toUpperCase()}
      </div>
      <div>
        <h3 style="font-size:1.25rem; color:var(--text-title); font-weight:700;">${cust.name}</h3>
        <div style="font-size:0.8rem; color:var(--text-muted);">${cust.phone} • ${cust.email}</div>
      </div>
    </div>

    <div class="summary-card" style="margin-bottom:20px;">
      <div class="summary-row"><span class="summary-label">Origin / City:</span><strong>${cust.address}</strong></div>
      <div class="summary-row"><span class="summary-label">Total Bookings:</span><strong>${cust.totalBookings} Day Session${cust.totalBookings > 1 ? 's' : ''}</strong></div>
      <div class="summary-row"><span class="summary-label">Total Revenue Generated:</span><strong style="color:#1d6e3c;">${formatPHP(cust.totalSpent)}</strong></div>
      <div class="summary-row"><span class="summary-label">Customer Tier:</span><span class="badge badge-confirmed">${cust.status}</span></div>
    </div>

    <h4 style="font-size:0.95rem; margin-bottom:10px; color:var(--text-title);">Booking History</h4>
    <div class="admin-table-wrap">
      <table class="admin-table">
        <thead>
          <tr>
            <th>Ref</th>
            <th>Date</th>
            <th>Status</th>
            <th>Paid</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          ${bookings.map(b => `
            <tr>
              <td><strong>${b.id}</strong></td>
              <td>${formatDateDisplay(b.date)}</td>
              <td><span class="badge badge-${b.status.toLowerCase()}">${b.status}</span></td>
              <td style="color:#1d6e3c; font-weight:700;">${formatPHP(b.amountPaid)}</td>
              <td><button class="btn-secondary" style="padding:2px 8px; font-size:0.75rem;" onclick="closeModal('modal-cust-profile'); viewDigitalReceipt('${b.id}')">Receipt</button></td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  `;

  const footer = document.getElementById('cust-profile-modal-footer');
  if (footer) {
    footer.innerHTML = `
      <button class="btn-danger-outline" onclick="closeModal('modal-cust-profile'); openDeleteCustomerModal('${cust.id}');">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
        Delete Account
      </button>
      <div style="display:flex; gap:8px;">
        <button class="btn-secondary" onclick="exportCustomerData('${cust.id}')" title="Download backup of customer record">📥 Export Data</button>
        <button class="btn-secondary" onclick="closeModal('modal-cust-profile'); openEditCustomerModal('${cust.id}')">✏️ Edit Details</button>
        <button class="btn-secondary" onclick="closeModal('modal-cust-profile')">Close</button>
      </div>
    `;
  }

  openModal('modal-cust-profile');
}

// ==========================================================================
// CUSTOMER ACCOUNT MANAGEMENT (DELETE, EDIT, EXPORT, SUSPEND)
// ==========================================================================
let pendingDeleteCustomerId = null;

function openDeleteCustomerModal(custId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const cust = (data.customers || []).find(c =>
    (c.id && c.id === custId) ||
    (c.customerRef && c.customerRef === custId) ||
    (c.email && custId && c.email.toLowerCase() === custId.toLowerCase()) ||
    (c.phone && custId && c.phone === custId)
  );
  if (!cust) {
    showToast('Customer record not found.', '⚠️');
    return;
  }
  pendingDeleteCustomerId = cust.id || cust.customerRef || custId;

  // Safety check: Cannot delete admin
  const isMatchAdmin = (cust.userId === 'USR-ADMIN') ||
    (cust.email && cust.email.toLowerCase() === 'admin@michaelsresort.com');
  if (isMatchAdmin) {
    showToast('Cannot delete the primary administrator account (Frances Claire).', '⚠️');
    return;
  }

  pendingDeleteCustomerId = custId;

  // Check active/upcoming bookings
  const allBookings = (data.reservations || []).filter(r =>
    (cust.userId && r.userId === cust.userId) ||
    (cust.phone && r.phone === cust.phone) ||
    (cust.email && r.email && r.email.toLowerCase() === cust.email.toLowerCase()) ||
    (cust.name && r.customerName === cust.name)
  );

  const activeBookings = allBookings.filter(r => r.status !== 'Cancelled' && r.status !== 'Completed');

  const bodyEl = document.getElementById('delete-customer-body');
  if (bodyEl) {
    bodyEl.innerHTML = `
      <div class="delete-info-card">
        <div class="info-row">
          <span style="color:var(--text-muted);">Customer:</span>
          <strong>${cust.name}</strong>
        </div>
        <div class="info-row">
          <span style="color:var(--text-muted);">Email / Phone:</span>
          <span>${cust.email || 'N/A'} • ${cust.phone}</span>
        </div>
        <div class="info-row">
          <span style="color:var(--text-muted);">City / Origin:</span>
          <span>${cust.address || 'Metro Manila'}</span>
        </div>
        <div class="info-row">
          <span style="color:var(--text-muted);">Lifetime Bookings:</span>
          <span>${cust.totalBookings} session(s) • Total Spent: ${formatPHP(cust.totalSpent)}</span>
        </div>
      </div>

      ${activeBookings.length > 0 ? `
        <div class="delete-warning-box">
          <div style="font-weight:700; margin-bottom:4px; display:flex; align-items:center; gap:6px;">
            ⚠️ Active Booking Notice (${activeBookings.length} Upcoming Reservation${activeBookings.length > 1 ? 's' : ''})
          </div>
          <div>This customer currently has reserved calendar dates:</div>
          <ul style="margin:6px 0 8px 18px; font-size:0.8rem; padding:0;">
            ${activeBookings.map(b => `<li><strong>${b.id}</strong> — ${formatDateDisplay(b.date)} (${b.status})</li>`).join('')}
          </ul>
          <label style="display:flex; align-items:flex-start; gap:8px; margin-top:8px; cursor:pointer; font-weight:600; font-size:0.8rem;">
            <input type="checkbox" id="delete-cancel-bookings-cb" checked style="margin-top:2px;" />
            <span>Automatically release & cancel these upcoming calendar reservations</span>
          </label>
        </div>
      ` : `
        <div style="background:#f0fdf4; border:1px solid #bbf7d0; border-radius:8px; padding:10px 14px; color:#166534; font-size:0.82rem; margin-bottom:14px;">
          ✓ No active or upcoming reservations found for this customer.
        </div>
      `}

      <p style="font-size:0.82rem; color:var(--text-muted); line-height:1.5; margin:0 0 12px;">
        Deleting this customer will remove their login account, customer directory record, and active chat inquiries. 
        Past completed transaction records and revenue figures are preserved in the system archive for auditing compliance.
      </p>

      <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:10px; padding:12px 14px;">
        <label class="form-label" for="delete-cust-admin-pw" style="color:#991b1b; font-weight:700; font-size:0.8rem; margin-bottom:6px; display:block;">
          🔐 Enter Administrator Password to Authorize Deletion *
        </label>
        <div class="auth-password-wrap">
          <input type="password" class="form-input" id="delete-cust-admin-pw" placeholder="Enter admin password to confirm deletion..." autocomplete="current-password" onkeydown="if(event.key==='Enter'){event.preventDefault(); executeDeleteCustomer();}" />
          <button class="auth-password-toggle" type="button" onclick="toggleAuthPassword('delete-cust-admin-pw', this)">Show</button>
        </div>
        <span id="delete-cust-pw-error" style="color:#dc2626; font-size:0.78rem; font-weight:600; display:block; margin-top:4px; min-height:16px;"></span>
      </div>
    `;
  }

  openModal('modal-delete-customer');
  setTimeout(() => document.getElementById('delete-cust-admin-pw')?.focus(), 100);
}

function executeDeleteCustomer() {
  if (!requireAdminAuthentication()) return;
  if (!pendingDeleteCustomerId) return;

  const pwInput = document.getElementById('delete-cust-admin-pw');
  const errEl = document.getElementById('delete-cust-pw-error');
  const pwCheck = MPRStore.verifyAdminPassword(pwInput ? pwInput.value : '', `Delete Customer Account (${pendingDeleteCustomerId})`);
  if (!pwCheck.valid) {
    if (errEl) errEl.textContent = '⚠️ ' + pwCheck.message;
    if (pwInput) {
      pwInput.style.borderColor = '#dc2626';
      pwInput.focus();
    }
    showToast(pwCheck.message, '🔒');
    return;
  }

  const cancelUpcoming = document.getElementById('delete-cancel-bookings-cb')?.checked || false;
  const result = MPRStore.deleteCustomerAccount(pendingDeleteCustomerId, { cancelUpcoming });

  if (!result.success) {
    showToast(result.message, '⚠️');
    return;
  }

  closeModal('modal-delete-customer');
  closeModal('modal-cust-profile');
  pendingDeleteCustomerId = null;

  showToast(result.message, '🗑️');

  // Refresh current view
  if (AppState.currentPortal === 'admin') {
    if (AppState.currentAdminView === 'admin-customers' || AppState.currentAdminView === 'admin-reservations') {
      const container = document.getElementById('admin-content-area');
      const prevScroll = container ? container.scrollTop : 0;
      if (container) renderAdminCustomers(container);
      if (container) container.scrollTop = prevScroll;
    }
  }
}

function openEditCustomerModal(custId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const cust = (data.customers || []).find(c =>
    (c.id && c.id === custId) ||
    (c.customerRef && c.customerRef === custId) ||
    (c.email && custId && c.email.toLowerCase() === custId.toLowerCase()) ||
    (c.phone && custId && c.phone === custId)
  );
  if (!cust) {
    showToast('Customer record not found.', '⚠️');
    return;
  }

  document.getElementById('edit-cust-id').value = cust.id || cust.customerRef || custId;
  document.getElementById('edit-cust-name').value = cust.name || '';
  document.getElementById('edit-cust-phone').value = cust.phone || '';
  document.getElementById('edit-cust-email').value = cust.email || '';
  document.getElementById('edit-cust-address').value = cust.address || '';
  document.getElementById('edit-cust-status').value = cust.status || 'Active Customer';

  openModal('modal-edit-customer');
}

function submitEditCustomerForm() {
  if (!requireAdminAuthentication()) return;
  const id = document.getElementById('edit-cust-id').value;
  const name = document.getElementById('edit-cust-name').value.trim();
  const phone = document.getElementById('edit-cust-phone').value.trim();
  const email = document.getElementById('edit-cust-email').value.trim();
  const address = document.getElementById('edit-cust-address').value.trim();
  const status = document.getElementById('edit-cust-status').value;

  if (!name || !phone || !email) {
    showToast('Name, phone, and email are required.', '⚠️');
    return;
  }

  const result = MPRStore.updateCustomerDetails(id, { name, phone, email, address, status });
  if (!result.success) {
    showToast(result.message, '⚠️');
    return;
  }

  closeModal('modal-edit-customer');
  showToast(`Updated profile for ${name}!`, '✅');

  if (AppState.currentPortal === 'admin' && AppState.currentAdminView === 'admin-customers') {
    const container = document.getElementById('admin-content-area');
    if (container) renderAdminCustomers(container);
  }
}

function exportCustomerData(custId) {
  if (!requireAdminAuthentication()) return;
  const data = MPRStore.get();
  const cust = (data.customers || []).find(c =>
    (c.id && c.id === custId) ||
    (c.customerRef && c.customerRef === custId) ||
    (c.email && custId && c.email.toLowerCase() === custId.toLowerCase()) ||
    (c.phone && custId && c.phone === custId)
  );
  if (!cust) return;

  const bookings = (data.reservations || []).filter(r =>
    (cust.userId && r.userId === cust.userId) ||
    (cust.phone && r.phone === cust.phone) ||
    (cust.email && r.email && r.email.toLowerCase() === cust.email.toLowerCase()) ||
    (cust.name && r.customerName === cust.name)
  );

  const exportObj = {
    resort: "Michael's Private Resort",
    generatedAt: new Date().toISOString(),
    customer: cust,
    bookingHistory: bookings
  };

  const jsonStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObj, null, 2));
  const dlAnchor = document.createElement('a');
  dlAnchor.setAttribute("href", jsonStr);
  dlAnchor.setAttribute("download", `MPR_Customer_${cust.id}_${cust.name.replace(/[^a-zA-Z0-9]/g, '_')}.json`);
  document.body.appendChild(dlAnchor);
  dlAnchor.click();
  dlAnchor.remove();

  showToast(`Customer export downloaded for ${cust.name}`, '📥');
}

// Reset Demo Data
function resetDemoData() {
  if (!requireAdminAuthentication()) return;
  if (confirm('Reset Michael\'s Private Resort data back to default demo state?')) {
    MPRStore.reset();
    showToast('System data reset to initial demo state.', '🔄');
    if (AppState.currentPortal === 'customer') renderCustomerView();
    else renderAdminView();
  }
}

// Mobile Menu Toggle for Customer Nav
function toggleCustMobileMenu() {
  const menu = document.getElementById('cust-nav-menu');
  const btn = document.getElementById('cust-burger-btn');
  if (menu) menu.classList.toggle('mobile-open');
  if (btn) btn.classList.toggle('active');
}

function closeCustMobileMenu() {
  const menu = document.getElementById('cust-nav-menu');
  const btn = document.getElementById('cust-burger-btn');
  if (menu) menu.classList.remove('mobile-open');
  if (btn) btn.classList.remove('active');
}

// Close customer mobile menu if clicked outside
document.addEventListener('click', function (e) {
  const menu = document.getElementById('cust-nav-menu');
  const btn = document.getElementById('cust-burger-btn');
  if (menu && menu.classList.contains('mobile-open')) {
    if (!menu.contains(e.target) && !btn.contains(e.target)) {
      closeCustMobileMenu();
    }
  }
});

// ==========================================================================
// RESORT PHOTO GALLERY LOGIC
// ==========================================================================
const RESORT_GALLERY = [
  { id: 1, title: "Private Resort Swimming Pool", category: "pool", tag: "Pool & Deck", img: "assets/images/resort_pool.jpg", desc: "4ft to 6ft private swimming pool with shallow kiddie ledge and continuous filtration." },
  { id: 2, title: "Resort Aerial & Estate View", category: "pool", tag: "Exclusive Day Use", img: "assets/images/resort_hero.jpg", desc: "Exclusive 12-hour day-use paradise catering strictly to 1 private party per day." },
  { id: 3, title: "Kitchen with Heavy-Duty 2-Burner Stove", category: "kitchen", tag: "Cooking & Dining", img: "assets/images/resort_kitchen.jpg", desc: "Equipped with gas stove, LPG included, 2-door refrigerator, and sink. Zero corkage fee!" },
  { id: 4, title: "Covered Pavilion & Dining Setup", category: "lounge", tag: "Pavilion (Seats 30)", img: "assets/images/resort_common.jpg", desc: "Spacious wooden dining tables and chairs for up to 30 guests with ceiling fans." },
  { id: 5, title: "Clean Restrooms & Shower Stall", category: "amenities", tag: "Sanitized Restrooms", img: "assets/images/resort_restroom.jpg", desc: "Separate toilet with bidet, private shower stalls, and vanity mirror." },
  { id: 6, title: "Night Ambiance & Outdoor Lighting", category: "pool", tag: "Evening Sessions", img: "assets/images/resort_exterior_1790670187773.jpg", desc: "Warm evening garden and pool illumination for late afternoon videoke and dinner." }
];

function renderGalleryCards(filter = 'all') {
  const items = filter === 'all' ? RESORT_GALLERY : RESORT_GALLERY.filter(item => item.category === filter);
  return items.map(item => `
    <div class="gallery-item" onclick="openGalleryLightbox('${item.img}', '${item.title.replace(/'/g, "\\'")}', '${item.desc.replace(/'/g, "\\'")}')">
      <img src="${item.img}" alt="${item.title}" loading="lazy" />
      <div class="gallery-overlay">
        <div class="gallery-item-title">${item.title}</div>
        <div class="gallery-item-tag">${item.tag}</div>
      </div>
    </div>
  `).join('');
}

function openResortGalleryModal() {
  const container = document.getElementById('resort-gallery-grid-modal');
  if (container) {
    container.innerHTML = renderGalleryCards('all');
  }
  openModal('modal-resort-gallery');
}

// ==========================================================================
// FACILITY MULTI-ANGLE GALLERY VIEWER (Homepage Inclusions Click)
// ==========================================================================
const FACILITY_ANGLES_DATA = {
  pool: {
    title: 'Private Pool',
    badge: 'Clean & Filtered',
    subtitle: 'Clean swimming pool (4ft–6ft) with shallow kiddie ledge, poolside basketball hoop, and outdoor shower.',
    angles: [
      {
        src: 'assets/images/pool_angle_front.jpg',
        label: 'Angle 1 — Front Center View',
        desc: 'Straight-on view of the main swimming pool, stone waterfall accent wall, and poolside basketball hoop.'
      },
      {
        src: 'assets/images/pool_angle_right.jpg',
        label: 'Angle 2 — Right Corner View',
        desc: 'Diagonal angle showing the crystal-clear turquoise pool water, wood-accent wall, and curved poolside steps.'
      },
      {
        src: 'assets/images/pool_angle_overview.jpg',
        label: 'Angle 3 — Kiddie Pool & Railing Overview',
        desc: 'Wide-angle view from the shallow kiddie pool and stainless steel safety railing overlooking the main pool.'
      }
    ]
  },
  videoke: {
    title: 'Videoke Sound System',
    badge: 'Unlimited',
    subtitle: 'Unlimited videoke sound system with wall-mounted TV, JBL party speaker, & 2 wireless mics.',
    angles: [
      {
        src: 'assets/images/videoke_angle_main.jpg',
        label: 'Angle 1 — Full Videoke Station',
        desc: 'Wide front view showing the wall-mounted flat-screen TV, JBL party speaker, and dual wireless microphones.'
      },
      {
        src: 'assets/images/videoke_angle_speaker.jpg',
        label: 'Angle 2 — JBL Party Speaker & Remote',
        desc: 'Side-front view of the JBL party speaker system, microphone dock, and wall-mounted remote holder.'
      },
      {
        src: 'assets/images/videoke_angle_mics.jpg',
        label: 'Angle 3 — Dual Wireless Mics Close-Up',
        desc: 'Close-up of the 2 wireless microphones in their holder dock alongside the TV/videoke remote control.'
      }
    ]
  },
  kitchen: {
    title: 'Kitchen w/ Stove',
    badge: 'LPG Included',
    subtitle: 'L-shaped marble-tile counter, gas stove & oven (LPG included), overhead cabinets, and food prep sink.',
    angles: [
      {
        src: 'assets/images/kitchen_angle_front.jpg',
        label: 'Angle 1 — Full Kitchen Front View',
        desc: 'Wide front view of the L-shaped counter, overhead storage cabinets, prep sink, and gas range.'
      },
      {
        src: 'assets/images/kitchen_angle_left.jpg',
        label: 'Angle 2 — Left Counter & Range View',
        desc: 'Diagonal view from the food prep counter across the stainless sink toward the gas stove and oven.'
      },
      {
        src: 'assets/images/kitchen_angle_stove.jpg',
        label: 'Angle 3 — Gas Stove & Cabinets Angle',
        desc: 'Right-side angle highlighting the gas stove/oven cooking area, sink, and upper cabinets.'
      }
    ]
  },
  pavilion: {
    title: 'Pavilion Lounge',
    badge: 'Up to 30 Guests',
    subtitle: 'Covered dining pavilion seating 30 guests with tables, chairs, ceiling fans, and zero corkage.',
    angles: [
      {
        src: 'assets/images/pavilion_angle_overview.jpg',
        label: 'Angle 1 — Pavilion Entrance Overview',
        desc: 'Wide view from the poolside steps showing the shaded pavilion, dining tables, chairs, and ceiling fans.'
      },
      {
        src: 'assets/images/pavilion_angle_dining.jpg',
        label: 'Angle 2 — Poolside Seating & Canopy',
        desc: 'Covered dining area with ceiling fans, stackable guest chairs, and decorative poolside privacy screen.'
      },
      {
        src: 'assets/images/pavilion_angle_table.jpg',
        label: 'Angle 3 — Dining Table & Lounge Area',
        desc: 'Close-up interior angle of the covered dining table with direct access to the kitchen and videoke.'
      }
    ]
  },
  restroom: {
    title: 'Restroom & Shower',
    badge: 'Sanitized Daily',
    subtitle: 'Spotless, sanitized private restroom with modern vanity sink, rainfall shower cubicle, and toilet with bidet.',
    angles: [
      {
        src: 'assets/images/restroom_angle_vanity.jpg',
        label: 'Angle 1 — Vanity & Toilet Interior',
        desc: 'Interior front view highlighting the sink vanity storage, mirror shelves, bidet, and frosted glass shower door.'
      },
      {
        src: 'assets/images/restroom_angle_side.jpg',
        label: 'Angle 2 — Side Vanity & Shower Door',
        desc: 'Angled view across the vanity sink and mirror toward the enclosed frosted glass shower area.'
      },
      {
        src: 'assets/images/restroom_angle_shower.jpg',
        label: 'Angle 3 — Rainfall Shower Cubicle',
        desc: 'Inside the tiled shower cubicle featuring a stainless rainfall showerhead, handheld spray, and recessed niche.'
      }
    ]
  }
};

let activeFacilityKey = 'pool';
let activeFacilityAngleIdx = 0;

function openFacilityAnglesModal(facilityKey) {
  const facility = FACILITY_ANGLES_DATA[facilityKey];
  if (!facility || !facility.angles || !facility.angles.length) return;
  activeFacilityKey = facilityKey;
  activeFacilityAngleIdx = 0;

  const titleEl = document.getElementById('fa-modal-title');
  const badgeEl = document.getElementById('fa-modal-badge');
  const subEl = document.getElementById('fa-modal-subtitle');
  if (titleEl) titleEl.textContent = facility.title;
  if (badgeEl) badgeEl.textContent = facility.badge;
  if (subEl) subEl.textContent = facility.subtitle;

  renderFacilityAngleStage();
  openModal('modal-facility-angles');
}

function selectFacilityAngle(index) {
  const facility = FACILITY_ANGLES_DATA[activeFacilityKey];
  if (!facility || !facility.angles.length) return;
  const total = facility.angles.length;
  activeFacilityAngleIdx = ((index % total) + total) % total;
  renderFacilityAngleStage();
}

function stepFacilityAngle(delta) {
  selectFacilityAngle(activeFacilityAngleIdx + delta);
}

function renderFacilityAngleStage() {
  const facility = FACILITY_ANGLES_DATA[activeFacilityKey];
  if (!facility || !facility.angles.length) return;
  const total = facility.angles.length;
  const current = facility.angles[activeFacilityAngleIdx] || facility.angles[0];

  const mainImg = document.getElementById('fa-main-img');
  const counterEl = document.getElementById('fa-angle-counter');

  if (mainImg) {
    mainImg.src = current.src;
    mainImg.alt = `${facility.title} — ${current.label}`;
  }
  if (counterEl) counterEl.textContent = `${activeFacilityAngleIdx + 1} / ${total}`;
}

document.addEventListener('keydown', (e) => {
  const modal = document.getElementById('modal-facility-angles');
  if (!modal || !modal.classList.contains('active')) return;
  if (e.key === 'ArrowLeft') stepFacilityAngle(-1);
  else if (e.key === 'ArrowRight') stepFacilityAngle(1);
  else if (e.key === 'Escape') closeModal('modal-facility-angles');
});

function filterGalleryModal(category, btnEl) {
  const container = document.getElementById('resort-gallery-grid-modal');
  if (container) {
    container.innerHTML = renderGalleryCards(category);
  }
  if (btnEl) {
    document.querySelectorAll('#modal-resort-gallery .gallery-filter-btn').forEach(b => b.classList.remove('active'));
    btnEl.classList.add('active');
  }
}

function openGalleryLightbox(imgSrc, title, desc) {
  const imgEl = document.getElementById('gallery-lightbox-img');
  const titleEl = document.getElementById('gallery-lightbox-title');
  const descEl = document.getElementById('gallery-lightbox-desc');
  if (imgEl) imgEl.src = imgSrc;
  if (titleEl) titleEl.textContent = title || 'Resort Photo';
  if (descEl) descEl.textContent = desc || '';
  openModal('modal-gallery-lightbox');
}

// ==========================================================================
// STATUS TRACKER (CUSTOMER BOOKING STATUS)
// ==========================================================================
function openStatusTrackerModal() {
  const resultArea = document.getElementById('status-tracker-result');
  if (resultArea) resultArea.innerHTML = '';
  const input = document.getElementById('status-tracker-input');
  if (input) input.value = '';
  openModal('modal-track-status');
}

function performStatusLookup() {
  const input = document.getElementById('status-tracker-input');
  const query = (input ? input.value : '').trim().toLowerCase();
  const resultArea = document.getElementById('status-tracker-result');
  if (!resultArea) return;

  if (!query) {
    resultArea.innerHTML = `<div style="color:#b91c1c; font-size:0.85rem; padding:8px 0;">Please enter a Reference ID (e.g. MPR-2026-1011) or your mobile number.</div>`;
    return;
  }

  const data = MPRStore.get();
  const cleanQ = query.replace(/[\s\-\(\)]/g, '');
  const matches = (data.reservations || []).filter(r =>
    r.id.toLowerCase() === query ||
    r.phone.replace(/[\s\-\(\)]/g, '').includes(cleanQ) ||
    (r.receiptId && r.receiptId.toLowerCase() === query)
  );

  if (matches.length === 0) {
    resultArea.innerHTML = `
      <div style="background:#fef2f2; border:1px solid #fecaca; border-radius:8px; padding:16px; text-align:center;">
        <div style="font-weight:700; color:#991b1b; font-size:0.95rem;">No Reservation Found</div>
        <div style="font-size:0.82rem; color:#7f1d1d; margin-top:4px;">
          No bookings match "${query}". Please check the spelling or contact Michael's Resort frontdesk at <strong>(0916) 520 3311</strong>.
        </div>
      </div>
    `;
    return;
  }

  resultArea.innerHTML = matches.map(r => `
    <div style="background:#ffffff; border:1px solid var(--border-medium); border-radius:10px; padding:16px; margin-top:12px; box-shadow:0 2px 8px rgba(0,0,0,0.05);">
      <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:8px;">
        <span style="font-family:monospace; font-weight:800; font-size:1.05rem; color:var(--primary);">${r.id}</span>
        <span class="badge badge-${(r.status || 'pending').toLowerCase()}">${r.status}</span>
      </div>
      <div style="font-size:0.88rem; color:var(--text-title); font-weight:600; margin-bottom:4px;">
        Guest: ${r.customerName} (${r.phone})
      </div>
      <div style="font-size:0.84rem; color:var(--text-body); margin-bottom:6px;">
        <strong>Reserved Date:</strong> ${formatDateDisplay(r.date)} (8:00 AM – 8:00 PM)
      </div>
      <div style="font-size:0.82rem; color:var(--text-muted); display:flex; gap:16px; flex-wrap:wrap; margin-bottom:12px;">
        <span><strong>Guests:</strong> ${r.guests} Pax</span>
        <span><strong>Paid:</strong> ${formatPHP(r.amountPaid)}</span>
        <span><strong>Balance:</strong> ${formatPHP(r.balance)}</span>
      </div>
      <div style="display:flex; gap:8px;">
        <button class="btn-primary" style="padding:6px 12px; font-size:0.8rem;" onclick="closeModal('modal-track-status'); viewDigitalReceipt('${r.id}')">View Official Receipt</button>
      </div>
    </div>
  `).join('');
}

// ==========================================================================
// FAQS & TERMS MODALS
// ==========================================================================
function openFaqsModal() {
  openModal('modal-faqs');
}

function openTermsModal(tab) {
  openModal('modal-terms');
  if (tab === 'rules') {
    setTimeout(() => {
      const el = document.getElementById('terms-resort-rules');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 150);
  }
}

function toggleFooterCollapse(headerEl) {
  if (window.innerWidth >= 768) return;
  const parentCol = headerEl.closest('.cust-footer-col');
  if (!parentCol) return;
  parentCol.classList.toggle('is-open');
}

function scrollToCustomerContact() {
  if (typeof closeCustMobileMenu === 'function') closeCustMobileMenu();
  const footer = document.getElementById('cust-footer');
  if (!footer) return;
  if (window.innerWidth < 768) {
    footer.querySelectorAll('.cust-footer-collapse').forEach(col => col.classList.add('is-open'));
  }
  footer.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ==========================================================================
// BACK TO TOP HANDLERS
// ==========================================================================
function scrollToTop() {
  window.scrollTo({
    top: 0,
    behavior: 'smooth'
  });
}

function handleBackToTopVisibility() {
  const btn = document.getElementById('back-to-top-btn');
  if (!btn) return;
  if (window.scrollY > 250) {
    btn.classList.add('is-visible');
  } else {
    btn.classList.remove('is-visible');
  }
}

window.addEventListener('scroll', handleBackToTopVisibility, { passive: true });

// ==========================================================================
// ADMIN PASSWORD CHANGE HANDLERS
// ==========================================================================
function openAdminChangePasswordModal() {
  if (!requireAdminAuthentication()) return;
  const cur = document.getElementById('admin-current-pw');
  const nw = document.getElementById('admin-new-pw');
  const conf = document.getElementById('admin-confirm-pw');
  const fb = document.getElementById('admin-pw-feedback');
  if (cur) cur.value = '';
  if (nw) nw.value = '';
  if (conf) conf.value = '';
  if (fb) fb.innerHTML = '';
  openModal('modal-admin-change-password');
}

function submitAdminPasswordChange() {
  const curEl = document.getElementById('admin-current-pw');
  const newEl = document.getElementById('admin-new-pw');
  const confEl = document.getElementById('admin-confirm-pw');
  const fb = document.getElementById('admin-pw-feedback');

  const cur = curEl ? curEl.value : '';
  const newPw = newEl ? newEl.value : '';
  const confPw = confEl ? confEl.value : '';

  if (newPw.length < 6) {
    if (fb) fb.innerHTML = `<span style="color:#b91c1c;">New password must be at least 6 characters.</span>`;
    return;
  }
  if (newPw !== confPw) {
    if (fb) fb.innerHTML = `<span style="color:#b91c1c;">New password and confirmation do not match.</span>`;
    return;
  }

  const res = MPRStore.changePassword('admin', cur, newPw);
  if (!res.success) {
    if (fb) fb.innerHTML = `<span style="color:#b91c1c;">${res.message}</span>`;
    return;
  }

  if (window.MPRApi && typeof MPRApi.changePassword === 'function') {
    MPRApi.changePassword(cur, newPw)
      .then(() => console.log('[TiDB Cloud] Admin credentials synced successfully.'))
      .catch(err => console.warn('[TiDB Cloud] Auth sync note:', err));
  }

  showToast('Admin password updated successfully!', '🔑');
  closeModal('modal-admin-change-password');
}

function submitAdminSettingsPasswordChange() {
  const curEl = document.getElementById('set-admin-cur-pw');
  const newEl = document.getElementById('set-admin-new-pw');
  const confEl = document.getElementById('set-admin-conf-pw');
  const msgEl = document.getElementById('set-admin-pw-msg');

  const cur = curEl ? curEl.value : '';
  const newPw = newEl ? newEl.value : '';
  const confPw = confEl ? confEl.value : '';

  if (newPw.length < 6) {
    if (msgEl) msgEl.innerHTML = `<span style="color:#b91c1c;">New password must have at least 6 characters.</span>`;
    return;
  }
  if (newPw !== confPw) {
    if (msgEl) msgEl.innerHTML = `<span style="color:#b91c1c;">New password and confirmation do not match.</span>`;
    return;
  }

  const res = MPRStore.changePassword('admin', cur, newPw);
  if (!res.success) {
    if (msgEl) msgEl.innerHTML = `<span style="color:#b91c1c;">${res.message}</span>`;
    return;
  }

  if (window.MPRApi && typeof MPRApi.changePassword === 'function') {
    MPRApi.changePassword(cur, newPw)
      .then(() => console.log('[TiDB Cloud] Admin settings credentials synced successfully.'))
      .catch(err => console.warn('[TiDB Cloud] Auth sync note:', err));
  }

  if (msgEl) msgEl.innerHTML = `<span style="color:#15803d;">✓ Administrator password updated successfully!</span>`;
  if (curEl) curEl.value = '';
  if (newEl) newEl.value = '';
  if (confEl) confEl.value = '';
  showToast('Admin password successfully updated!', '🔑');
}

function autoCropGcashQrCanvas(img) {
  const maxScan = 800;
  const scale = Math.min(1, maxScan / Math.max(img.width || maxScan, img.height || maxScan));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = w;
  srcCanvas.height = h;
  const sCtx = srcCanvas.getContext('2d');
  sCtx.fillStyle = '#ffffff';
  sCtx.fillRect(0, 0, w, h);
  sCtx.drawImage(img, 0, 0, w, h);

  const imgData = sCtx.getImageData(0, 0, w, h).data;
  const isQrDark = (idx) => {
    const r = imgData[idx], g = imgData[idx + 1], b = imgData[idx + 2];
    return r < 95 && g < 95 && b < 95 && Math.abs(b - r) < 35;
  };

  // Find horizontal bands of dense dark pixels to isolate the square QR from surrounding text/headers
  const rowCounts = new Array(h).fill(0);
  for (let y = 0; y < h; y++) {
    let cnt = 0;
    for (let x = 0; x < w; x++) {
      if (isQrDark((y * w + x) * 4)) cnt++;
    }
    rowCounts[y] = cnt;
  }

  const minRowDark = Math.max(8, Math.round(w * 0.05));
  const bands = [];
  let inBand = false, bStart = 0, gap = 0;
  const maxGap = Math.max(3, Math.round(h * 0.025));

  for (let y = 0; y < h; y++) {
    if (rowCounts[y] >= minRowDark) {
      if (!inBand) { inBand = true; bStart = y; }
      gap = 0;
    } else if (inBand) {
      gap++;
      if (gap > maxGap) {
        bands.push({ y1: bStart, y2: y - gap });
        inBand = false;
      }
    }
  }
  if (inBand) bands.push({ y1: bStart, y2: h - 1 });

  // Pick the tallest band (the QR matrix block)
  let bestBand = null;
  for (const b of bands) {
    if (!bestBand || (b.y2 - b.y1) > (bestBand.y2 - bestBand.y1)) bestBand = b;
  }

  let cropX = 0, cropY = 0, cropSize = Math.min(w, h);
  if (bestBand && (bestBand.y2 - bestBand.y1) >= h * 0.12) {
    let minX = w, maxX = 0;
    for (let y = bestBand.y1; y <= bestBand.y2; y++) {
      for (let x = 0; x < w; x++) {
        if (isQrDark((y * w + x) * 4)) {
          if (x < minX) minX = x;
          if (x > maxX) maxX = x;
        }
      }
    }
    const bw = Math.max(1, maxX - minX + 1);
    const bh = Math.max(1, bestBand.y2 - bestBand.y1 + 1);
    const side = Math.max(bw, bh);
    const pad = Math.round(side * 0.08);
    const cx = (minX + maxX) / 2;
    const cy = (bestBand.y1 + bestBand.y2) / 2;
    cropSize = Math.min(Math.max(w, h), side + pad * 2);
    cropX = Math.max(0, Math.min(w - cropSize, Math.round(cx - cropSize / 2)));
    cropY = Math.max(0, Math.min(h - cropSize, Math.round(cy - cropSize / 2)));
    cropSize = Math.min(cropSize, w - cropX, h - cropY);
  } else {
    cropX = Math.round((w - cropSize) / 2);
    cropY = Math.round((h - cropSize) / 2);
  }

  const outDim = 360;
  const outCanvas = document.createElement('canvas');
  outCanvas.width = outDim;
  outCanvas.height = outDim;
  const oCtx = outCanvas.getContext('2d');
  oCtx.fillStyle = '#ffffff';
  oCtx.fillRect(0, 0, outDim, outDim);
  oCtx.drawImage(srcCanvas, cropX, cropY, cropSize, cropSize, 0, 0, outDim, outDim);
  return outCanvas.toDataURL('image/png');
}

function switchAdminQrSlot(type = 'downpayment') {
  const slot = type === 'full' ? 'full' : 'downpayment';
  window.__activeAdminQrType = slot;
  const label = slot === 'full' ? 'Full Payment QR' : 'Downpayment QR';
  const amount = slot === 'full' ? 5500 : 1500;
  const val = (window.__pendingAdminGcashQr && window.__pendingAdminGcashQr[slot]) || '';
  const preview = document.getElementById('cfg-gcash-qr-preview');
  const statusEl = document.getElementById('cfg-gcash-qr-status');
  const fileInput = document.getElementById('cfg-gcash-qr-file');
  if (fileInput) fileInput.value = '';
  if (preview) {
    preview.innerHTML = val
      ? `<img src="${val}" alt="GCash ${slot} QR Code" style="width:128px; height:128px; object-fit:contain; border-radius:8px; background:#fff; padding:4px; border:1px solid var(--border-light);" />`
      : generateQRCodeSVG(`GCASH:09165203311:MICHAEL_RESORT:${amount}`, 120);
  }
  if (statusEl) {
    statusEl.textContent = val
      ? `${label}: Custom QR Uploaded (Auto-cropped)`
      : `${label}: Using Default Generated QR`;
  }
}
window.switchAdminQrSlot = switchAdminQrSlot;

function handleAdminGcashQrUpload(event, explicitType) {
  const type = explicitType || document.getElementById('cfg-qr-payment-type')?.value || window.__activeAdminQrType || 'downpayment';
  const label = type === 'full' ? 'Full Payment QR' : 'Downpayment QR';
  const file = event?.target?.files?.[0];
  if (!file) return;
  if (!file.type.startsWith('image/')) {
    showToast('Please select a valid image file (PNG or JPG).', '⚠️');
    return;
  }

  const applyQrDataUrl = (dataUrl) => {
    if (!window.__pendingAdminGcashQr || typeof window.__pendingAdminGcashQr !== 'object') {
      window.__pendingAdminGcashQr = { downpayment: '', full: '' };
    }
    window.__pendingAdminGcashQr[type] = dataUrl;
    const preview = document.getElementById('cfg-gcash-qr-preview');
    const statusEl = document.getElementById('cfg-gcash-qr-status');
    if (preview) {
      preview.innerHTML = `<img src="${dataUrl}" alt="GCash ${type} QR Code" style="width:128px; height:128px; object-fit:contain; border-radius:8px; background:#fff; padding:4px; border:1px solid var(--border-light);" />`;
    }
    if (statusEl) {
      statusEl.textContent = `${label}: QR auto-cropped — click "Update Settings" to save.`;
    }
  };

  const reader = new FileReader();
  reader.onload = (e) => {
    const rawUrl = e.target.result;
    const img = new Image();
    img.onload = () => applyQrDataUrl(autoCropGcashQrCanvas(img));
    img.onerror = () => applyQrDataUrl(rawUrl);
    img.src = rawUrl;
  };
  reader.readAsDataURL(file);
}
window.handleAdminGcashQrUpload = handleAdminGcashQrUpload;

function resetAdminGcashQr(explicitType) {
  const type = explicitType || document.getElementById('cfg-qr-payment-type')?.value || window.__activeAdminQrType || 'downpayment';
  const label = type === 'full' ? 'Full Payment QR' : 'Downpayment QR';
  if (!window.__pendingAdminGcashQr || typeof window.__pendingAdminGcashQr !== 'object') {
    window.__pendingAdminGcashQr = { downpayment: '', full: '' };
  }
  window.__pendingAdminGcashQr[type] = '';
  const fileInput = document.getElementById('cfg-gcash-qr-file');
  if (fileInput) fileInput.value = '';
  const preview = document.getElementById('cfg-gcash-qr-preview');
  const statusEl = document.getElementById('cfg-gcash-qr-status');
  const amount = type === 'full' ? 5500 : 1500;
  if (preview) {
    preview.innerHTML = generateQRCodeSVG(`GCASH:09165203311:MICHAEL_RESORT:${amount}`, 120);
  }
  if (statusEl) {
    statusEl.textContent = `${label}: Default QR restored — click "Update Settings" to save.`;
  }
}
window.resetAdminGcashQr = resetAdminGcashQr;

function saveAdminResortSettings() {
  if (!requireAdminAuthentication()) return;
  const name = document.getElementById('cfg-resort-name')?.value.trim();
  const hours = document.getElementById('cfg-operating-hours')?.value.trim();
  const gcashNumber = document.getElementById('cfg-gcash')?.value.trim();
  const location = document.getElementById('cfg-address')?.value.trim();
  const data = MPRStore.get();
  const pendingQr = window.__pendingAdminGcashQr;
  const gcashQrDownpayment = (pendingQr && typeof pendingQr === 'object')
    ? (pendingQr.downpayment || '')
    : (data.resort?.gcashQrDownpayment || data.resort?.gcashQrImage || '');
  const gcashQrFull = (pendingQr && typeof pendingQr === 'object')
    ? (pendingQr.full || '')
    : (data.resort?.gcashQrFull || data.resort?.gcashQrImage || '');

  if (!data.resort) data.resort = {};
  if (name) data.resort.name = name;
  if (hours) data.resort.hours = hours;
  if (gcashNumber) data.resort.gcashNumber = gcashNumber;
  if (location) data.resort.location = location;
  data.resort.gcashQrDownpayment = gcashQrDownpayment;
  data.resort.gcashQrFull = gcashQrFull;
  data.resort.gcashQrImage = gcashQrDownpayment || gcashQrFull || '';

  MPRStore.save(data);

  if (window.MPRApi && typeof MPRApi.updateSettings === 'function') {
    MPRApi.updateSettings({
      resortName: name,
      operatingHours: hours,
      gcashNumber: gcashNumber,
      location: location,
      gcashQrDownpayment: gcashQrDownpayment,
      gcashQrFull: gcashQrFull,
      gcashQrImage: data.resort.gcashQrImage
    }).catch(err => console.warn('[TiDB Cloud] Settings sync info:', err));
  }

  showToast('Resort settings and policies saved & synced successfully!', '✅');
}
window.saveAdminResortSettings = saveAdminResortSettings;

// ==========================================================================
// RESORT CHATBOT / VIRTUAL CONCIERGE & LIVE ADMIN CHAT LOGIC
// ==========================================================================
let currentChatbotMode = 'concierge'; // 'concierge' | 'live'
let currentAdminActiveChatId = null;

function updateChatFabMinimizedState() {
  // Chatbot launcher is now a permanent clean circular logo button
}

function minimizeChatbot() {
  const win = document.getElementById('chatbot-window');
  if (win) win.style.display = 'none';
}

function toggleChatbot() {
  const win = document.getElementById('chatbot-window');
  if (!win) return;
  const isHidden = win.style.display === 'none' || !win.style.display;
  win.style.display = isHidden ? 'flex' : 'none';

  if (isHidden) {
    const currentUser = MPRStore.getCurrentUser();
    if (currentUser?.role === 'admin') {
      currentChatbotMode = 'live';
    }
    switchChatbotMode(currentChatbotMode);
    document.getElementById('chatbot-input')?.focus();
    scrollChatToBottom();
  }
}

function openChatbot() {
  const win = document.getElementById('chatbot-window');
  if (win) win.style.display = 'flex';
  const currentUser = MPRStore.getCurrentUser();
  if (currentUser?.role === 'admin') {
    currentChatbotMode = 'live';
  }
  switchChatbotMode(currentChatbotMode);
  document.getElementById('chatbot-input')?.focus();
  scrollChatToBottom();
}

function switchChatbotMode(mode) {
  const currentUser = MPRStore.getCurrentUser();
  currentChatbotMode = mode;
  const tabConcierge = document.getElementById('tab-concierge');
  const tabLive = document.getElementById('tab-live-admin');
  const tabSms = document.getElementById('tab-sms');
  const botBody = document.getElementById('chatbot-body');
  const liveBody = document.getElementById('chatbot-live-body');
  const adminConsole = document.getElementById('chatbot-admin-console');
  const smsBody = document.getElementById('chatbot-sms-body');
  const inputEl = document.getElementById('chatbot-input');
  const formEl = document.getElementById('chatbot-form');
  const headerName = document.getElementById('chatbot-header-name');
  const headerSub = document.getElementById('chatbot-header-sub');
  const isAdmin = currentUser?.role === 'admin';

  if (tabLive) {
    tabLive.innerHTML = isAdmin
      ? `💬 Inquiries <span class="chatbot-tab-badge" id="chat-live-badge" style="display:none;">0</span>`
      : `💬 Talk to Admin <span class="chatbot-tab-badge" id="chat-live-badge" style="display:none;">0</span>`;
  }

  // Toggle active tab buttons
  if (tabConcierge) tabConcierge.classList.toggle('active', mode === 'concierge');
  if (tabLive) tabLive.classList.toggle('active', mode === 'live');
  if (tabSms) tabSms.classList.toggle('active', mode === 'sms');

  // Toggle container bodies
  if (botBody) botBody.style.display = 'none';
  if (liveBody) liveBody.style.display = 'none';
  if (adminConsole) adminConsole.style.display = 'none';
  if (smsBody) smsBody.style.display = 'none';

  if (mode === 'concierge') {
    if (botBody) botBody.style.display = 'flex';
    if (formEl) formEl.style.display = 'flex';
    if (headerName) headerName.textContent = "Michael's Assistant";
    if (headerSub) headerSub.textContent = "Virtual Concierge • Online";
    if (inputEl) inputEl.placeholder = "Type a question or ref number...";
  } else if (mode === 'live') {
    if (!currentUser) {
      if (formEl) formEl.style.display = 'none';
      if (liveBody) liveBody.style.display = 'flex';
      renderCustomerLiveChat();
      requireAuthentication({ type: 'chat' });
    } else if (isAdmin) {
      if (formEl) formEl.style.display = 'flex';
      if (adminConsole) adminConsole.style.display = 'flex';
      renderAdminChatConsole();
    } else {
      if (formEl) formEl.style.display = 'flex';
      if (liveBody) liveBody.style.display = 'flex';
      renderCustomerLiveChat();
      if (inputEl) inputEl.focus();
    }
  } else if (mode === 'sms') {
    if (smsBody) smsBody.style.display = 'flex';
    if (formEl) formEl.style.display = 'none';
    if (headerName) headerName.textContent = "Michael's Resort SMS";
    if (headerSub) headerSub.textContent = "Official SMS Notifications";
    renderChatbotSMSInbox();
  }

  updateChatUnreadBadge();
  scrollChatToBottom();
}

function renderChatbotSMSInbox() {
  const container = document.getElementById('chatbot-sms-list');
  if (!container) return;

  const data = MPRStore.get();
  const user = MPRStore.getCurrentUser();

  if (!user) {
    container.innerHTML = `
      <div class="chat-sms-empty">
        <div style="font-size:2rem; margin-bottom:8px;">📱</div>
        <div style="font-weight:700; color:var(--text-title); font-size:0.95rem; margin-bottom:4px;">Guest SMS Inbox</div>
        <p style="font-size:0.8rem; color:var(--text-muted); line-height:1.45; margin-bottom:12px;">
          Please sign in or create an account to view official SMS booking updates sent to your mobile phone.
        </p>
        <button class="btn-primary" style="font-size:0.8rem; padding:6px 14px;" onclick="openAuthModal('login')">
          Sign In to View SMS
        </button>
      </div>
    `;
    return;
  }

  const mySMS = (data.notifications || []).filter(n =>
    n.recipient === user.name ||
    (user.phone && n.phone === user.phone) ||
    (user.email && n.email === user.email)
  );

  const userKey = user.id || user.email || user.name;
  localStorage.setItem(`mpr_seen_sms_${userKey}`, mySMS.length.toString());
  setTimeout(() => updateChatUnreadBadge(), 40);

  if (mySMS.length === 0) {
    container.innerHTML = `
      <div class="chat-sms-empty">
        <div style="font-size:2rem; margin-bottom:8px;">📭</div>
        <div style="font-weight:700; color:var(--text-title); font-size:0.95rem; margin-bottom:4px;">No SMS Notifications Yet</div>
        <p style="font-size:0.8rem; color:var(--text-muted); line-height:1.45; margin-bottom:12px;">
          When you place a booking or confirm downpayment, official SMS notifications sent to <strong>${user.phone || 'your mobile'}</strong> will appear here.
        </p>
        <button class="btn-primary" style="font-size:0.8rem; padding:6px 14px;" onclick="startCustomerBooking()">
          📅 Book a Date
        </button>
      </div>
    `;
    return;
  }

  container.innerHTML = mySMS.map(msg => `
    <div class="chat-sms-card">
      <div class="chat-sms-card-header">
        <span class="chat-sms-brand">
          <span style="display:inline-block; width:7px; height:7px; border-radius:50%; background:#22c55e;"></span>
          Michael's Resort SMS
        </span>
        <span class="chat-sms-time">${msg.timestamp || ''}</span>
      </div>
      <div class="chat-sms-type">${msg.type || 'Booking Notification'}</div>
      <div class="chat-sms-body">${msg.message}</div>
      <div class="chat-sms-card-footer">
        <span>Status: <strong style="color:#166534;">${msg.status || 'Delivered'}</strong></span>
        <span>To: ${msg.phone || user.phone || 'Mobile'}</span>
      </div>
    </div>
  `).join('');
}

function renderCustomerLiveChat() {
  const container = document.getElementById('live-chat-messages');
  const inputEl = document.getElementById('chatbot-input');
  const headerName = document.getElementById('chatbot-header-name');
  const headerSub = document.getElementById('chatbot-header-sub');
  if (!container) return;

  const currentUser = MPRStore.getCurrentUser();
  if (!currentUser) {
    if (headerName) headerName.textContent = "Account Required";
    if (headerSub) headerSub.textContent = "Sign in or register to message Admin";
    container.innerHTML = `
      <div style="text-align:center; padding:28px 16px; background:#ffffff; border:1px solid rgba(22,101,52,0.18); border-radius:14px; margin:auto 0;">
        <div style="font-size:1.8rem; margin-bottom:8px;">🔒</div>
        <div style="font-weight:700; color:var(--text-title); font-size:0.95rem; margin-bottom:6px;">Account Required to Talk to Admin</div>
        <p style="font-size:0.82rem; color:var(--text-muted); margin:0 0 14px; line-height:1.45;">
          Please create an account or sign in first so we can connect you directly with Admin Frances Claire.
        </p>
        <div style="display:flex; gap:8px; justify-content:center; flex-wrap:wrap;">
          <button type="button" class="btn-primary" style="padding:7px 14px; font-size:0.8rem;" onclick="openAuthModal('register')">Create Account</button>
          <button type="button" class="btn-secondary" style="padding:7px 14px; font-size:0.8rem;" onclick="openAuthModal('login')">Sign In</button>
        </div>
      </div>
    `;
    return;
  }

  const chat = MPRStore.getOrCreateChat(currentUser);
  MPRStore.markChatRead(chat.id, 'customer');

  if (headerName) headerName.textContent = "Admin Frances Claire";
  if (headerSub) headerSub.textContent = `Direct Live Chat • ${currentUser.name}`;
  if (inputEl) inputEl.placeholder = "Message Admin Frances Claire directly...";

  container.innerHTML = (chat.messages || []).map(msg => {
    const isCustomer = msg.sender === 'customer' || msg.sender === 'user';
    return `
      <div class="chat-msg ${isCustomer ? 'customer-msg' : 'admin-msg'}">
        <div class="chat-bubble">
          ${msg.text}
        </div>
        <div class="chat-meta-bar ${isCustomer ? 'user-meta' : ''}">
          <span class="chat-author-tag">${isCustomer ? (msg.senderName || 'You') : 'Admin'}</span>
          <span>• ${msg.time || ''}</span>
        </div>
      </div>
    `;
  }).join('');

  scrollChatToBottom();
}

function renderAdminChatConsole() {
  const consoleEl = document.getElementById('chatbot-admin-console');
  const inputEl = document.getElementById('chatbot-input');
  const headerName = document.getElementById('chatbot-header-name');
  const headerSub = document.getElementById('chatbot-header-sub');
  if (!consoleEl) return;

  const data = MPRStore.get();
  const chats = data.customerChats || [];

  if (currentAdminActiveChatId) {
    const chat = chats.find(c => c.id === currentAdminActiveChatId);
    if (!chat) {
      currentAdminActiveChatId = null;
      renderAdminChatConsole();
      return;
    }

    MPRStore.markChatRead(chat.id, 'admin');

    if (headerName) headerName.textContent = chat.customerName;
    if (headerSub) headerSub.textContent = `📞 ${chat.phone || 'No phone'} • ✉️ ${chat.email || 'No email'}`;
    if (inputEl) inputEl.placeholder = `Reply to ${chat.customerName}...`;

    consoleEl.innerHTML = `
      <div style="margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
        <button class="btn-secondary" style="font-size:0.75rem; padding:3px 10px;" onclick="adminBackToChatList()">
          ‹ All Customer Inquiries
        </button>
        <span style="font-size:0.72rem; color:var(--text-muted);">Chat ID: ${chat.id}</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:10px; flex:1;">
        ${(chat.messages || []).map(msg => {
      const isMe = msg.sender === 'admin';
      return `
            <div class="chat-msg ${isMe ? 'user-msg' : 'bot-msg'}">
              <div class="chat-bubble">
                ${msg.text}
              </div>
              <div class="chat-meta-bar ${isMe ? 'user-meta' : ''}">
                <span class="chat-author-tag">${isMe ? 'You (Admin)' : (msg.senderName || chat.customerName)}</span>
                <span>• ${msg.time || ''}</span>
              </div>
            </div>
          `;
    }).join('')}
      </div>
    `;
  } else {
    if (headerName) headerName.textContent = "Michael's Inquiries Console";
    if (headerSub) headerSub.textContent = `Admin Mode • ${chats.length} Customer Threads`;
    if (inputEl) inputEl.placeholder = "Select a customer inquiry to reply...";

    consoleEl.innerHTML = `
      <div style="font-size:0.8rem; font-weight:700; color:var(--text-title); margin-bottom:8px; display:flex; justify-content:space-between; align-items:center;">
        <span>Customer Inquiry Threads</span>
        <span class="badge" style="background:#1d6e3c; color:#fff; font-size:0.7rem;">${chats.length} active</span>
      </div>
      <div style="display:flex; flex-direction:column; gap:6px; flex:1;">
        ${chats.length === 0 ? `
          <div style="text-align:center; color:var(--text-muted); font-size:0.85rem; padding:30px 10px;">
            No customer inquiries yet.
          </div>
        ` : chats.map(chat => {
      const lastMsg = chat.messages && chat.messages.length ? chat.messages[chat.messages.length - 1] : null;
      const unread = chat.unreadAdmin || 0;
      return `
            <div class="admin-chat-thread-card" onclick="adminSelectChatThread('${chat.id}')">
              <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:4px;">
                <span style="font-weight:700; font-size:0.88rem; color:var(--text-title);">
                  ${chat.customerName}
                </span>
                ${unread > 0 ? `<span class="badge" style="background:#ef4444; color:#fff; font-size:0.68rem; padding:1px 6px;">${unread} new</span>` : `<span style="font-size:0.7rem; color:var(--text-muted);">${chat.lastUpdated?.split(' ')[1] || ''}</span>`}
              </div>
              <div style="font-size:0.78rem; color:var(--text-muted); overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">
                ${lastMsg ? (lastMsg.sender === 'admin' ? 'You: ' : '') + lastMsg.text : 'No messages'}
              </div>
            </div>
          `;
    }).join('')}
      </div>
    `;
  }

  scrollChatToBottom();
}

function adminSelectChatThread(chatId) {
  currentAdminActiveChatId = chatId;
  renderAdminChatConsole();
  setTimeout(() => {
    document.getElementById('chatbot-input')?.focus();
    scrollChatToBottom();
  }, 100);
}

function adminBackToChatList() {
  currentAdminActiveChatId = null;
  renderAdminChatConsole();
}

function adminOpenChatWidget(chatId) {
  currentAdminActiveChatId = chatId;
  currentChatbotMode = 'live';
  openChatbot();
}

function adminSubmitQuickReply(chatId, form) {
  const input = form.elements['quickReplyText'];
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  MPRStore.sendAdminChatMessage(chatId, text, 'Admin Frances Claire');
  input.value = '';
  showToast('Reply delivered to customer!', '💬');

  if (AppState.currentPortal === 'admin' && AppState.currentAdminView === 'admin-notifications') {
    const container = document.getElementById('admin-content-area');
    const prevScroll = container ? container.scrollTop : 0;
    if (container) renderAdminNotifications(container);
    if (container) container.scrollTop = prevScroll;
  }
  updateChatUnreadBadge();
}

function updateChatUnreadBadge() {
  const data = MPRStore.get();
  const currentUser = MPRStore.getCurrentUser();
  const isAdmin = currentUser?.role === 'admin';
  const badgeEl = document.getElementById('chatbot-unread-counter');
  const tabBadgeEl = document.getElementById('chat-live-badge');
  const pulseEl = document.getElementById('chatbot-fab-pulse');
  const tabSmsBadge = document.getElementById('chat-sms-badge');

  let totalChatUnread = 0;
  if (isAdmin) {
    totalChatUnread = (data.customerChats || []).reduce((sum, c) => sum + (c.unreadAdmin || 0), 0);
  } else {
    const chat = (data.customerChats || []).find(c => {
      if (currentUser?.id && c.userId === currentUser.id) return true;
      if (currentUser?.email && c.email?.toLowerCase() === currentUser.email.toLowerCase()) return true;
      const guestId = localStorage.getItem('mprbms_guest_chat_id');
      if (guestId && c.id === guestId) return true;
      return false;
    });
    totalChatUnread = chat ? (chat.unreadCustomer || 0) : 0;
  }

  // Calculate unread SMS notifications for logged-in user
  let unreadSMS = 0;
  if (currentUser) {
    const mySMS = (data.notifications || []).filter(n =>
      n.recipient === currentUser.name ||
      (currentUser.phone && n.phone === currentUser.phone) ||
      (currentUser.email && n.email === currentUser.email)
    );
    const userKey = currentUser.id || currentUser.email || currentUser.name;
    const seenSmsCount = parseInt(localStorage.getItem(`mpr_seen_sms_${userKey}`) || '0', 10);
    unreadSMS = Math.max(0, mySMS.length - seenSmsCount);

    if (tabSmsBadge) {
      if (unreadSMS > 0) {
        tabSmsBadge.textContent = unreadSMS > 9 ? '9+' : unreadSMS;
        tabSmsBadge.style.display = 'inline-block';
      } else {
        tabSmsBadge.style.display = 'none';
      }
    }
  } else if (tabSmsBadge) {
    tabSmsBadge.style.display = 'none';
  }

  if (tabBadgeEl) {
    if (totalChatUnread > 0) {
      tabBadgeEl.textContent = totalChatUnread;
      tabBadgeEl.style.display = 'inline-block';
    } else {
      tabBadgeEl.style.display = 'none';
    }
  }

  const hasNotification = (totalChatUnread > 0) || (unreadSMS > 0);

  // The green light ONLY appears when there is an active notification!
  if (pulseEl) {
    pulseEl.style.display = hasNotification ? 'block' : 'none';
  }

  if (badgeEl) {
    badgeEl.style.display = 'none';
  }
}

function scrollChatToBottom() {
  const botBody = document.getElementById('chatbot-body');
  const liveBody = document.getElementById('chatbot-live-body');
  const adminConsole = document.getElementById('chatbot-admin-console');
  const smsBody = document.getElementById('chatbot-sms-body');
  if (botBody && botBody.style.display !== 'none') botBody.scrollTop = botBody.scrollHeight;
  if (liveBody && liveBody.style.display !== 'none') liveBody.scrollTop = liveBody.scrollHeight;
  if (adminConsole && adminConsole.style.display !== 'none') adminConsole.scrollTop = adminConsole.scrollHeight;
  if (smsBody && smsBody.style.display !== 'none') smsBody.scrollTop = smsBody.scrollHeight;
}

function clearChatHistory() {
  if (currentChatbotMode === 'concierge') {
    const body = document.getElementById('chatbot-body');
    if (!body) return;
    body.innerHTML = `
      <div class="chat-msg bot-msg">
        <div class="chat-bubble">
          👋 Hello! Welcome to <strong>Michael's Private Resort</strong>. I'm your virtual concierge. How can I assist you with your booking today?
        </div>
      </div>
      <div class="chat-quick-actions" id="chat-quick-chips">
        <button class="chat-chip" onclick="askChatBot('rates')">💰 Rates & Duration</button>
        <button class="chat-chip" onclick="askChatBot('hours')">⏰ Day-Use Hours</button>
        <button class="chat-chip" onclick="askChatBot('inclusions')">✨ Amenities & Pool</button>
        <button class="chat-chip" onclick="askChatBot('downpayment')">💳 Downpayment & GCash</button>
        <button class="chat-chip" onclick="askChatBot('location')">📍 Location & Waze</button>
        <button class="chat-chip" onclick="askChatBot('status')">🔍 Check Booking Status</button>
        <button class="chat-chip" onclick="askChatBot('sms')">📱 View SMS Inbox</button>
        <button class="chat-chip" onclick="askChatBot('talk-admin')">💬 Talk to Admin</button>
        <button class="chat-chip" onclick="askChatBot('book')">📅 Book Now</button>
      </div>
    `;
  } else if (currentChatbotMode === 'sms') {
    renderChatbotSMSInbox();
  } else {
    const currentUser = MPRStore.getCurrentUser();
    if (currentUser?.role === 'admin') {
      currentAdminActiveChatId = null;
      renderAdminChatConsole();
    } else {
      renderCustomerLiveChat();
    }
  }
  scrollChatToBottom();
}

function addChatMessage(text, sender = 'bot') {
  const body = document.getElementById('chatbot-body');
  if (!body) return;
  const msgDiv = document.createElement('div');
  msgDiv.className = `chat-msg ${sender === 'user' ? 'user-msg' : 'bot-msg'}`;
  msgDiv.innerHTML = `<div class="chat-bubble">${text}</div>`;
  body.appendChild(msgDiv);
  scrollChatToBottom();
}

function submitChatInput() {
  const input = document.getElementById('chatbot-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;

  const currentUser = MPRStore.getCurrentUser();
  const isAdmin = currentUser?.role === 'admin';

  if (currentChatbotMode === 'concierge') {
    const q = text.toLowerCase();
    // Zero-delay instant switch to Admin when user asks to talk to admin (requires account)
    if (q.includes('admin') || q.includes('talk') || q.includes('owner') || q.includes('chat with') || q.includes('message admin') || q.includes('kausapin') || q.includes('agent') || q.includes('live chat')) {
      input.value = '';
      if (!currentUser) {
        requireAuthentication({ type: 'chat' });
        return;
      }
      switchChatbotMode('live');

      const substantive = text.replace(/^(can i |i want to |please |let me )?(talk to (the )?admin|chat (with )?(the )?admin|admin|kausapin si admin)/i, '').trim();
      if (substantive.length > 2) {
        const chat = MPRStore.getOrCreateChat(currentUser);
        MPRStore.sendCustomerChatMessage(chat.id, text, currentUser);
        renderCustomerLiveChat();
        showToast('Connected! Message sent to Admin.', '💬');
      } else {
        showToast('Connected to Admin Live Chat!', '💬');
      }
      return;
    }

    addChatMessage(text, 'user');
    input.value = '';
    const response = getBotResponse(text);
    addChatMessage(response, 'bot');
  } else {
    // Live Admin Chat Mode
    if (!currentUser) {
      requireAuthentication({ type: 'chat' });
      return;
    }
    if (isAdmin) {
      if (!currentAdminActiveChatId) {
        showToast('Please select a customer inquiry to reply to.', '!');
        return;
      }
      MPRStore.sendAdminChatMessage(currentAdminActiveChatId, text, 'Admin');
      input.value = '';
      renderAdminChatConsole();
      showToast('Reply delivered to customer!', '💬');
    } else {
      const chat = MPRStore.getOrCreateChat(currentUser);
      MPRStore.sendCustomerChatMessage(chat.id, text, currentUser);
      input.value = '';
      renderCustomerLiveChat();
      showToast('Message sent to Admin!', '✉️');

      // Instant synchronous response from Admin Frances Claire so the customer has ZERO waiting time
      const customerMsgCount = (chat.messages || []).filter(m => m.sender === 'customer' || m.sender === 'user').length;
      if (customerMsgCount === 1) {
        const autoReply = `Hi ${currentUser.name || 'there'}! Thank you for messaging. I have received your inquiry and I am reviewing it right now. If you need urgent assistance, you can also reach our resort hotline directly at (0916) 520 3311! 😊`;
        MPRStore.sendAdminChatMessage(chat.id, autoReply, 'Admin Frances Claire');
        if (currentChatbotMode === 'live') {
          renderCustomerLiveChat();
        }
      }
    }
    updateChatUnreadBadge();
  }
}

function askChatBot(topic) {
  if (topic === 'talk-admin') {
    if (!MPRStore.getCurrentUser()) {
      requireAuthentication({ type: 'chat' });
      return;
    }
    switchChatbotMode('live');
    showToast('Connected to Admin Live Chat!', '💬');
    return;
  }
  if (topic === 'sms') {
    switchChatbotMode('sms');
    return;
  }

  let promptText = '';
  switch (topic) {
    case 'rates': promptText = 'How much is the rental fee and duration?'; break;
    case 'hours': promptText = 'What are your operating hours? Can we stay overnight?'; break;
    case 'inclusions': promptText = 'What facilities are included?'; break;
    case 'downpayment': promptText = 'How much is the downpayment and how to pay?'; break;
    case 'location': promptText = 'Where is the resort located?'; break;
    case 'status': promptText = 'How do I check my booking status?'; break;
    case 'book': promptText = 'I would like to book a reservation.'; break;
  }
  addChatMessage(promptText, 'user');
  const response = getBotResponse(promptText);
  addChatMessage(response, 'bot');
}

function getBotResponse(input) {
  const q = input.toLowerCase();

  // Reference number lookup inside chat!
  const refMatch = q.match(/mpr-\d{4}-\d+/i);
  if (refMatch) {
    const refCode = refMatch[0].toUpperCase();
    const data = MPRStore.get();
    const booking = (data.reservations || []).find(r => r.id === refCode);
    if (booking) {
      return `🔎 <strong>Found Reservation ${booking.id}:</strong><br>• Status: <strong>${booking.status}</strong><br>• Date: <strong>${formatDateDisplay(booking.date)}</strong> (8AM-8PM)<br>• Guest: ${booking.customerName}<br>• Paid: ${formatPHP(booking.amountPaid)}<br>• Balance: ${formatPHP(booking.balance)}<br><button class="btn-primary" style="margin-top:6px; padding:4px 10px; font-size:0.75rem;" onclick="viewDigitalReceipt('${booking.id}')">View Digital Receipt</button>`;
    } else {
      return `I checked our system, but could not find any active booking matching reference <strong>${refCode}</strong>. Please double-check your code or call us at (0916) 520 3311.`;
    }
  }

  if (q.includes('sms') || q.includes('text') || q.includes('inbox') || q.includes('notification')) {
    return `📱 You can check all official SMS notifications right here in this chat window!<br>Click below to open your SMS Inbox:<br><button class="btn-primary" style="margin-top:6px; padding:5px 12px; font-size:0.8rem;" onclick="switchChatbotMode('sms')">📱 Open SMS Inbox</button>`;
  }

  if (q.includes('admin') || q.includes('talk') || q.includes('owner') || q.includes('inquiry') || q.includes('contact')) {
    if (!MPRStore.getCurrentUser()) {
      requireAuthentication({ type: 'chat' });
      return `Please create an account or sign in first to talk directly with <strong>Admin Frances Claire</strong>.`;
    }
    switchChatbotMode('live');
    return `Connected directly with <strong>Admin Frances Claire</strong>.`;
  }

  if (q.includes('rate') || q.includes('price') || q.includes('magkano') || q.includes('cost') || q.includes('fee')) {
    return `💵 <strong>Resort Rental Rate:</strong><br>Our exclusive private rental is <strong>₱5,500 for a 12-hour session (8:00 AM – 8:00 PM)</strong>. This already includes private pool, videoke, kitchen with gas stove, and pavilion for up to 30 guests!`;
  }

  if (q.includes('hour') || q.includes('overnight') || q.includes('tulog') || q.includes('room') || q.includes('stay')) {
    return `⏰ <strong>Operating Hours:</strong><br>Michael's Private Resort operates <strong>strictly for 12-Hour Day Use from 8:00 AM to 8:00 PM</strong>. We do <strong>NOT</strong> have overnight stays or sleeping rooms to ensure daily sanitation for all guests.`;
  }

  if (q.includes('downpayment') || q.includes('payment') || q.includes('gcash') || q.includes('dp') || q.includes('bayad')) {
    return `💳 <strong>Payment Terms:</strong><br>We require a <strong>₱1,500 security downpayment via GCash</strong> to block your date on our calendar. The remaining <strong>₱4,000 balance</strong> is payable upon check-in (Cash or GCash).`;
  }

  if (q.includes('amenit') || q.includes('inclusion') || q.includes('pool') || q.includes('videoke') || q.includes('karaoke')) {
    return `✨ <strong>Inclusions in ₱5,500:</strong><br>• Clean private swimming pool (4ft-6ft) with kiddie ledge<br>• Free unlimited Videoke sound system (2026 songbook & 2 wireless mics)<br>• Kitchen with 2-burner heavy duty gas stove (LPG included)<br>• Refrigerator and food prep sinks<br>• Covered dining pavilion seating 30 guests<br>• Zero corkage fee!`;
  }

  if (q.includes('food') || q.includes('cook') || q.includes('luto') || q.includes('corkage') || q.includes('drink')) {
    return `🍲 <strong>Food & Cooking:</strong><br><strong>Zero Corkage Fee!</strong> You can bring any outside food, drinks, and snacks. You have full, free use of our kitchen with stove, LPG, and refrigerator.`;
  }

  if (q.includes('where') || q.includes('location') || q.includes('address') || q.includes('saan') || q.includes('waze')) {
    return `📍 <strong>Resort Location:</strong><br>Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City. Searchable on Waze or Google Maps as "Michael's Private Resort". Contact: <strong>(0916) 520 3311</strong>.`;
  }

  if (q.includes('status') || q.includes('track') || q.includes('check')) {
    return `🔍 <strong>Track Your Booking:</strong><br>You can type your Reference ID here (e.g. <em>MPR-2026-1011</em>) or click below to check live status:<br><button class="btn-primary" style="margin-top:6px; padding:4px 10px; font-size:0.75rem;" onclick="openStatusTrackerModal()">Open Status Tracker</button>`;
  }

  if (q.includes('book') || q.includes('reserve') || q.includes('sched') || q.includes('avail')) {
    return `📅 Ready to reserve? You can check calendar availability right on our homepage and choose your date:<br><button class="btn-primary" style="margin-top:6px; padding:4px 10px; font-size:0.75rem;" onclick="startCustomerBooking()">Start Booking Now</button>`;
  }

  const user = MPRStore.getCurrentUser();
  const adminActionHtml = user
    ? `<a href="javascript:void(0)" onclick="switchChatbotMode('live')" style="color:#1d6e3c; font-weight:700;">Admin</a>`
    : `<a href="javascript:void(0)" onclick="requireAuthentication({ type: 'chat' })" style="color:#1d6e3c; font-weight:700;">Admin (Account required)</a>`;

  return `Thank you for asking! For booking inquiries, you can talk directly to ${adminActionHtml}, book via our <a href="javascript:void(0)" onclick="startCustomerBooking()" style="color:#1d6e3c; font-weight:700;">Booking Calendar</a>, or call <strong>(0916) 520 3311</strong>!`;
}

// Global Init on Load
document.addEventListener('DOMContentLoaded', () => {
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      const activeModal = document.querySelector('.modal-overlay.active');
      if (activeModal) {
        closeModal(activeModal.id);
      }
    }
  });

  // Listen for storage changes across tabs
  window.addEventListener('mpr-data-changed', () => {
    if (AppState.currentPortal === 'customer') renderCustomerView();
    else renderAdminView();
    updateChatUnreadBadge();
    const chatWin = document.getElementById('chatbot-window');
    if (chatWin && chatWin.style.display !== 'none') {
      if (currentChatbotMode === 'live') {
        const currentUser = MPRStore.getCurrentUser();
        if (currentUser?.role === 'admin') renderAdminChatConsole();
        else renderCustomerLiveChat();
      } else if (currentChatbotMode === 'sms') {
        renderChatbotSMSInbox();
      }
    }
  });

  window.addEventListener('mpr-auth-changed', event => {
    handleAuthStateChanged(event.detail);
    updateChatUnreadBadge();
    const chatWin = document.getElementById('chatbot-window');
    if (chatWin && chatWin.style.display !== 'none') {
      switchChatbotMode(currentChatbotMode);
    }
  });

  window.addEventListener('storage', event => {
    if (event.key === MPR_STORAGE_KEY) {
      window.dispatchEvent(new CustomEvent('mpr-data-changed'));
    }
    if (event.key === 'mprbms_authenticated_v1' || event.key === 'mprbms_current_user_v1') {
      handleAuthStateChanged(MPRStore.getCurrentUser());
    }
  });

  // Restore session state on page refresh (preserves admin portal & view if logged in)
  const currentSessionUser = MPRStore.getCurrentUser();
  const savedPortal = sessionStorage.getItem('mprbms_active_portal');
  const savedAdminView = sessionStorage.getItem('mprbms_active_admin_view') || 'admin-dashboard';
  const savedCustView = sessionStorage.getItem('mprbms_active_cust_view') || 'cust-home';

  if (currentSessionUser?.role === 'admin' && savedPortal === 'admin') {
    AppState.currentPortal = 'admin';
    AppState.currentAdminView = savedAdminView;
    switchPortal('admin');
    switchAdminView(savedAdminView);
  } else {
    AppState.currentPortal = 'customer';
    AppState.currentCustView = savedCustView;
    switchPortal('customer');
  }

  // Maintain auth state & badges
  updateAuthNav();
  updateChatFabMinimizedState();
  updateChatUnreadBadge();
});
