/**
 * Michael's Private Resort Booking Management System (MPRBMS)
 * Data Store & Initial Seed Data
 * Day-use Private Resort (8:00 AM - 8:00 PM | 12 Hours | ₱5,500)
 */

const MPR_STORAGE_KEY = 'mprbms_app_data_v3';

const INITIAL_DATA = {
  resort: {
    name: "Michael's Private Resort",
    tagline: "Your private place to swim, relax, and enjoy the day.",
    type: "Day-use Private Resort",
    hours: "8:00 AM – 8:00 PM",
    durationHours: 12,
    rate: 5500,
    downpayment: 1500,
    capacity: "Up to 30 Guests",
    location: "Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City",
    contactPhone: "(0916) 520 3311",
    contactEmail: "michaels.privateresort@gmail.com",
    gcashNumber: "(0916) 520 3311 (FR****S CL***E E.)",
    notes: "Strictly day-use only. No overnight stays. No sleeping rooms or accommodations."
  },
  facilities: [
    {
      id: "fac_pool",
      name: "Swimming Pool",
      category: "Pool & Deck",
      description: "Clean private swimming pool (4ft to 6ft depth) with shallow kiddie ledge, crystal-clear water with 24/7 continuous filtration, outdoor shower, and sun loungers.",
      status: "Operational",
      badge: "Included in ₱5,500",
      image: "assets/images/fac_pool_real.jpg",
      details: ["Continuous water filtration", "Non-slip pool deck", "Outdoor rinse shower", "4 loungers & parasols"]
    },
    {
      id: "fac_videoke",
      name: "Videoke Sound System",
      category: "Entertainment",
      description: "Complete karaoke setup with latest updated 2026 song book, two wireless microphones, clear sound amplifiers, and flat-screen display.",
      status: "Operational",
      badge: "Unlimited Use",
      image: "assets/images/fac_videoke_real.jpg",
      details: ["Updated 2026 songbook", "Dual wireless mics", "HD monitor display", "Sound volume controls"]
    },
    {
      id: "fac_kitchen",
      name: "Kitchen with Stove",
      category: "Cooking & Dining",
      description: "Dedicated cooking facility equipped with heavy-duty 2-burner gas stove, spacious stainless food prep counters, washing sink, large refrigerator, and grill area.",
      status: "Operational",
      badge: "LPG Gas Included",
      image: "assets/images/fac_kitchen_real.jpg",
      details: ["2-burner heavy duty gas stove", "LPG gas provided", "Two-door refrigerator", "Spacious wash sink & counters"]
    },
    {
      id: "fac_common",
      name: "Spacious Common Area",
      category: "Lounge & Pavilion",
      description: "Open-air covered pavilion with durable wooden family dining tables and chairs for up to 30 people, ambient lighting, ceiling fans, and refreshing pool view.",
      status: "Operational",
      badge: "Seats 30 Guests",
      image: "assets/images/fac_pavilion_real.jpg",
      details: ["Covered from sun and rain", "3 large solid dining tables", "Ceiling fans & warm lighting", "Scenic pool & garden view"]
    },
    {
      id: "fac_restroom",
      name: "Restroom & Shower",
      category: "Sanitation",
      description: "Spotless, sanitized private restrooms with shower cubicles, toilet with bidet, hand wash sink, and changing area for guests.",
      status: "Operational",
      badge: "Sanitized Daily",
      image: "assets/images/fac_restroom_real.jpg",
      details: ["Separate shower and toilet stalls", "Hygienic bidet spray", "Vanity mirror & wash sink", "Dedicated changing area"]
    }
  ],
  reservations: [],
  customers: [],
  notifications: [],
  adminAlerts: [],
  auditHistory: [],
  users: [
    {
      id: "admin",
      userRef: "admin",
      username: "admin",
      name: "Admin",
      email: "admin@michaelsresort.com",
      phone: "(0916) 520 3311",
      password: "admin",
      role: "admin",
      address: "Palmera Spring 4, Caloocan City"
    }
  ],
  customerChats: []
};

function repairLegacyText(value) {
  if (typeof value === 'string') {
    const replacements = [
      ['\u00e2\u20ac\u2122', "'"],
      ['\u00e2\u20ac\u0153', '"'],
      ['\u00e2\u20ac\u009d', '"'],
      ['\u00e2\u20ac\u00a2', '•'],
      ['\u00e2\u20ac\u0093', '–'],
      ['\u00e2\u20ac\u0094', '—'],
      ['\u00e2\u201e\u00a2', '™'],
      ['\u00e2\u201a\u00b1', '₱'],
      ['\u00e2\u0153\u201c', '✓'],
      ['\u00e2\u0153\u2022', '✕'],
      ['\u00e2\u2014\u008f', '●'],
      ['\u00e2\u2013\u00a0', '■'],
      ['\u00e2\u201e\u00b9', 'ℹ'],
      ['\u00f0\u0178\u017d\u0089', '🎉'],
      ['\u00f0\u0178\u201d\u201e', '🔄']
    ];
    for (const [corrupted, corrected] of replacements) value = value.replaceAll(corrupted, corrected);
    return value
      .replaceAll('P1,000', '₱1,000')
      .replaceAll('P4,500', '₱4,500')
      .replaceAll('P5,500', '₱5,500');
  }
  if (Array.isArray(value)) return value.map(repairLegacyText);
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, repairLegacyText(entry)]));
  }
  return value;
}

// Store helper
const MPRStore = {
  getCurrentUser() {
    const isAuth = sessionStorage.getItem('mprbms_authenticated_v1') === 'true' || localStorage.getItem('mprbms_authenticated_v1') === 'true';
    if (!isAuth) return null;
    const raw = sessionStorage.getItem('mprbms_current_user_v1') || localStorage.getItem('mprbms_current_user_v1');
    if (!raw) return null;
    try {
      const user = JSON.parse(raw);
      const repairedUser = repairLegacyText(user);
      if (repairedUser && repairedUser.email && (repairedUser.email.endsWith('.user') || repairedUser.email.includes('@facebook'))) {
        repairedUser.email = '';
      }

      // Verify session signature, fingerprint, and expiration via MPRSessionSecurity
      if (typeof window !== 'undefined' && window.MPRSessionSecurity && !this._verifyingSession) {
        this._verifyingSession = true;
        const check = window.MPRSessionSecurity.verifyActiveSession(repairedUser);
        this._verifyingSession = false;
        if (!check.valid) {
          return null;
        }
      }

      if (JSON.stringify(repairedUser) !== JSON.stringify(user)) {
        if (localStorage.getItem('mprbms_authenticated_v1') === 'true') {
          localStorage.setItem('mprbms_current_user_v1', JSON.stringify(repairedUser));
        }
        if (sessionStorage.getItem('mprbms_authenticated_v1') === 'true') {
          sessionStorage.setItem('mprbms_current_user_v1', JSON.stringify(repairedUser));
        }
      }
      const users = this.get().users || [];
      const storedUser = users.find(entry => entry.id === repairedUser.id || (entry.email && repairedUser.email && entry.email.toLowerCase() === repairedUser.email.toLowerCase()));
      if (storedUser) {
        if (!storedUser.role || storedUser.role === repairedUser.role) {
          if (storedUser.email && (storedUser.email.endsWith('.user') || storedUser.email.includes('@facebook'))) {
            storedUser.email = '';
          }
          return storedUser;
        }
      }
      return repairedUser;
    } catch (e) {
      this._verifyingSession = false;
      return null;
    }
  },

  setCurrentUser(user, remember = true) {
    if (user) {
      // Always store active session in sessionStorage
      sessionStorage.setItem('mprbms_current_user_v1', JSON.stringify(user));
      sessionStorage.setItem('mprbms_authenticated_v1', 'true');

      if (remember) {
        localStorage.setItem('mprbms_current_user_v1', JSON.stringify(user));
        localStorage.setItem('mprbms_authenticated_v1', 'true');
      } else {
        localStorage.removeItem('mprbms_current_user_v1');
        localStorage.removeItem('mprbms_authenticated_v1');
      }

      if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
        window.MPRSessionSecurity.issueSessionToken(user, remember);
      }
    } else {
      localStorage.removeItem('mprbms_current_user_v1');
      localStorage.removeItem('mprbms_authenticated_v1');
      sessionStorage.removeItem('mprbms_current_user_v1');
      sessionStorage.removeItem('mprbms_authenticated_v1');
      if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
        window.MPRSessionSecurity.clearSessionToken();
      }
    }
    window.dispatchEvent(new CustomEvent('mpr-auth-changed', { detail: user }));
  },

  authenticate(identifier, password, remember = true) {
    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      const rateCheck = window.MPRSessionSecurity.checkRateLimit('login');
      if (!rateCheck.allowed) {
        return { success: false, message: rateCheck.message };
      }
    }
    if (window.MPRSecurity) {
      const idThreat = window.MPRSecurity.detectMaliciousInput(identifier, 'Login Identifier');
      const pwThreat = window.MPRSecurity.detectMaliciousInput(password, 'Password');
      const threat = idThreat || pwThreat;
      if (threat) {
        window.MPRSecurity.logSecurityIncident(threat, 'Authentication Form');
        return {
          success: false,
          message: `🛡️ Security Shield Blocked: ${threat.type} attempt detected and logged.`
        };
      }
    }
    const data = this.get();
    const cleanId = identifier.trim().toLowerCase();

    // Direct check for the single admin account (username: admin, password: admin)
    if ((cleanId === 'admin' || cleanId === 'admin@michaelsresort.com') && password === 'admin') {
      let adminUser = data.users.find(u => u.role === 'admin' || u.username === 'admin' || u.id === 'admin');
      if (!adminUser) {
        adminUser = {
          id: "admin",
          userRef: "admin",
          username: "admin",
          name: "Admin",
          email: "admin@michaelsresort.com",
          phone: "(0916) 520 3311",
          password: "admin",
          role: "admin",
          address: "Palmera Spring 4, Caloocan City"
        };
      }
      adminUser.password = "admin";
      adminUser.name = "Admin";
      adminUser.role = "admin";
      if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
        window.MPRSessionSecurity.resetRateLimit('login');
      }
      this.setCurrentUser(adminUser, remember);
      if (window.MPRApi) {
        MPRApi.login('admin', 'admin').catch(e => console.warn('[TiDB Cloud] Auth sync info:', e));
      }
      return { success: true, user: adminUser };
    }

    const user = data.users.find(u => {
      const username = (u.username || u.email.split('@')[0]).toLowerCase();
      return (u.email.toLowerCase() === cleanId || username === cleanId || u.phone === identifier.trim() || (u.id && u.id.toLowerCase() === cleanId)) &&
        u.password === password;
    });
    if (user) {
      if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
        window.MPRSessionSecurity.resetRateLimit('login');
      }
      this.setCurrentUser(user, remember);
      if (window.MPRApi) {
        MPRApi.login(identifier, password).catch(e => console.warn('[TiDB Cloud] Auth sync info:', e));
      }
      return { success: true, user };
    }
    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      const lockInfo = window.MPRSessionSecurity.recordFailedAttempt('login', identifier);
      if (lockInfo && lockInfo.locked) {
        return { success: false, message: lockInfo.message };
      }
    }
    return { success: false, message: 'Invalid username/email or password. Please try again.' };
  },

  async authenticateAsync(identifier, password, remember = true) {
    const local = this.authenticate(identifier, password, remember);
    if (local.success) return local;

    if (window.MPRApi) {
      try {
        const res = await MPRApi.login(identifier, password);
        if (res.ok && res.data && res.data.user) {
          const apiUser = {
            id: res.data.user.id || res.data.user.userRef,
            name: res.data.user.name,
            email: res.data.user.email,
            phone: res.data.user.phone,
            role: res.data.user.role,
            address: res.data.user.address
          };
          const data = this.get();
          if (!data.users) data.users = [];
          const idx = data.users.findIndex(u => u.email.toLowerCase() === apiUser.email.toLowerCase());
          if (idx !== -1) {
            data.users[idx] = { ...data.users[idx], ...apiUser };
          } else {
            data.users.push(apiUser);
          }
          this.save(data);
          this.setCurrentUser(apiUser, remember);
          return { success: true, user: apiUser };
        } else if (res.error) {
          return { success: false, message: res.error };
        }
      } catch (err) {
        console.warn('[TiDB Cloud] Backend auth error:', err);
      }
    }
    return { success: false, message: 'Invalid email/phone or password. Please try again.' };
  },

  findUserByIdentity(identity) {
    if (!identity) return null;
    const clean = identity.trim().toLowerCase();
    const data = this.get();
    const users = data.users || [];
    return users.find(u => {
      const uname = (u.username || (u.email ? u.email.split('@')[0] : '')).toLowerCase();
      const uemail = (u.email || '').toLowerCase();
      const uphone = (u.phone || '').trim();
      const uid = (u.id || '').toLowerCase();
      return uemail === clean || uname === clean || uphone === identity.trim() || uid === clean;
    }) || null;
  },

  resetPassword(identifier, newPassword) {
    if (!identifier || !newPassword) {
      return { success: false, message: 'Identity and new password are required.' };
    }
    const clean = identifier.trim().toLowerCase();
    const data = this.get();
    if (!data.users) data.users = [...INITIAL_DATA.users];

    let userIdx = data.users.findIndex(u => {
      const uname = (u.username || (u.email ? u.email.split('@')[0] : '')).toLowerCase();
      const uemail = (u.email || '').toLowerCase();
      const uphone = (u.phone || '').trim();
      const uid = (u.id || '').toLowerCase();
      return uemail === clean || uname === clean || uphone === identifier.trim() || uid === clean;
    });

    if (userIdx === -1) {
      return { success: false, message: 'Account not found with provided username or email.' };
    }

    data.users[userIdx].password = newPassword;
    this.save(data);

    this.logHistory(
      'Security Password Reset',
      data.users[userIdx].id,
      data.users[userIdx].name,
      `Password reset verified via security verification code for (${data.users[userIdx].email || data.users[userIdx].name}).`,
      'Success'
    );

    // If currently logged-in user is the one being reset, update current user
    const cur = this.getCurrentUser();
    if (cur && (cur.id === data.users[userIdx].id || (cur.email && cur.email.toLowerCase() === data.users[userIdx].email.toLowerCase()))) {
      this.setCurrentUser(data.users[userIdx]);
    }

    if (window.MPRApi && typeof MPRApi.resetPassword === 'function') {
      MPRApi.resetPassword(identifier, newPassword).catch(err => console.warn('[TiDB Cloud] Reset password sync info:', err));
    }

    return { success: true, user: data.users[userIdx] };
  },

  authenticateSocial(profile) {
    const data = this.get();
    let rawEmail = (profile.email || '').trim().toLowerCase();
    const email = (rawEmail.endsWith('.user') || rawEmail.includes('@facebook')) ? '' : rawEmail;
    if (!profile.uid || !profile.provider) {
      return { success: false, message: 'Invalid social authentication payload.' };
    }

    if (!data.users) data.users = [...INITIAL_DATA.users];
    const user = data.users.find(existing =>
      (email && existing.email && existing.email.toLowerCase() === email) ||
      (existing.socialProvider === profile.provider && existing.socialUid === profile.uid)
    );

    if (user) {
      if (user.role !== 'customer') {
        return { success: false, message: 'Administrator accounts must use the standard login form.' };
      }
      if (user.email && (user.email.endsWith('.user') || user.email.includes('@facebook'))) {
        user.email = '';
      }
      if (profile.name && profile.name.trim() && profile.name.trim() !== 'Facebook User') {
        user.name = profile.name.trim();
      }
      if (email) {
        user.email = email;
      }
      user.socialProvider = profile.provider;
      user.socialUid = profile.uid;
      this.save(data);
      this.setCurrentUser(user);
      return { success: true, user };
    }

    const newUser = {
      id: `USR-SOCIAL-${profile.uid}`,
      name: (profile.name || 'Facebook User').trim(),
      email: email,
      phone: (profile.phone || '').trim(),
      role: 'customer',
      address: 'Metro Manila / Rizal',
      socialProvider: profile.provider,
      socialUid: profile.uid
    };
    data.users.push(newUser);

    // Note: Do not inject unrecorded ghost accounts into customers directory upon social login.
    // Customers are recorded when they submit an actual booking/reservation.

    this.save(data);
    this.setCurrentUser(newUser);
    return { success: true, user: newUser };
  },

  registerUser(userData, remember = true) {
    const data = this.get();
    const cleanEmail = userData.email.trim().toLowerCase();
    const cleanPhone = (userData.phone || '').trim();
    const cleanName = (userData.name || cleanEmail.split('@')[0]).trim();
    const normalizedName = cleanName.toLowerCase().replace(/\s+/g, ' ');
    if (data.users && data.users.some(u => u.email.toLowerCase() === cleanEmail)) {
      return { success: false, message: 'An account with this email address already exists.' };
    }
    if (cleanPhone && data.users && data.users.some(u => u.phone === cleanPhone)) {
      return { success: false, message: 'An account with this phone number already exists.' };
    }
    if (cleanName && data.users && data.users.some(u => (u.name || '').trim().toLowerCase().replace(/\s+/g, ' ') === normalizedName)) {
      return { success: false, message: 'An account with this First Name and Last Name already exists.' };
    }

    if (!data.users) data.users = [...INITIAL_DATA.users];
    if (!data.customers) data.customers = [];

    const newUser = {
      id: `USR-${Date.now().toString().slice(-6)}-${Math.floor(10 + Math.random() * 89)}`,
      name: cleanName,
      firstName: (userData.firstName || '').trim(),
      lastName: (userData.lastName || '').trim(),
      email: cleanEmail,
      phone: cleanPhone,
      password: userData.password,
      role: 'customer',
      address: userData.address ? userData.address.trim() : 'Metro Manila / Rizal'
    };

    data.users.push(newUser);

    // Note: Online user accounts are recorded in users. Customers directory is reserved for customers with recorded reservations/bookings.

    this.save(data);
    this.setCurrentUser(newUser, remember);

    if (window.MPRApi) {
      MPRApi.register({
        name: newUser.name,
        email: newUser.email,
        phone: newUser.phone,
        password: newUser.password,
        address: newUser.address
      }).catch(err => console.warn('[TiDB Cloud] Registration sync info:', err));


    }

    return { success: true, user: newUser };
  },

  updateUserProfile(userId, updates) {
    const data = this.get();
    if (!data.users) data.users = [...INITIAL_DATA.users];
    if (!data.customers) data.customers = [...INITIAL_DATA.customers];
    if (!data.reservations) data.reservations = [...INITIAL_DATA.reservations];

    const currentUser = this.getCurrentUser();
    const targetId = userId || (currentUser && currentUser.id);

    // Find the user by ID, email, or phone
    let uIdx = data.users.findIndex(u =>
      (targetId && (u.id === targetId || String(u.id) === String(targetId))) ||
      (currentUser && currentUser.email && u.email && u.email.toLowerCase() === currentUser.email.toLowerCase()) ||
      (currentUser && currentUser.phone && u.phone && u.phone === currentUser.phone)
    );

    let oldEmail = '';
    let oldPhone = '';
    let oldName = '';

    if (uIdx !== -1) {
      oldEmail = data.users[uIdx].email || (currentUser && currentUser.email) || '';
      oldPhone = data.users[uIdx].phone || (currentUser && currentUser.phone) || '';
      oldName = data.users[uIdx].name || (currentUser && currentUser.name) || '';
      data.users[uIdx] = { ...data.users[uIdx], ...updates };
    } else {
      // If user wasn't in local users list yet, construct and insert them
      const fallbackUser = {
        id: targetId || `USR-${Date.now()}`,
        role: currentUser?.role || 'customer',
        name: updates.name || currentUser?.name || 'Customer',
        email: updates.email || currentUser?.email || '',
        phone: updates.phone || currentUser?.phone || '',
        address: updates.address || currentUser?.address || '',
        ...currentUser,
        ...updates
      };
      data.users.push(fallbackUser);
      uIdx = data.users.length - 1;
      oldEmail = currentUser?.email || '';
      oldPhone = currentUser?.phone || '';
      oldName = currentUser?.name || '';
    }

    const updatedUser = data.users[uIdx];

    // 1. Sync matching Customer directory record
    if (!data.customers) data.customers = [];
    const cIdx = data.customers.findIndex(c =>
      (c.userId && (c.userId === updatedUser.id || c.userId === targetId)) ||
      (oldEmail && c.email && c.email.toLowerCase() === oldEmail.toLowerCase()) ||
      (oldPhone && c.phone && c.phone === oldPhone) ||
      (updates.email && c.email && c.email.toLowerCase() === updates.email.toLowerCase()) ||
      (updates.phone && c.phone && c.phone === updates.phone)
    );

    if (cIdx !== -1) {
      data.customers[cIdx].userId = updatedUser.id;
      if (updates.name) data.customers[cIdx].name = updates.name;
      if (updates.phone) data.customers[cIdx].phone = updates.phone;
      if (updates.email) data.customers[cIdx].email = updates.email;
      if (updates.address) data.customers[cIdx].address = updates.address;
    } else {
      // Only record in customer directory if this user has an actual recorded booking
      const hasBookings = (data.reservations || []).some(r =>
        (r.userId && r.userId === updatedUser.id) ||
        (updatedUser.phone && r.phone === updatedUser.phone) ||
        (updatedUser.email && r.email && r.email.toLowerCase() === updatedUser.email.toLowerCase())
      );
      if (hasBookings && updatedUser.phone && updatedUser.phone.trim() && updatedUser.phone.trim().toUpperCase() !== 'N/A') {
        data.customers.push({
          id: `CUST-00${data.customers.length + 1}`,
          userId: updatedUser.id,
          name: updatedUser.name,
          phone: updatedUser.phone,
          email: updatedUser.email,
          address: updatedUser.address || "Metro Manila / Rizal",
          totalBookings: 1,
          totalSpent: 0,
          lastBookingDate: null,
          status: "Active Customer"
        });
      }
    }

    // 2. Cascade changes to all past and current reservations belonging to this customer
    data.reservations.forEach(r => {
      const isMyBooking = (
        (r.userId && (r.userId === updatedUser.id || r.userId === targetId)) ||
        (oldEmail && r.email && r.email.toLowerCase() === oldEmail.toLowerCase()) ||
        (oldPhone && r.phone && r.phone === oldPhone) ||
        (oldName && r.customerName && r.customerName.toLowerCase() === oldName.toLowerCase())
      );
      if (isMyBooking) {
        r.userId = updatedUser.id;
        if (updates.name) r.customerName = updates.name;
        if (updates.phone) r.phone = updates.phone;
        if (updates.email) r.email = updates.email;
      }
    });

    // 3. Cascade changes to customer SMS notification inbox
    if (data.notifications && data.notifications.length > 0) {
      data.notifications.forEach(n => {
        if ((oldName && n.recipient === oldName) || (oldPhone && n.phone === oldPhone)) {
          if (updates.name) n.recipient = updates.name;
          if (updates.phone) n.phone = updates.phone;
        }
      });
    }

    // 4. Save modified data and update current user in storage
    this.save(data);
    this.setCurrentUser(updatedUser);

    return { success: true, user: updatedUser };
  },

  updateUser(userId, updates) {
    return this.updateUserProfile(userId, updates);
  },

  deleteCustomerAccount(customerId, options = { cancelUpcoming: false }) {
    const data = this.get();
    if (!data.customers) data.customers = [...INITIAL_DATA.customers];
    if (!data.users) data.users = [...INITIAL_DATA.users];

    const cIdx = data.customers.findIndex(c =>
      c.id === customerId ||
      c.customerRef === customerId ||
      (c.email && customerId && c.email.toLowerCase() === customerId.toLowerCase()) ||
      (c.phone && customerId && c.phone === customerId)
    );
    if (cIdx === -1) {
      return { success: false, message: 'Customer record not found.' };
    }

    const customer = data.customers[cIdx];

    // Security check: Protect admin account
    const matchedUser = data.users.find(u =>
      (customer.userId && u.id === customer.userId) ||
      (customer.email && u.email && u.email.toLowerCase() === customer.email.toLowerCase())
    );
    if (matchedUser && (matchedUser.role === 'admin' || matchedUser.id === 'USR-ADMIN' || matchedUser.email === 'admin@michaelsresort.com')) {
      return { success: false, message: 'Security restriction: Cannot delete the primary administrator account.' };
    }

    // 1. Remove login account from users list
    if (matchedUser) {
      data.users = data.users.filter(u => u.id !== matchedUser.id);
      const curUser = this.getCurrentUser();
      if (curUser && curUser.id === matchedUser.id) {
        this.setCurrentUser(null);
      }
    }

    // 2. Handle reservations safely without corrupting revenue / calendar
    let cancelledBookingsCount = 0;
    if (data.reservations) {
      data.reservations.forEach(r => {
        const isCustomerBooking = (customer.userId && r.userId === customer.userId) ||
          (customer.phone && r.phone === customer.phone) ||
          (customer.email && r.email && r.email.toLowerCase() === customer.email.toLowerCase()) ||
          (customer.name && r.customerName === customer.name);
        if (isCustomerBooking) {
          if (options.cancelUpcoming && r.status !== 'Cancelled' && r.status !== 'Completed') {
            r.status = 'Cancelled';
            r.notes = (r.notes ? r.notes + ' • ' : '') + 'Account deleted by Admin Frances Claire';
            cancelledBookingsCount++;
          }
          r.customerName = `${r.customerName} (Archived / Deleted Account)`;
        }
      });
    }

    // 3. Mark or archive live chats
    if (data.customerChats) {
      data.customerChats = data.customerChats.filter(chat => {
        const isThisCustomer = (customer.userId && chat.userId === customer.userId) ||
          (customer.email && chat.email && chat.email.toLowerCase() === customer.email.toLowerCase()) ||
          chat.id === customer.id;
        return !isThisCustomer;
      });
    }

    // 4. Archive to Data Retention Vault before removing from active customers directory
    this.archiveToRetentionVault('Customer Account', customer, 'Deleted by Administrator');
    data.customers.splice(cIdx, 1);

    // 5. Audit History log
    this.logHistory(
      'Customer Account Deletion',
      customer.id,
      'Frances Claire (Admin)',
      `Permanently deleted customer account "${customer.name}" (${customer.email || customer.phone || 'No email'}). ${cancelledBookingsCount > 0 ? `${cancelledBookingsCount} active reservation(s) cancelled.` : 'Past financial/booking records archived.'}`,
      'Success'
    );

    this.save(data);

    // 6. Backend API sync if available
    if (window.MPRApi && typeof MPRApi.deleteCustomer === 'function') {
      MPRApi.deleteCustomer(customer.id).catch(err => {
        console.warn('[Customer Sync] Backend delete notification:', err);
      });
    }

    return {
      success: true,
      customer,
      cancelledBookingsCount,
      message: `Customer account "${customer.name}" successfully deleted.`
    };
  },

  removeAllCustomerAccounts() {
    const data = this.get();
    (data.customers || []).forEach(c => {
      this.archiveToRetentionVault('Customer Account', c, 'Bulk Customer Cleanup');
    });
    data.customers = [];
    if (data.users) {
      data.users = data.users.filter(u => u.role === 'admin' || u.id === 'admin' || u.username === 'admin' || u.id === 'USR-ADMIN');
    }
    if (data.customerChats) {
      data.customerChats = [];
    }
    const curUser = this.getCurrentUser();
    if (curUser && curUser.role !== 'admin' && curUser.id !== 'admin' && curUser.username !== 'admin') {
      this.setCurrentUser(null);
    }
    if (window.MPRApi && typeof MPRApi.purgeCustomers === 'function') {
      MPRApi.purgeCustomers().catch(console.warn);
    }
    this.logHistory(
      'Bulk Customer Cleanup',
      'ALL-CUSTOMERS',
      'Frances Claire (Admin)',
      'Purged all test customer accounts from directory and user authentication store.',
      'Success'
    );
    this.save(data);
    return { success: true, message: 'All customer accounts successfully removed.' };
  },

  removeAllPaymentsAndReservations() {
    const data = this.get();
    (data.reservations || []).forEach(r => {
      this.archiveToRetentionVault('Reservation & Payment', r, 'Bulk Payment Records Cleanup');
    });
    data.reservations = [];
    data.payments = [];
    this.save(data);
    if (window.MPRApi) {
      if (typeof MPRApi.purgePayments === 'function') MPRApi.purgePayments().catch(console.warn);
      if (typeof MPRApi.purgeReservations === 'function') MPRApi.purgeReservations().catch(console.warn);
    }
    this.logHistory(
      'Payment Records Cleanup',
      'ALL-PAYMENTS',
      'Frances Claire (Admin)',
      'Purged all reservation and payment records from local store and TiDB Cloud database.',
      'Success'
    );
    return { success: true, message: 'All reservations and payment records successfully cleared.' };
  },

  clearAllPortalData() {
    const data = this.get();
    data.reservations = [];
    data.payments = [];
    data.customers = [];
    data.customerChats = [];
    data.adminAlerts = [];
    data.notifications = [];
    if (data.users) {
      data.users = data.users.filter(u => u.role === 'admin' || u.id === 'admin' || u.username === 'admin' || u.id === 'USR-ADMIN');
    }
    const curUser = this.getCurrentUser();
    if (curUser && curUser.role !== 'admin' && curUser.id !== 'admin' && curUser.username !== 'admin') {
      this.setCurrentUser(null);
    }
    this.save(data);

    if (window.MPRApi) {
      if (typeof MPRApi.purgePayments === 'function') MPRApi.purgePayments().catch(console.warn);
      if (typeof MPRApi.purgeReservations === 'function') MPRApi.purgeReservations().catch(console.warn);
      if (typeof MPRApi.purgeCustomers === 'function') MPRApi.purgeCustomers().catch(console.warn);
      if (typeof MPRApi.markAllAlertsRead === 'function') MPRApi.markAllAlertsRead().catch(console.warn);
    }

    return { success: true, message: 'All admin portal records cleared. Ready for fresh customer submissions.' };
  },

  updateCustomerDetails(customerId, updates) {
    const data = this.get();
    if (!data.customers) data.customers = [...INITIAL_DATA.customers];
    if (!data.users) data.users = [...INITIAL_DATA.users];

    const cIdx = data.customers.findIndex(c =>
      c.id === customerId ||
      c.customerRef === customerId ||
      (c.email && customerId && c.email.toLowerCase() === customerId.toLowerCase()) ||
      (c.phone && customerId && c.phone === customerId)
    );
    if (cIdx === -1) return { success: false, message: 'Customer not found.' };

    const oldName = data.customers[cIdx].name;
    const oldEmail = data.customers[cIdx].email;
    const oldPhone = data.customers[cIdx].phone;
    data.customers[cIdx] = { ...data.customers[cIdx], ...updates };
    const updatedCustomer = data.customers[cIdx];

    const uIdx = data.users.findIndex(u =>
      (updatedCustomer.userId && u.id === updatedCustomer.userId) ||
      (oldEmail && u.email && u.email.toLowerCase() === oldEmail.toLowerCase()) ||
      (updatedCustomer.email && u.email && u.email.toLowerCase() === updatedCustomer.email.toLowerCase())
    );
    if (uIdx !== -1) {
      if (updates.name) data.users[uIdx].name = updates.name;
      if (updates.phone) data.users[uIdx].phone = updates.phone;
      if (updates.email) data.users[uIdx].email = updates.email;
      if (updates.address) data.users[uIdx].address = updates.address;
      if (updates.status) data.users[uIdx].isSuspended = updates.status === 'Suspended / Blocked';
    }

    // Cascade updated customer info to matching reservations
    if (Array.isArray(data.reservations)) {
      data.reservations.forEach(r => {
        const matchUser = updatedCustomer.userId && r.userId === updatedCustomer.userId;
        const matchEmail = oldEmail && r.email && r.email.toLowerCase() === oldEmail.toLowerCase();
        const matchPhone = oldPhone && r.phone && r.phone === oldPhone;
        if (matchUser || matchEmail || matchPhone) {
          if (updates.name) r.customerName = updates.name;
          if (updates.phone) r.phone = updates.phone;
          if (updates.email) r.email = updates.email;
        }
      });
    }

    // Sync with Backend Customer Service
    if (window.MPRApi) {
      const custRef = updatedCustomer.customerRef || updatedCustomer.id;
      const payload = {
        userId: updatedCustomer.userId,
        name: updatedCustomer.name,
        phone: updatedCustomer.phone,
        email: updatedCustomer.email,
        address: updatedCustomer.address,
        status: updatedCustomer.status
      };
      if (custRef && typeof MPRApi.updateCustomer === 'function') {
        MPRApi.updateCustomer(custRef, payload).catch(() => {
          if (typeof MPRApi.upsertCustomer === 'function') {
            MPRApi.upsertCustomer(payload).catch(console.warn);
          }
        });
      }
    }

    this.logHistory(
      'Customer Details Updated',
      customerId,
      'Frances Claire (Admin)',
      `Updated details for ${oldName}: ${Object.keys(updates).join(', ')}`,
      'Success'
    );

    this.save(data);
    return { success: true, customer: data.customers[cIdx] };
  },

  toggleCustomerSuspension(customerId) {
    const data = this.get();
    if (!data.customers) data.customers = [...INITIAL_DATA.customers];
    if (!data.users) data.users = [...INITIAL_DATA.users];

    const cust = data.customers.find(c => c.id === customerId || c.customerRef === customerId);
    if (!cust) return { success: false, message: 'Customer not found.' };

    const isSuspended = cust.status === 'Suspended / Blocked';
    cust.status = isSuspended ? 'Active Customer' : 'Suspended / Blocked';

    const uIdx = data.users.findIndex(u =>
      (cust.userId && u.id === cust.userId) ||
      (cust.email && u.email && u.email.toLowerCase() === cust.email.toLowerCase())
    );
    if (uIdx !== -1) {
      data.users[uIdx].isSuspended = !isSuspended;
    }

    if (window.MPRApi && typeof MPRApi.updateCustomer === 'function') {
      const custRef = cust.customerRef || cust.id;
      MPRApi.updateCustomer(custRef, {
        name: cust.name,
        phone: cust.phone,
        email: cust.email,
        address: cust.address,
        status: cust.status
      }).catch(console.warn);
    }

    this.logHistory(
      isSuspended ? 'Account Reactivated' : 'Account Suspended',
      customerId,
      'Frances Claire (Admin)',
      `${isSuspended ? 'Reactivated' : 'Suspended'} customer account for "${cust.name}" (${cust.email}).`,
      'Success'
    );

    this.save(data);
    return { success: true, customer: cust, isSuspended: !isSuspended };
  },

  logHistory(action, refId, actor, details, status = 'Success') {
    const data = this.get();
    if (!data.auditHistory) data.auditHistory = [];
    const maskIp = (val) => typeof val === 'string'
      ? val.replace(/\b(?:\d{1,3}\.){3}\d{1,3}(?::\d{2,5})?\b/g, '[IP-PROTECTED]')
      : val;
    const event = {
      id: `HIST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: maskIp(action),
      refId: refId || 'N/A',
      actor: maskIp(actor || 'System'),
      details: maskIp(details),
      status
    };
    data.auditHistory.unshift(event);
    this.save(data);
    return event;
  },

  updateAuditHistoryStatus(historyId, newStatus, optionalNote = '') {
    const data = this.get();
    if (!data.auditHistory) data.auditHistory = [...INITIAL_DATA.auditHistory];
    const item = data.auditHistory.find(h => h.id === historyId);
    if (!item) return { success: false, message: 'Audit history record not found.' };

    const oldStatus = item.status;
    item.status = newStatus;

    if (optionalNote) {
      item.details = `${item.details} • [Admin Note: ${optionalNote}]`;
    }

    this.save(data);
    return { success: true, item, oldStatus, newStatus };
  },

  changePassword(userId, currentPassword, newPassword) {
    const data = this.get();
    if (!data.users) data.users = [...INITIAL_DATA.users];
    const uIdx = data.users.findIndex(u => u.id === userId || (userId === 'admin' && u.role === 'admin'));
    if (uIdx !== -1) {
      if (data.users[uIdx].password !== currentPassword) {
        return { success: false, message: 'Current password does not match.' };
      }
      data.users[uIdx].password = newPassword;
      this.save(data);
      this.setCurrentUser(data.users[uIdx]);
      this.logHistory('Password Change', data.users[uIdx].id, data.users[uIdx].name, `Password updated successfully for account (${data.users[uIdx].email}).`, 'Success');
      return { success: true };
    }
    return { success: false, message: 'User not found.' };
  },

  verifyAdminPassword(inputPassword, actionLabel = 'Administrative Deletion') {
    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      const rateCheck = window.MPRSessionSecurity.checkRateLimit('admin_auth');
      if (!rateCheck.allowed) {
        return { valid: false, message: rateCheck.message };
      }
    }
    const rawPw = String(inputPassword || '');
    if (!rawPw.trim()) {
      return { valid: false, message: 'Administrator password is required to authorize this action.' };
    }
    const data = this.get();
    const users = data.users || INITIAL_DATA.users || [];
    const curUser = this.getCurrentUser();
    const adminUser = users.find(u => u.role === 'admin' || u.username === 'admin' || u.id === 'admin') ||
      (curUser && curUser.role === 'admin' ? curUser : null);

    const validPasswords = new Set(['admin']);
    if (adminUser && adminUser.password) {
      validPasswords.add(String(adminUser.password));
    }
    if (curUser && curUser.role === 'admin' && curUser.password) {
      validPasswords.add(String(curUser.password));
    }

    if (validPasswords.has(rawPw) || validPasswords.has(rawPw.trim())) {
      if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
        window.MPRSessionSecurity.resetRateLimit('admin_auth');
      }
      return { valid: true };
    }

    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      const lockInfo = window.MPRSessionSecurity.recordFailedAttempt('admin_auth', actionLabel);
      if (lockInfo && lockInfo.locked) {
        return { valid: false, message: lockInfo.message };
      }
    }

    this.logHistory(
      'Security Authorization Failed',
      'SEC-AUTH',
      (curUser && curUser.name) || 'Admin Console',
      `Failed administrator password verification while attempting: ${actionLabel}. Action was blocked.`,
      'Flagged'
    );

    return {
      valid: false,
      message: 'Incorrect administrator password. Action denied for security.'
    };
  },

  get() {
    let raw = localStorage.getItem(MPR_STORAGE_KEY);
    // Automatic recovery from Data Retention Backup Snapshot if primary key is missing
    if (!raw) {
      const backupRaw = localStorage.getItem('mprbms_retention_backup_v1');
      if (backupRaw) {
        localStorage.setItem(MPR_STORAGE_KEY, backupRaw);
        raw = backupRaw;
      }
    }
    if (!raw) {
      localStorage.removeItem('mprbms_app_data_v1');
      this.reset();
      return JSON.parse(localStorage.getItem(MPR_STORAGE_KEY));
    }
    try {
      const data = JSON.parse(raw);
      const repairedData = repairLegacyText(data);
      if (!repairedData.auditHistory || repairedData.auditHistory.length === 0) {
        repairedData.auditHistory = [...INITIAL_DATA.auditHistory];
      }
      if (!repairedData.reservations || repairedData.reservations.length === 0) {
        repairedData.reservations = [...INITIAL_DATA.reservations];
      }
      // Customer accounts purge migration: remove all existing test customer accounts
      if (localStorage.getItem('mpr_purge_all_customers_v2026') !== 'true') {
        repairedData.customers = [];
        if (repairedData.users) {
          repairedData.users = repairedData.users.filter(u => u.role === 'admin' || u.id === 'admin' || u.username === 'admin' || u.id === 'USR-ADMIN');
        }
        if (repairedData.customerChats) {
          repairedData.customerChats = [];
        }
        const curUserRaw = localStorage.getItem('mprbms_current_user_v1');
        if (curUserRaw) {
          try {
            const u = JSON.parse(curUserRaw);
            if (u.role !== 'admin' && u.id !== 'admin' && u.username !== 'admin') {
              localStorage.removeItem('mprbms_current_user_v1');
              localStorage.removeItem('mprbms_authenticated_v1');
            }
          } catch (e) { }
        }
        localStorage.setItem('mpr_purge_all_customers_v2026', 'true');
        localStorage.setItem(MPR_STORAGE_KEY, JSON.stringify(repairedData));
      } else if (repairedData.customers) {
        const demoEmails = ['maria.santos@gmail.com', 'maria.santos@yahoo.com', 'carlos.mendoza@yahoo.com', 'carlos.mendoza@gmail.com', 'arlene.cruz@outlook.com', 'juan.delacruz@gmail.com'];
        // Filter out legacy demo seed emails and unrecorded customers (must have recorded contact number and recorded booking)
        const filtered = repairedData.customers.filter(c => {
          if (!c || !c.name) return false;
          if (demoEmails.includes((c.email || '').toLowerCase())) return false;
          const hasPhone = !!(c.phone && c.phone.trim() && c.phone.trim().toUpperCase() !== 'N/A');
          const hasBookings = (c.totalBookings && c.totalBookings > 0) || (repairedData.reservations || []).some(r =>
            (c.userId && r.userId === c.userId) ||
            (hasPhone && r.phone === c.phone) ||
            (c.email && r.email && c.email.toLowerCase() === r.email.toLowerCase())
          );
          return hasPhone && hasBookings;
        });
        if (filtered.length !== repairedData.customers.length) {
          repairedData.customers = filtered;
          localStorage.setItem(MPR_STORAGE_KEY, JSON.stringify(repairedData));
        }
      }
      if (!repairedData.customerChats || repairedData.customerChats.length === 0) {
        repairedData.customerChats = [...INITIAL_DATA.customerChats];
      }
      if (repairedData.users) {
        // Enforce strictly 1 admin account with username "admin" and password "admin"
        // Remove any other admin accounts
        repairedData.users = repairedData.users.filter(u => u.role !== 'admin' || u.id === 'admin' || u.username === 'admin' || u.id === 'USR-ADMIN');
        let adminUser = repairedData.users.find(u => u.role === 'admin' || u.username === 'admin' || u.id === 'admin' || u.id === 'USR-ADMIN');
        if (!adminUser) {
          adminUser = {
            id: "admin",
            userRef: "admin",
            username: "admin",
            name: "Admin",
            email: "admin@michaelsresort.com",
            phone: "(0916) 520 3311",
            password: "admin",
            role: "admin",
            address: "Palmera Spring 4, Caloocan City"
          };
          repairedData.users.unshift(adminUser);
        } else {
          adminUser.id = "admin";
          adminUser.userRef = "admin";
          adminUser.username = "admin";
          adminUser.name = "Admin";
          adminUser.password = "admin";
          adminUser.role = "admin";
          adminUser.email = "admin@michaelsresort.com";
        }
      }
      if (repairedData.auditHistory) {
        repairedData.auditHistory.forEach(h => {
          if (h.actor && h.actor.includes('Michael Ramos')) {
            h.actor = h.actor.replace('Michael Ramos', 'Frances Claire');
          }
          if (h.details && h.details.includes('Michael Ramos')) {
            h.details = h.details.replace('Michael Ramos', 'Frances Claire');
          }
        });
      }
      if (repairedData.customerChats) {
        repairedData.customerChats.forEach(c => {
          if (c.messages) {
            c.messages.forEach(m => {
              if (m.sender === 'admin' && m.senderName && m.senderName.includes('Michael Ramos')) {
                m.senderName = m.senderName.replace('Michael Ramos', 'Frances Claire');
              }
              if (m.text && m.text.includes('Michael Ramos')) {
                m.text = m.text.replace('Michael Ramos', 'Frances Claire');
              }
            });
          }
        });
      }
      if (repairedData.users) {
        repairedData.users.forEach(u => {
          if (u.email && (u.email.endsWith('.user') || u.email.includes('@facebook'))) {
            u.email = '';
          }
        });
      }
      if (repairedData.customers) {
        repairedData.customers.forEach(c => {
          if (c.email && (c.email.endsWith('.user') || c.email.includes('@facebook'))) {
            c.email = '';
          }
        });
      }
      if (repairedData.notifications && Array.isArray(repairedData.notifications)) {
        repairedData.notifications.forEach(n => {
          if ((n.channel || '').toLowerCase().includes('whatsapp')) {
            n.channel = 'SMS Gateway';
          }
          if (n.message && typeof n.message === 'string' && /whatsapp/i.test(n.message)) {
            n.message = n.message.replace(/whatsapp/gi, 'SMS');
          }
        });
      }
      if (JSON.stringify(repairedData) !== JSON.stringify(data)) {
        localStorage.setItem(MPR_STORAGE_KEY, JSON.stringify(repairedData));
      }
      return repairedData;
    } catch (e) {
      this.reset();
      return INITIAL_DATA;
    }
  },

  save(data) {
    const serialized = JSON.stringify(data);
    localStorage.setItem(MPR_STORAGE_KEY, serialized);
    // Redundant Data Retention Snapshot Backup (localStorage + IndexedDB)
    try {
      localStorage.setItem('mprbms_retention_backup_v1', serialized);
      if (typeof window !== 'undefined' && window.MPRRetention) {
        window.MPRRetention.mirrorStoreToIndexedDB(data);
      }
    } catch (e) { }
    window.dispatchEvent(new CustomEvent('mpr-data-changed', { detail: data }));
  },

  reset() {
    localStorage.removeItem('mprbms_app_data_v1');
    localStorage.setItem(MPR_STORAGE_KEY, JSON.stringify(INITIAL_DATA));
    window.dispatchEvent(new CustomEvent('mpr-data-changed', { detail: INITIAL_DATA }));
  },

  // Check if date is booked (strictly 1 private reservation per date)
  isDateBooked(dateString, excludeId = null) {
    const data = this.get();
    return data.reservations.some(r =>
      r.date === dateString &&
      r.status !== 'Cancelled' &&
      r.id !== excludeId
    );
  },

  getReservationByDate(dateString) {
    const data = this.get();
    return data.reservations.find(r => r.date === dateString && r.status !== 'Cancelled');
  },

  isGcashRefUsed(refNumber) {
    const clean = String(refNumber || '').trim().toUpperCase();
    if (!clean) return false;
    const data = this.get();
    const usedInRes = (data.reservations || []).some(r =>
      r && r.status !== 'Cancelled' && r.paymentStatus !== 'Refunded' &&
      String(r.gcashRefNumber || '').trim().toUpperCase() === clean
    );
    if (usedInRes) return true;
    return (data.payments || []).some(p =>
      p && p.status !== 'Refunded' &&
      String(p.transactionReference || '').trim().toUpperCase() === clean
    );
  },

  addReservation(resObj) {
    const user = this.getCurrentUser();
    if (!user || (user.role !== 'admin' && resObj.userId !== user.id)) return null;

    if (window.MPRSecurity) {
      const threat = window.MPRSecurity.inspectPayload(resObj, 'Reservation Submission');
      if (threat) {
        window.MPRSecurity.logSecurityIncident(threat, 'Reservation Creation');
        window.MPRSecurity.notifyBlocked(threat);
        return null;
      }
    }

    const data = this.get();
    if (!data.reservations) data.reservations = [];
    if (!data.customers) data.customers = [];
    if (!data.payments) data.payments = [];

    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);

    // Ensure complete, normalized reservation fields for both Customer Portal and Admin Walk-In
    resObj.id = resObj.id || resObj.bookingRef || `MPR-${year}-${rand}`;
    resObj.receiptId = resObj.receiptId || resObj.receiptNo || `RCPT-${resObj.id.replace('MPR-', '')}`;
    resObj.receiptNo = resObj.receiptId;
    resObj.totalAmount = Number(resObj.totalAmount) || 5500;

    const isFull = resObj.paymentType === 'full' || resObj.paymentStatus === 'Paid' || Number(resObj.amountPaid) >= resObj.totalAmount;
    resObj.amountPaid = isFull ? resObj.totalAmount : 1500;
    resObj.balance = resObj.balance != null ? Number(resObj.balance) : Math.max(0, resObj.totalAmount - resObj.amountPaid);
    resObj.balanceRemaining = resObj.balance;
    resObj.paymentType = isFull ? 'full' : 'downpayment';
    resObj.paymentMethod = resObj.paymentMethod || 'GCash';
    resObj.paymentStatus = resObj.paymentStatus || (isFull ? 'Paid' : 'Pending Balance');
    resObj.status = resObj.status || (user.role === 'admin' ? 'Confirmed' : 'Pending');
    resObj.timeSlot = resObj.timeSlot || '8:00 AM – 8:00 PM (12 Hours)';
    resObj.guests = Math.min(30, Math.max(1, Number(resObj.guests) || 15));
    resObj.createdAt = resObj.createdAt || new Date().toISOString().replace('T', ' ').substring(0, 16);
    resObj.gcashRefNumber = resObj.gcashRefNumber || (resObj.paymentMethod === 'GCash' ? `GC-${Date.now()}` : `CASH-${year}-${rand}`);
    resObj.idType = resObj.idType || (user.role === 'admin' ? 'Walk-in / Frontdesk Verified ID' : 'Philippine National ID');
    resObj.validIdUrl = resObj.validIdUrl || 'assets/images/resort_common.jpg';
    resObj.proofOfPaymentUrl = resObj.proofOfPaymentUrl || 'assets/images/resort_hero.jpg';

    const rawEmail = (resObj.email || '').trim();
    const isGenericWalkInEmail = !rawEmail ||
      rawEmail.toLowerCase() === 'walkin@guest.com' ||
      rawEmail.toLowerCase() === 'walkin@michaelsresort.com';
    const isGenericWalkInUser = !resObj.userId ||
      resObj.userId === 'USR-ADMIN' ||
      resObj.userId === 'USR-WALKIN' ||
      resObj.userId === 'USR-GUEST';

    const existingCust = data.customers.find(c =>
      (!isGenericWalkInUser && c.userId && c.userId === resObj.userId) ||
      (!isGenericWalkInEmail && c.email && c.email.toLowerCase() === rawEmail.toLowerCase()) ||
      (resObj.phone && c.phone && c.phone === resObj.phone)
    );

    if (existingCust) {
      resObj.userId = (!isGenericWalkInUser && resObj.userId) ? resObj.userId : (existingCust.userId || `USR-WALKIN-${year}-${rand}`);
      resObj.email = !isGenericWalkInEmail ? rawEmail : (existingCust.email || `walkin.${(resObj.phone || '').replace(/\D/g, '') || rand}@guest.michaelsresort.com`);
      existingCust.userId = resObj.userId;
      existingCust.name = resObj.customerName;
      existingCust.phone = resObj.phone;
      if (!isGenericWalkInEmail) existingCust.email = rawEmail;
      existingCust.totalBookings = (Number(existingCust.totalBookings) || 0) + 1;
      existingCust.totalSpent = (Number(existingCust.totalSpent) || 0) + (resObj.paymentStatus === 'Paid' ? resObj.totalAmount : resObj.amountPaid);
      existingCust.lastBookingDate = resObj.date;
    } else {
      if (isGenericWalkInUser) {
        resObj.userId = `USR-WALKIN-${year}-${rand}`;
      }
      if (isGenericWalkInEmail) {
        const phoneDigits = (resObj.phone || '').replace(/\D/g, '') || String(rand);
        resObj.email = `walkin.${phoneDigits}@guest.michaelsresort.com`;
      }
      let nextCustNum = data.customers.length + 1;
      let newCustId = `CUST-${String(nextCustNum).padStart(3, '0')}`;
      while (data.customers.some(c => c.id === newCustId || c.customerRef === newCustId)) {
        nextCustNum++;
        newCustId = `CUST-${String(nextCustNum).padStart(3, '0')}`;
      }
      data.customers.push({
        id: newCustId,
        customerRef: newCustId,
        userId: resObj.userId,
        name: resObj.customerName,
        phone: resObj.phone,
        email: resObj.email,
        address: resObj.address || "Metro Manila / Rizal",
        totalBookings: 1,
        totalSpent: (resObj.paymentStatus === 'Paid' ? resObj.totalAmount : resObj.amountPaid),
        lastBookingDate: resObj.date,
        status: "Active Customer"
      });
    }

    data.reservations.unshift(resObj);

    // Record local payment entry immediately so Admin Payments & Receipts stay in sync
    const localPayRef = `PAY-${year}-${rand}`;
    data.payments.unshift({
      id: localPayRef,
      paymentRef: localPayRef,
      bookingRef: resObj.id,
      customerName: resObj.customerName,
      amount: resObj.amountPaid,
      paymentType: resObj.paymentType,
      paymentMethod: resObj.paymentMethod,
      transactionReference: resObj.gcashRefNumber,
      status: resObj.paymentStatus,
      createdAt: resObj.createdAt
    });

    // Build detailed yet compact (<=2 GSM-7 segments) corporate confirmation SMS for reliable carrier delivery
    const resortName = (data.resort && data.resort.name) ? data.resort.name : "Michael's Private Resort";
    const resortLocation = (data.resort && data.resort.location) ? data.resort.location : "Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City";
    const resortPhone = (data.resort && data.resort.contactPhone) ? data.resort.contactPhone : "(0916) 520 3311";

    const paySummary = isFull
      ? `Paid: PHP ${resObj.amountPaid.toLocaleString('en-PH')} (${resObj.paymentMethod || 'GCash'}) | Bal: PHP 0`
      : `Paid: PHP ${resObj.amountPaid.toLocaleString('en-PH')} (${resObj.paymentMethod || 'GCash'}) | Bal: PHP ${resObj.balance.toLocaleString('en-PH')} (at check-in)`;

    const detailedSmsMessage = `${resortName.toUpperCase()} - Confirmed\nDear ${resObj.customerName},\nRef: ${resObj.id}\nDate: ${resObj.date} (8AM-8PM, ${resObj.guests} pax)\n${paySummary}\nLoc: ${resortLocation}\nGate Pass: Show this SMS. Info: ${resortPhone}`;

    const waPayInfo = isFull
      ? `• *Payment:* ₱${resObj.amountPaid.toLocaleString('en-PH')} (Full Payment via ${resObj.paymentMethod || 'GCash'})\n• *Remaining Balance:* ₱0 (Fully Settled)`
      : `• *Payment:* ₱${resObj.amountPaid.toLocaleString('en-PH')} (Downpayment via ${resObj.paymentMethod || 'GCash'})\n• *Remaining Balance:* ₱${resObj.balance.toLocaleString('en-PH')} (Payable upon check-in)`;

    const gcashRef = resObj.gcashRefNumber ? ` (Ref: ${resObj.gcashRefNumber})` : '';

    const detailedWaMessage = `🌴 *MICHAEL'S PRIVATE RESORT* 🌴\n*Official Booking Confirmation & Digital Gate Pass*\n\nHello *${resObj.customerName}*, your private resort reservation has been verified and *CONFIRMED*!\n\n📋 *Reservation Details:*\n• *Booking Ref:* ${resObj.id}\n• *Receipt No:* ${resObj.receiptId || ('RCPT-' + resObj.id)}\n• *Reserved Date:* ${resObj.date}\n• *Schedule:* 8:00 AM – 8:00 PM (12-Hour Exclusive Day Use)\n• *Guests:* ${resObj.guests} Persons\n• *Total Rental Fee:* ₱5,500\n${waPayInfo}${gcashRef}\n\n✨ *Availed Amenities & Resort Inclusions:*\n✔ Exclusive Swimming Pool & Adult/Kiddie Jacuzzi\n✔ Air-conditioned Pavilion & Master Bedroom Suite\n✔ Unlimited Videoke Sound System & Billiards Table\n✔ Fully-equipped Kitchen (Stove, Refrigerator, BBQ Charcoal Grill)\n✔ High-speed Guest WiFi & Secured On-site Parking\n\n📍 *Resort Location & Check-In:*\nAntipolo City, Rizal (Waze / Google Maps: *Michael's Private Resort Antipolo*)\n*Gate Pass Code:* *${resObj.id}*\n_Please present this message to resort security upon gate arrival._\n\nThank you for booking with Michael's Private Resort! Have a wonderful day-use stay! 🏊‍♂️✨`;

    // Add SMS log
    const sms = {
      id: `SMS-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      type: "Booking Confirmation",
      recipient: resObj.customerName,
      phone: resObj.phone,
      channel: "SMS Gateway",
      message: detailedSmsMessage,
      status: "Sent",
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    data.notifications.unshift(sms);

    const isWalkInByAdmin = user.role === 'admin' && resObj.status === 'Confirmed';

    // Add Admin Alert
    data.adminAlerts.unshift({
      id: `ALT-${Date.now()}`,
      title: isWalkInByAdmin ? "Walk-In / Phone Booking Recorded" : "New Reservation Submitted",
      message: isWalkInByAdmin
        ? `Staff confirmed walk-in reservation for ${resObj.customerName} on ${resObj.date}. Ref: ${resObj.id} (${paySummary}).`
        : `${resObj.customerName} submitted a reservation for ${resObj.date}. Ref: ${resObj.id}. Awaiting admin confirmation.`,
      time: "Just now",
      type: "booking",
      unread: true
    });

    if (!data.auditHistory) data.auditHistory = [];
    data.auditHistory.unshift({
      id: `HIST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: isWalkInByAdmin ? "Walk-In Booking" : "New Booking",
      refId: resObj.id,
      actor: isWalkInByAdmin ? `${user.name || 'Admin'} (for ${resObj.customerName})` : resObj.customerName,
      details: `${isWalkInByAdmin ? 'Recorded walk-in/phone' : 'Submitted'} reservation for ${resObj.date} (8AM-8PM, ${resObj.guests} guests). Paid ₱${resObj.amountPaid.toLocaleString('en-PH')} (${isFull ? 'Full' : 'Downpayment'}) via ${resObj.paymentMethod}. ${resObj.gcashRefNumber ? 'Ref: ' + resObj.gcashRefNumber : ''}`,
      status: resObj.status || "Pending"
    });

    this.save(data);
    this.syncVerificationProofsToCloud(data);

    // Sync to TiDB Cloud microservices in background
    if (window.MPRApi) {
      // 1. Sync Customer profile directly to TiDB Cloud customer-service
      MPRApi.upsertCustomer({
        userId: resObj.userId,
        name: resObj.customerName,
        phone: resObj.phone,
        email: resObj.email,
        address: resObj.address || "Metro Manila / Rizal",
        spentAmount: resObj.amountPaid,
        bookingDate: resObj.date
      }).then(cRes => {
        console.log('[TiDB Cloud] Customer profile synced to database:', cRes);
      }).catch(err => console.warn('[TiDB Cloud] Customer sync note:', err));

      // 2. Dispatch booking confirmation SMS (avoid double-sending when backend gateway is online)
      const smsCfg = this.getSmsGatewayConfig();
      if (window.MPRApi && MPRApi.online) {
        MPRApi.sendSms({
          recipient: resObj.customerName,
          phone: resObj.phone,
          type: 'Booking Confirmation',
          message: detailedSmsMessage,
          provider: smsCfg.provider || 'TextBee',
          deviceId: smsCfg.deviceId || '',
          apiKey: smsCfg.apiKey || '',
          senderId: smsCfg.senderName || 'MICHAELS'
        }).catch(() => this.dispatchSmsByProvider(resObj.phone, detailedSmsMessage, smsCfg));
      } else {
        this.dispatchSmsByProvider(resObj.phone, detailedSmsMessage, smsCfg);
      }

      // 3. Sync Reservation directly to TiDB Cloud reservation-service
      MPRApi.createReservation(resObj).then(async (res) => {
        const liveBookingRef = (res && res.data && (res.data.id || res.data.bookingRef)) ? (res.data.id || res.data.bookingRef) : resObj.id;
        console.log('[TiDB Cloud] Live booking synced:', liveBookingRef);

        // Ensure Confirmed status is persisted in TiDB Cloud for Admin Walk-in bookings
        if (resObj.status === 'Confirmed' && (!res || !res.data || res.data.status !== 'Confirmed')) {
          try {
            await MPRApi.updateReservationStatus(liveBookingRef, 'Confirmed', resObj.paymentStatus);
          } catch (statusErr) {
            console.warn('[TiDB Cloud] Status confirmation sync note:', statusErr);
          }
        }

        // 4. Sync Payment and Receipt directly to TiDB Cloud payment-service
        MPRApi.processPayment({
          bookingRef: liveBookingRef,
          customerName: resObj.customerName,
          email: resObj.email,
          phone: resObj.phone,
          reservationDate: resObj.date,
          amount: resObj.amountPaid,
          paymentType: resObj.amountPaid >= resObj.totalAmount ? 'full' : 'downpayment',
          paymentMethod: resObj.paymentMethod || 'GCash',
          transactionReference: resObj.gcashRefNumber || `GC-${Date.now()}`
        }).then(pRes => {
          console.log('[TiDB Cloud] Live payment and receipt saved to database:', pRes);
          window.dispatchEvent(new CustomEvent('mpr-backend-sync-complete'));
        }).catch(err => console.warn('[TiDB Cloud] Payment sync note:', err));
      }).catch(err => {
        console.warn('[TiDB Cloud] Booking sync fallback:', err);
        // Direct payment fallback attempt
        MPRApi.processPayment({
          bookingRef: resObj.id,
          customerName: resObj.customerName,
          email: resObj.email,
          phone: resObj.phone,
          reservationDate: resObj.date,
          amount: resObj.amountPaid,
          paymentType: resObj.amountPaid >= resObj.totalAmount ? 'full' : 'downpayment',
          paymentMethod: resObj.paymentMethod || 'GCash',
          transactionReference: resObj.gcashRefNumber || `GC-${Date.now()}`
        }).catch(console.warn);
      });
    }

    return resObj;
  },

  updateReservation(id, updates) {
    const user = this.getCurrentUser();
    if (!user) return null;

    const data = this.get();
    const idx = data.reservations.findIndex(r => r.id === id);
    if (idx !== -1) {
      const reservation = data.reservations[idx];
      const isOwner = user.role === 'admin' ||
        reservation.userId === user.id ||
        reservation.email?.toLowerCase() === user.email?.toLowerCase() ||
        (user.phone && reservation.phone === user.phone);
      if (!isOwner) return null;

      const prevRes = { ...data.reservations[idx] };
      const prevStatus = prevRes.status;
      const prevPaymentStatus = prevRes.paymentStatus;
      const prevAmountPaid = Number(prevRes.amountPaid) || 0;
      const resortPhone = (data.resort && data.resort.contactPhone) ? data.resort.contactPhone : '(0916) 520 3311';

      data.reservations[idx] = { ...data.reservations[idx], ...updates };
      const updatedRes = data.reservations[idx];
      const pendingSms = [];

      if (!data.auditHistory) data.auditHistory = [];

      // If cancelled or rejected, queue SMS + alert + audit
      if (updates.status === 'Cancelled' && prevStatus !== 'Cancelled') {
        const isRejected = Boolean(updates.isRejected || /reject/i.test(updates.cancellationReason || ''));
        const reason = updates.cancellationReason || (isRejected ? 'Rejected by administrator' : 'Cancelled upon request');
        const cancelSms = isRejected
          ? `MICHAEL'S PRIVATE RESORT - Reservation Declined\n\nDear ${updatedRes.customerName},\nWe regret to inform you that your reservation could not be accommodated.\n\nReference No.: ${id}\nReserved Date: ${updatedRes.date} (8:00 AM - 8:00 PM)\nReason: ${reason}\n\nFor assistance or rebooking, please contact ${resortPhone}.`
          : `MICHAEL'S PRIVATE RESORT - Reservation Cancelled\n\nDear ${updatedRes.customerName},\nThis confirms that your reservation has been cancelled.\n\nReference No.: ${id}\nReserved Date: ${updatedRes.date} (8:00 AM - 8:00 PM)\nReason: ${reason}\n\nFor inquiries, please contact ${resortPhone}.`;

        if (updatedRes.phone && updatedRes.phone !== 'N/A') {
          pendingSms.push({
            recipient: updatedRes.customerName,
            phone: updatedRes.phone,
            type: isRejected ? 'Reservation Rejected' : 'Cancellation Notification',
            message: cancelSms,
            bookingRef: id
          });
        }

        data.adminAlerts.unshift({
          id: `ALT-${Date.now()}`,
          title: isRejected ? 'Reservation Rejected' : 'Reservation Cancelled',
          message: `${updatedRes.customerName}'s booking ${id} was ${isRejected ? 'rejected' : 'cancelled'}.`,
          time: 'Just now',
          type: 'cancel',
          unread: true
        });

        data.auditHistory.unshift({
          id: `HIST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          action: isRejected ? 'Booking Rejected' : 'Booking Cancelled',
          refId: id,
          actor: updatedRes.customerName,
          details: `${isRejected ? 'Rejected' : 'Cancelled'} booking for ${updatedRes.date}. Reason: ${reason}.`,
          status: 'Cancelled'
        });
      }

      // Send Refund Confirmation SMS whenever marked Refunded (on cancel or payment status update)
      const isNowRefunded = updates.paymentStatus === 'Refunded' || (updates.status === 'Cancelled' && prevAmountPaid > 0);
      if (isNowRefunded && prevPaymentStatus !== 'Refunded' && updatedRes.phone && updatedRes.phone !== 'N/A') {
        const refundAmtText = prevAmountPaid > 0 ? `PHP ${prevAmountPaid.toLocaleString('en-PH')}` : 'Full Eligible Amount';
        const refundMethod = updatedRes.refundGcashNumber ? `GCash (${updatedRes.refundGcashNumber})` : (updatedRes.paymentMethod || 'GCash');
        const refundSms = `MICHAEL'S PRIVATE RESORT - Refund Confirmation\n\nDear ${updatedRes.customerName},\nYour refund for your cancelled reservation has been confirmed and processed.\n\nReference No.: ${id}\nReserved Date: ${updatedRes.date}\nRefund Amount: ${refundAmtText} (via ${refundMethod})\n\nFor questions, please contact ${resortPhone}.`;
        pendingSms.push({
          recipient: updatedRes.customerName,
          phone: updatedRes.phone,
          type: 'Refund Confirmation',
          message: refundSms,
          bookingRef: id
        });
      }

      if (updates.date && updates.date !== prevRes.date) {
        if (updatedRes.phone && updatedRes.phone !== 'N/A') {
          pendingSms.push({
            recipient: updatedRes.customerName,
            phone: updatedRes.phone,
            type: 'Rescheduling Notification',
            message: `MICHAEL'S PRIVATE RESORT - Reschedule Confirmed\n\nDear ${updatedRes.customerName},\nYour reservation (${id}) has been moved to ${updates.date} (8:00 AM - 8:00 PM).\nInfo: ${resortPhone}`,
            bookingRef: id
          });
        }

        data.auditHistory.unshift({
          id: `HIST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          action: "Rescheduled",
          refId: id,
          actor: updatedRes.customerName,
          details: `Rescheduled booking to ${updates.date} (8:00 AM - 8:00 PM).`,
          status: "Confirmed"
        });
      } else if (updates.status && updates.status !== 'Cancelled') {
        if (updates.status === 'Confirmed' && prevStatus !== 'Confirmed' && updatedRes.phone && updatedRes.phone !== 'N/A') {
          const resortName = (data.resort && data.resort.name) ? data.resort.name : "Michael's Private Resort";
          const resortLocation = (data.resort && data.resort.location) ? data.resort.location : 'Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City';
          const paidAmt = Number(updatedRes.amountPaid) || 0;
          const balAmt = Number(updatedRes.balance) || 0;
          const confirmPayLine = balAmt <= 0
            ? `Payment: PHP ${paidAmt.toLocaleString('en-PH')} (Fully Settled | Balance: PHP 0)`
            : `Downpayment: PHP ${paidAmt.toLocaleString('en-PH')} | Balance: PHP ${balAmt.toLocaleString('en-PH')} (Payable upon check-in)`;

          pendingSms.push({
            recipient: updatedRes.customerName,
            phone: updatedRes.phone,
            type: 'Booking Confirmation',
            message: `${resortName.toUpperCase()} - Booking Confirmed by Admin\n\nDear ${updatedRes.customerName},\nYour reservation has been reviewed and CONFIRMED:\n\nReference No.: ${id}\nDate: ${updatedRes.date}\nSchedule: 8:00 AM - 8:00 PM (12-Hr Exclusive Day Use)\nGuests: ${updatedRes.guests || 1} pax\n${confirmPayLine}\nLocation: ${resortLocation}\n\nGate Pass: Present this SMS upon arrival.\nContact: ${resortPhone}`,
            bookingRef: id
          });
        }

        data.auditHistory.unshift({
          id: `HIST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
          timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
          action: "Status Update",
          refId: id,
          actor: user.name || "Admin",
          details: `Updated booking status to ${updates.status}. Payment status: ${updates.paymentStatus || updatedRes.paymentStatus}.`,
          status: updates.status
        });
      }

      const customer = data.customers.find(entry =>
        entry.userId === reservation.userId ||
        entry.email.toLowerCase() === reservation.email?.toLowerCase() ||
        (reservation.phone && entry.phone === reservation.phone)
      );
      if (customer) {
        const customerReservations = data.reservations.filter(entry =>
          entry.userId === reservation.userId ||
          entry.email?.toLowerCase() === reservation.email?.toLowerCase() ||
          (reservation.phone && entry.phone === reservation.phone)
        );
        customer.totalBookings = customerReservations.length;
        customer.totalSpent = customerReservations.reduce((sum, entry) =>
          sum + (entry.paymentStatus === 'Refunded' ? 0 : Number(entry.amountPaid) || 0), 0
        );
        customer.lastBookingDate = customerReservations
          .map(entry => entry.date)
          .sort()
          .at(-1) || null;
      }

      this.save(data);

      // Dispatch queued cancellation / rejection / refund / reschedule SMS to customer phone
      pendingSms.forEach(smsPayload => {
        try {
          this.sendCustomSms(smsPayload);
        } catch (smsErr) {
          console.warn('[SMS Dispatch] Note:', smsErr);
        }
      });

      // Sync updates to TiDB Cloud
      if (window.MPRApi) {
        if (updates.status === 'Cancelled') {
          MPRApi.cancelReservation(id, updates.cancellationReason || 'Cancelled by admin/customer').catch(console.warn);
        } else if (updates.date) {
          MPRApi.rescheduleReservation(id, updates.date, 'Rescheduled date').catch(console.warn);
        } else if (updates.status) {
          MPRApi.updateReservationStatus(id, updates.status, updates.paymentStatus || 'Pending Balance').catch(console.warn);
        }
      }

      return data.reservations[idx];
    }
    return null;
  },

  requestReservationChange(id, { type, reason, requestedDate = null, refundGcashNumber = null }) {
    const data = this.get();
    const idx = data.reservations.findIndex(r => r.id === id);
    if (idx === -1) return null;

    const res = data.reservations[idx];
    const isReschedule = type === 'reschedule';
    const isRefund = type === 'refund';
    const pendingAction = isReschedule ? 'reschedule_requested' : (isRefund ? 'refund_requested' : 'cancellation_requested');
    const requestTypeLabel = isReschedule ? 'Reschedule Request' : (isRefund ? 'Refund Request' : 'Cancellation Request');
    const resortPhone = (data.resort && data.resort.contactPhone) ? data.resort.contactPhone : '(0916) 520 3311';
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const refundAmount = isRefund ? (Number(res.amountPaid) || 0) : 0;

    data.reservations[idx] = {
      ...res,
      pendingAction,
      requestedDate: isReschedule ? requestedDate : null,
      requestedReason: reason,
      refundGcashNumber: isRefund ? (refundGcashNumber || null) : (res.refundGcashNumber || null),
      requestedAt: nowStr
    };

    if (!data.adminAlerts) data.adminAlerts = [];
    if (!data.auditHistory) data.auditHistory = [];
    if (!data.requestReviewLogs) data.requestReviewLogs = [];

    data.requestReviewLogs.unshift({
      id: `REQ-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      bookingRef: id,
      customerName: res.customerName,
      requestType: requestTypeLabel,
      currentDate: res.date,
      requestedDate: isReschedule ? requestedDate : null,
      gcashNumber: isRefund ? (refundGcashNumber || '') : null,
      refundAmount: isRefund ? refundAmount : null,
      reason,
      status: 'Pending Review',
      requestedAt: nowStr,
      reviewedBy: '—',
      reviewedAt: '—'
    });

    const alertMessage = isReschedule
      ? `${res.customerName} (${id}) requested reschedule from ${res.date} to ${requestedDate}. Reason: ${reason}`
      : isRefund
        ? `${res.customerName} (${id}) requested a refund of PHP ${refundAmount.toLocaleString('en-PH')} to GCash ${refundGcashNumber || 'N/A'}. Reason: ${reason}`
        : `${res.customerName} (${id}) requested cancellation for ${res.date}. Reason: ${reason}`;

    data.adminAlerts.unshift({
      id: `ALT-${Date.now()}`,
      title: requestTypeLabel,
      message: alertMessage,
      time: 'Just now',
      type: isReschedule ? 'info' : 'cancel',
      unread: true
    });

    data.auditHistory.unshift({
      id: `HIST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: nowStr,
      action: isReschedule ? 'Reschedule Requested' : (isRefund ? 'Refund Requested' : 'Cancellation Requested'),
      refId: id,
      actor: res.customerName,
      details: isReschedule
        ? `Requested reschedule to ${requestedDate}. Reason: ${reason}. Pending admin review.`
        : isRefund
          ? `Requested refund of PHP ${refundAmount.toLocaleString('en-PH')} to GCash ${refundGcashNumber || 'N/A'}. Reason: ${reason}. Pending admin review.`
          : `Requested cancellation for ${res.date}. Reason: ${reason}. Pending admin review.`,
      status: 'Pending Review'
    });

    this.save(data);
    this.syncReservationRequestsToCloud(data);

    if (window.MPRApi && typeof MPRApi.createAdminAlert === 'function') {
      MPRApi.createAdminAlert({
        title: requestTypeLabel,
        message: alertMessage,
        type: isReschedule ? 'info' : 'cancel'
      }).catch(err => console.warn('[TiDB Cloud] Request alert sync note:', err));
    }

    if (res.phone && res.phone !== 'N/A') {
      const ackMsg = isReschedule
        ? `MICHAEL'S PRIVATE RESORT - Reschedule Request Received\nDear ${res.customerName},\nYour request to move reservation (${id}) to ${requestedDate} is now under admin review.\nInfo: ${resortPhone}`
        : isRefund
          ? `MICHAEL'S PRIVATE RESORT - Refund Request Received\nDear ${res.customerName},\nYour refund request for reservation (${id}) to GCash ${refundGcashNumber || 'N/A'} is now under admin review. Once approved, the admin will send your refund payment ASAP.\nInfo: ${resortPhone}`
          : `MICHAEL'S PRIVATE RESORT - Cancellation Request Received\nDear ${res.customerName},\nYour cancellation request for reservation (${id}) on ${res.date} is now under admin review.\nInfo: ${resortPhone}`;
      try {
        this.sendCustomSms({
          recipient: res.customerName,
          phone: res.phone,
          type: requestTypeLabel,
          message: ackMsg,
          bookingRef: id
        });
      } catch (err) {
        console.warn('[Request SMS] Note:', err);
      }
    }

    return data.reservations[idx];
  },

  reviewReservationRequest(id, decision) {
    const data = this.get();
    const idx = data.reservations.findIndex(r => r.id === id);
    if (idx === -1) return { success: false, message: 'Reservation not found.' };

    const res = data.reservations[idx];
    const actionType = res.pendingAction;
    if (!actionType) return { success: false, message: 'No pending request on this reservation.' };

    const isApprove = decision === 'approve';
    const isReschedule = actionType === 'reschedule_requested';
    const isRefund = actionType === 'refund_requested';
    const requestTypeLabel = isReschedule ? 'Reschedule Request' : (isRefund ? 'Refund Request' : 'Cancellation Request');
    const resortPhone = (data.resort && data.resort.contactPhone) ? data.resort.contactPhone : '(0916) 520 3311';
    const reason = res.requestedReason || 'Reviewed by administrator';
    const targetDate = res.requestedDate;
    const gcashNum = res.refundGcashNumber || '';

    if (isApprove && isReschedule) {
      if (!targetDate || this.isDateBooked(targetDate, id)) {
        return { success: false, message: `Requested date ${targetDate || ''} is no longer available.` };
      }
      this._recordRequestReviewLog(id, 'Reschedule Request', 'Approved', `Rescheduled from ${res.date} to ${targetDate}`, targetDate, reason, res);
      const updated = this.updateReservation(id, {
        date: targetDate,
        pendingAction: null,
        requestedDate: null,
        requestedReason: null,
        requestedAt: null
      });
      return { success: true, reservation: updated, message: `Reschedule request for ${id} approved (${targetDate}). SMS sent!` };
    }

    if (isApprove && isRefund) {
      const prevPaid = Number(res.amountPaid) || 0;
      this._recordRequestReviewLog(
        id,
        'Refund Request',
        'Approved',
        `Refund of PHP ${prevPaid.toLocaleString('en-PH')} approved → GCash ${gcashNum || 'N/A'}`,
        null,
        reason,
        res
      );
      const updated = this.updateReservation(id, {
        status: 'Cancelled',
        paymentStatus: 'Refunded',
        cancellationReason: `Refund Request Approved: ${reason}${gcashNum ? ` (GCash: ${gcashNum})` : ''}`,
        balance: 0,
        pendingAction: null,
        requestedDate: null,
        requestedReason: null,
        requestedAt: null
      });
      return { success: true, reservation: updated, message: `Refund request for ${id} approved (GCash: ${gcashNum || 'N/A'}). SMS sent!` };
    }

    if (isApprove && !isReschedule) {
      const prevPaid = Number(res.amountPaid) || 0;
      this._recordRequestReviewLog(id, 'Cancellation Request', 'Approved', `Cancellation approved${prevPaid > 0 ? ' & refunded' : ''}`, null, reason, res);
      const updated = this.updateReservation(id, {
        status: 'Cancelled',
        paymentStatus: prevPaid > 0 ? 'Refunded' : 'Cancelled',
        cancellationReason: reason,
        balance: 0,
        pendingAction: null,
        requestedDate: null,
        requestedReason: null,
        requestedAt: null
      });
      return { success: true, reservation: updated, message: `Cancellation request for ${id} approved. SMS sent!` };
    }

    // Declined / Cancelled by Admin: clear pending request, log review, and notify customer
    this._recordRequestReviewLog(
      id,
      requestTypeLabel,
      'Request Cancelled',
      isReschedule
        ? `Admin cancelled reschedule request; booking stays on ${res.date}`
        : isRefund
          ? `Admin declined refund request; booking stays on ${res.date}`
          : `Admin cancelled cancellation request; booking stays active on ${res.date}`,
      targetDate,
      reason,
      res
    );
    data.reservations[idx] = {
      ...res,
      pendingAction: null,
      requestedDate: null,
      requestedReason: null,
      refundGcashNumber: null,
      requestedAt: null
    };
    if (!data.auditHistory) data.auditHistory = [];
    data.auditHistory.unshift({
      id: `HIST-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      action: isReschedule ? 'Reschedule Request Declined' : (isRefund ? 'Refund Request Declined' : 'Cancellation Request Declined'),
      refId: id,
      actor: (this.getCurrentUser()?.name) || 'Admin',
      details: `Declined ${isReschedule ? 'reschedule' : (isRefund ? 'refund' : 'cancellation')} request for ${id}. Booking remains active on ${res.date}.`,
      status: res.status
    });
    this.save(data);
    this.syncReservationRequestsToCloud(data);

    if (res.phone && res.phone !== 'N/A') {
      const decMsg = isReschedule
        ? `MICHAEL'S PRIVATE RESORT - Reschedule Request Declined\nDear ${res.customerName},\nYour request to move reservation (${id}) to ${targetDate} was not approved. Your booking remains on ${res.date}.\nInfo: ${resortPhone}`
        : isRefund
          ? `MICHAEL'S PRIVATE RESORT - Refund Request Declined\nDear ${res.customerName},\nYour refund request for reservation (${id}) on ${res.date} was not approved. Your booking remains active.\nInfo: ${resortPhone}`
          : `MICHAEL'S PRIVATE RESORT - Cancellation Request Declined\nDear ${res.customerName},\nYour cancellation request for reservation (${id}) on ${res.date} was not approved. Your booking remains active.\nInfo: ${resortPhone}`;
      try {
        this.sendCustomSms({
          recipient: res.customerName,
          phone: res.phone,
          type: isReschedule ? 'Reschedule Declined' : (isRefund ? 'Refund Declined' : 'Cancellation Declined'),
          message: decMsg,
          bookingRef: id
        });
      } catch (err) {
        console.warn('[Decline Request SMS] Note:', err);
      }
    }

    return { success: true, reservation: data.reservations[idx], message: `Request for ${id} cancelled. Customer notified via SMS.` };
  },

  _recordRequestReviewLog(bookingRef, requestType, status, note, requestedDate, reason, res) {
    const data = this.get();
    if (!data.requestReviewLogs) data.requestReviewLogs = [];
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
    const reviewer = (this.getCurrentUser()?.name) || 'Admin';
    const existing = data.requestReviewLogs.find(
      l => l.bookingRef === bookingRef && l.requestType === requestType && l.status === 'Pending Review'
    );
    if (existing) {
      existing.status = status;
      existing.reviewedBy = reviewer;
      existing.reviewedAt = nowStr;
      existing.note = note;
      if (res?.refundGcashNumber && !existing.gcashNumber) existing.gcashNumber = res.refundGcashNumber;
    } else {
      data.requestReviewLogs.unshift({
        id: `REQ-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        bookingRef,
        customerName: res?.customerName || 'Guest',
        requestType,
        currentDate: res?.date || '',
        requestedDate: requestedDate || null,
        gcashNumber: requestType === 'Refund Request' ? (res?.refundGcashNumber || '') : null,
        refundAmount: requestType === 'Refund Request' ? (Number(res?.amountPaid) || 0) : null,
        reason: reason || '',
        status,
        note,
        requestedAt: res?.requestedAt || nowStr,
        reviewedBy: reviewer,
        reviewedAt: nowStr
      });
    }
    this.save(data);
    this.syncReservationRequestsToCloud(data);
  },

  syncReservationRequestsToCloud(dataArg) {
    if (!window.MPRApi || typeof MPRApi.updateSettings !== 'function') return;
    const data = dataArg || this.get();
    const pendingMap = {};
    (data.reservations || []).forEach(r => {
      if (r && r.id && r.pendingAction && r.status !== 'Cancelled' && r.status !== 'Completed') {
        pendingMap[r.id] = {
          pendingAction: r.pendingAction,
          requestedDate: r.requestedDate || null,
          requestedReason: r.requestedReason || '',
          refundGcashNumber: r.refundGcashNumber || null,
          requestedAt: r.requestedAt || ''
        };
      }
    });
    const logs = (data.requestReviewLogs || []).slice(0, 100);
    MPRApi.updateSettings({
      pendingRequestsMapJson: JSON.stringify(pendingMap),
      requestReviewLogsJson: JSON.stringify(logs)
    }).catch(err => console.warn('[TiDB Cloud] Request sync note:', err));
  },

  syncVerificationProofsToCloud(dataArg) {
    if (!window.MPRApi || typeof MPRApi.updateSettings !== 'function') return;
    const data = dataArg || this.get();
    const proofsMap = {};
    (data.reservations || []).slice(0, 40).forEach(r => {
      if (!r || !r.id) return;
      const hasRealProof = r.proofOfPaymentUrl && !String(r.proofOfPaymentUrl).includes('assets/images/resort_');
      const hasRealId = r.validIdUrl && !String(r.validIdUrl).includes('assets/images/resort_');
      if (hasRealProof || hasRealId || r.gcashRefNumber || r.idType) {
        proofsMap[r.id] = {
          gcashRefNumber: r.gcashRefNumber || '',
          idType: r.idType || '',
          proofOfPaymentUrl: hasRealProof ? r.proofOfPaymentUrl : '',
          validIdUrl: hasRealId ? r.validIdUrl : ''
        };
      }
    });
    MPRApi.updateSettings({
      verificationProofsMapJson: JSON.stringify(proofsMap)
    }).catch(err => console.warn('[TiDB Cloud] Proofs sync note:', err));
  },

  deleteReservation(id) {
    const user = this.getCurrentUser();
    if (!user || user.role !== 'admin') {
      return { success: false, message: 'Administrator privileges required.' };
    }

    const data = this.get();
    const idx = (data.reservations || []).findIndex(r => r.id === id);
    if (idx === -1) {
      return { success: false, message: 'Reservation record not found.' };
    }

    const removed = data.reservations.splice(idx, 1)[0];
    if (removed) {
      this.archiveToRetentionVault('Reservation & Payment', removed, 'Deleted by Administrator');
    }
    if (data.payments) {
      data.payments = data.payments.filter(p => p.bookingRef !== id);
    }

    this.save(data);

    if (window.MPRApi && typeof MPRApi.deleteReservation === 'function') {
      MPRApi.deleteReservation(id).catch(err => console.warn('[TiDB Cloud] Delete reservation sync note:', err));
    }

    return { success: true, message: `Reservation ${id} deleted successfully.` };
  },

  checkAndSendBookingReminders() {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const data = this.get();
    const reservations = Array.isArray(data.reservations) ? data.reservations : [];
    const resortPhone = (data.resort && data.resort.contactPhone) ? data.resort.contactPhone : '(0916) 520 3311';

    const now = new Date();
    const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const msPerDay = 86400000;

    let sentMap = {};
    try {
      sentMap = JSON.parse(localStorage.getItem('mprbms_sent_reminders_v1') || '{}') || {};
    } catch {
      sentMap = {};
    }

    let updated = false;
    reservations.forEach(res => {
      if (!res || !res.id || !res.date || !res.phone || res.phone === 'N/A') return;
      const st = String(res.status || '').toLowerCase();
      if (st === 'cancelled' || st === 'completed' || st === 'rejected') return;

      const parts = String(res.date).split('-').map(Number);
      if (parts.length !== 3 || parts.some(isNaN)) return;
      const resMidnight = new Date(parts[0], parts[1] - 1, parts[2]).getTime();
      const diffDays = Math.round((resMidnight - todayMidnight) / msPerDay);

      if (diffDays < 0 || diffDays > 3) return;
      const key = `${res.id}:${res.date}:D${diffDays}`;
      if (sentMap[key]) return;

      const resortLocation = (data.resort && data.resort.location) ? data.resort.location : 'Blk 11 Lot 1 Beverly Hills St., Palmera Spring 4, Caloocan City';
      const bal = Number(res.balance) || 0;
      const balLine = bal > 0 ? `\nRemaining Balance: PHP ${bal.toLocaleString('en-PH')} (Payable upon check-in)` : '\nPayment Status: Fully Paid (PHP 0 Balance)';

      let type = 'Booking Reminder';
      let msg = '';
      if (diffDays === 0) {
        type = "Today's Check-In Reminder";
        msg = `MICHAEL'S PRIVATE RESORT - Today's Check-In Reminder\n\nDear ${res.customerName},\nYour exclusive day-use reservation is TODAY!\n\nReference No.: ${res.id}\nDate: ${res.date}\nSchedule: 8:00 AM - 8:00 PM (12-Hr Exclusive Day Use)${balLine}\nLocation: ${resortLocation}\n\nPlease present this SMS at the gate. Contact: ${resortPhone}`;
      } else if (diffDays === 1) {
        type = "Tomorrow's Booking Reminder";
        msg = `MICHAEL'S PRIVATE RESORT - Tomorrow's Booking Reminder\n\nDear ${res.customerName},\nThis is a courtesy reminder that your exclusive day-use reservation is TOMORROW.\n\nReference No.: ${res.id}\nDate: ${res.date}\nSchedule: 8:00 AM - 8:00 PM (12-Hr Exclusive Day Use)${balLine}\nLocation: ${resortLocation}\n\nWe look forward to welcoming you. Contact: ${resortPhone}`;
      } else {
        type = `Upcoming Booking Reminder (${diffDays} Days)`;
        msg = `MICHAEL'S PRIVATE RESORT - Upcoming Booking Reminder\n\nDear ${res.customerName},\nYour exclusive day-use reservation is coming up in ${diffDays} days.\n\nReference No.: ${res.id}\nDate: ${res.date}\nSchedule: 8:00 AM - 8:00 PM (12-Hr Exclusive Day Use)${balLine}\nLocation: ${resortLocation}\n\nContact: ${resortPhone}`;
      }

      sentMap[key] = new Date().toISOString();
      updated = true;
      try {
        this.sendCustomSms({
          recipient: res.customerName,
          phone: res.phone,
          type,
          message: msg,
          bookingRef: res.id
        });
      } catch (err) {
        console.warn('[Booking Reminder SMS] Note:', err);
      }
    });

    if (updated) {
      try {
        localStorage.setItem('mprbms_sent_reminders_v1', JSON.stringify(sentMap));
      } catch {
        // Ignore quota errors
      }
    }
  },

  _syncPromise: null,
  _retryAttempts: 0,
  _retryTimer: null,
  _keepAliveTimer: null,

  _scheduleBackendRetry() {
    if (this._retryTimer) return;
    const delays = [1500, 3000, 5000, 8000];
    const delay = delays[Math.min(this._retryAttempts, delays.length - 1)];
    this._retryAttempts += 1;
    this._retryTimer = setTimeout(() => {
      this._retryTimer = null;
      if (window.MPRApi && !MPRApi.online) {
        this.syncWithBackend();
      }
    }, delay);
  },

  startBackendKeepAlive() {
    if (this._keepAliveTimer || typeof window === 'undefined') return;
    window.addEventListener('online', () => {
      if (window.MPRApi && !MPRApi.online) this.syncWithBackend();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible' && window.MPRApi && !MPRApi.online) {
        this.syncWithBackend();
      }
    });
    this._keepAliveTimer = setInterval(async () => {
      if (!window.MPRApi) return;
      if (document.visibilityState === 'hidden') return;
      if (!MPRApi.online) {
        await this.syncWithBackend();
      } else {
        // Lightweight ping to keep Render gateway & TiDB pool warm while portal is open
        await MPRApi.checkHealth();
      }
    }, 45000);
  },

  async syncWithBackend(force = false) {
    if (!window.MPRApi) return false;
    if (this._syncPromise && !force) return this._syncPromise;

    this._syncPromise = (async () => {
      const isOnline = await MPRApi.checkHealth();
      if (!isOnline) {
        console.log('[TiDB Cloud] Backend Gateway waking up or unreachable. Retrying automatically...');
        this.checkAndSendBookingReminders();
        this._scheduleBackendRetry();
        return false;
      }

      this._retryAttempts = 0;
      if (this._retryTimer) {
        clearTimeout(this._retryTimer);
        this._retryTimer = null;
      }

      console.log('[TiDB Cloud] Online! Synchronizing live database state...');
      try {
        const data = this.get();

        // Fetch all TiDB Cloud collections in parallel to minimize initial sync latency
        const [
          resResult,
          custResult,
          payResult,
          facResult,
          setResult,
          smsResult,
          alertResult
        ] = await Promise.all([
          MPRApi.getReservations(),
          MPRApi.getCustomers(),
          MPRApi.getPayments(),
          MPRApi.getFacilities(),
          MPRApi.getSettings(),
          MPRApi.getSmsLogs(),
          MPRApi.getAdminAlerts()
        ]);

        // 1. Sync live reservations from TiDB Cloud
        if (resResult.ok && Array.isArray(resResult.data)) {
          const existingMap = new Map((data.reservations || []).map(item => [item.id, item]));
          const liveReservations = resResult.data.map(r => {
            const prev = existingMap.get(r.id);
            const keepPending = prev && prev.pendingAction && r.status !== 'Cancelled' && r.status !== 'Completed';
            return {
              id: r.id,
              userId: r.userId,
              customerName: r.customerName,
              phone: r.phone,
              email: r.email,
              date: r.date,
              timeSlot: r.sessionHours || '8:00 AM – 8:00 PM (12 Hours)',
              guests: r.guestCount,
              notes: r.specialRequests || '',
              totalAmount: r.totalAmount,
              amountPaid: r.amountPaid,
              balance: r.balance,
              paymentMethod: r.paymentMethod,
              paymentStatus: r.paymentStatus,
              status: r.status,
              receiptId: `RCPT-${(r.id || '').replace('MPR-', '')}`,
              gcashRefNumber: r.gcashRefNumber || prev?.gcashRefNumber || '',
              idType: r.idType || prev?.idType || 'Philippine National ID',
              validIdUrl: r.validIdUrl || prev?.validIdUrl || '',
              proofOfPaymentUrl: r.proofOfPaymentUrl || prev?.proofOfPaymentUrl || '',
              createdAt: r.createdAt,
              pendingAction: keepPending ? prev.pendingAction : null,
              requestedDate: keepPending ? prev.requestedDate : null,
              requestedReason: keepPending ? prev.requestedReason : null,
              requestedAt: keepPending ? prev.requestedAt : null
            };
          });
          data.reservations = liveReservations;
        }

        // 1b. Sync live customers from TiDB Cloud (keep only valid recorded customers)
        if (custResult.ok && Array.isArray(custResult.data)) {
          data.customers = custResult.data
            .filter(c => {
              if (!c || !c.name) return false;
              const hasPhone = !!(c.phone && c.phone.trim() && c.phone.trim().toUpperCase() !== 'N/A');
              const hasBookings = (c.totalBookings && c.totalBookings > 0) || (data.reservations || []).some(r =>
                (c.userId && r.userId === c.userId) ||
                (hasPhone && r.phone === c.phone) ||
                (c.email && r.email && c.email.toLowerCase() === r.email.toLowerCase())
              );
              return hasPhone && hasBookings;
            })
            .map(c => ({
              id: c.id || c.customerRef,
              customerRef: c.id || c.customerRef,
              userId: c.userId,
              name: c.name,
              phone: c.phone,
              email: c.email,
              address: c.address || 'Metro Manila / Rizal',
              totalBookings: c.totalBookings || 0,
              totalSpent: c.totalSpent || 0,
              lastBookingDate: c.lastBookingDate,
              status: c.status || 'Active Customer'
            }));
        }

        // 1c. Sync live payments from TiDB Cloud
        if (payResult.ok && Array.isArray(payResult.data)) {
          data.payments = payResult.data;
        }

        // 2. Sync facilities from TiDB Cloud
        if (facResult.ok && Array.isArray(facResult.data) && facResult.data.length > 0) {
          data.facilities = facResult.data.map(f => ({
            id: f.facilityId,
            name: f.name,
            category: f.category,
            description: f.description,
            status: f.status,
            badge: f.badge,
            image: f.image,
            details: f.details || []
          }));
        }

        // 3. Sync resort settings & persisted customer cancel/reschedule requests from TiDB Cloud
        if (setResult.ok && setResult.data) {
          const { pendingRequestsMapJson, requestReviewLogsJson, verificationProofsMapJson, ...resortOnlySettings } = setResult.data;
          data.resort = { ...data.resort, ...resortOnlySettings };

          if (verificationProofsMapJson) {
            try {
              const cloudProofs = JSON.parse(verificationProofsMapJson);
              if (cloudProofs && typeof cloudProofs === 'object') {
                data.reservations = (data.reservations || []).map(r => {
                  const p = cloudProofs[r.id];
                  if (!p) return r;
                  return {
                    ...r,
                    gcashRefNumber: p.gcashRefNumber || r.gcashRefNumber || '',
                    idType: p.idType || r.idType || 'Philippine National ID',
                    proofOfPaymentUrl: p.proofOfPaymentUrl || r.proofOfPaymentUrl || '',
                    validIdUrl: p.validIdUrl || r.validIdUrl || ''
                  };
                });
              }
            } catch (e) {
              console.warn('[TiDB Cloud] Proofs parse note:', e);
            }
          }

          if (pendingRequestsMapJson) {
            try {
              const cloudReqMap = JSON.parse(pendingRequestsMapJson);
              if (cloudReqMap && typeof cloudReqMap === 'object') {
                data.reservations = (data.reservations || []).map(r => {
                  const cloudReq = cloudReqMap[r.id];
                  if (cloudReq && cloudReq.pendingAction && r.status !== 'Cancelled' && r.status !== 'Completed') {
                    return {
                      ...r,
                      pendingAction: cloudReq.pendingAction,
                      requestedDate: cloudReq.requestedDate || null,
                      requestedReason: cloudReq.requestedReason || '',
                      refundGcashNumber: cloudReq.refundGcashNumber || null,
                      requestedAt: cloudReq.requestedAt || ''
                    };
                  }
                  return r;
                });
              }
            } catch (e) {
              console.warn('[TiDB Cloud] Pending requests parse note:', e);
            }
          }

          if (requestReviewLogsJson) {
            try {
              const cloudLogs = JSON.parse(requestReviewLogsJson);
              if (Array.isArray(cloudLogs)) {
                data.requestReviewLogs = cloudLogs;
              }
            } catch (e) {
              console.warn('[TiDB Cloud] Request review logs parse note:', e);
            }
          }
        }

        // 4. Sync SMS logs & alerts
        if (smsResult.ok && Array.isArray(smsResult.data)) {
          data.notifications = smsResult.data.map(s => ({
            id: s.smsRef,
            type: s.type,
            recipient: s.recipient,
            phone: s.phone,
            channel: s.channel,
            message: s.message,
            status: s.status,
            timestamp: s.createdAt
          }));
        }

        if (alertResult.ok && Array.isArray(alertResult.data)) {
          data.adminAlerts = alertResult.data.map((a, idx) => ({
            id: a.id || a.alertRef || `ALT-${Date.now()}-${idx}`,
            title: a.title || 'System Alert',
            message: a.message || '',
            type: a.type || 'info',
            unread: a.unread !== false,
            time: a.time || a.createdAt || 'Just now'
          }));
        }

        this.save(data);
        window.dispatchEvent(new CustomEvent('mpr-backend-sync-complete'));
        window.dispatchEvent(new CustomEvent('mpr-data-changed'));
        console.log('[TiDB Cloud] Data synchronized successfully with TiDB Cloud!');
        this.checkAndSendBookingReminders();
        return true;
      } catch (err) {
        console.warn('[TiDB Cloud] Sync error:', err);
        return false;
      }
    })();

    try {
      return await this._syncPromise;
    } finally {
      this._syncPromise = null;
    }
  },

  getCustomerChats() {
    const data = this.get();
    if (!data.customerChats) {
      data.customerChats = [...INITIAL_DATA.customerChats];
      this.save(data);
    }
    return data.customerChats;
  },

  getOrCreateChat(userOrGuest) {
    const data = this.get();
    if (!data.customerChats) data.customerChats = [...INITIAL_DATA.customerChats];

    const userId = userOrGuest?.id || userOrGuest?.userId || null;
    const email = (userOrGuest?.email || '').trim().toLowerCase();
    let guestId = (!userId && !email) ? localStorage.getItem('mprbms_guest_chat_id') : null;
    if (!userId && !email && !guestId) {
      guestId = `GUEST-${Date.now()}`;
      localStorage.setItem('mprbms_guest_chat_id', guestId);
    }

    let chat = data.customerChats.find(c => {
      if (userId && c.userId === userId) return true;
      if (email && c.email && c.email.toLowerCase() === email) return true;
      if (guestId && c.id === guestId) return true;
      return false;
    });

    if (!chat) {
      const now = new Date();
      const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      const dateStr = now.toISOString().split('T')[0];
      const name = (userOrGuest?.name || 'Guest Customer').trim();
      chat = {
        id: guestId || `CHAT-${Date.now()}`,
        userId: userId || null,
        customerName: name,
        phone: (userOrGuest?.phone || '').trim(),
        email: email || '',
        status: 'open',
        unreadAdmin: 0,
        unreadCustomer: 0,
        lastUpdated: `${dateStr} ${timeStr}`,
        messages: [
          {
            id: `msg_welcome_${Date.now()}`,
            sender: 'admin',
            senderName: 'Admin Frances Claire',
            text: `Hello ${name !== 'Guest Customer' ? name : 'there'}! I am Frances Claire, owner of Michael’s Private Resort. How can I help you with your inquiry or private booking today? Feel free to ask me anything.`,
            time: timeStr,
            date: dateStr
          }
        ]
      };
      data.customerChats.unshift(chat);
      this.save(data);
    }
    return chat;
  },

  sendCustomerChatMessage(chatId, text, customerInfo = null) {
    const data = this.get();
    if (!data.customerChats) data.customerChats = [...INITIAL_DATA.customerChats];

    let chat = data.customerChats.find(c => c.id === chatId);
    if (!chat) {
      chat = this.getOrCreateChat(customerInfo);
    }

    if (customerInfo) {
      if (customerInfo.name && (!chat.customerName || chat.customerName === 'Guest Customer')) {
        chat.customerName = customerInfo.name.trim();
      }
      if (customerInfo.phone && !chat.phone) chat.phone = customerInfo.phone.trim();
      if (customerInfo.email && !chat.email) chat.email = customerInfo.email.trim();
      if (customerInfo.id && !chat.userId) chat.userId = customerInfo.id;
    }

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toISOString().split('T')[0];
    const newMsg = {
      id: `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      sender: 'customer',
      senderName: chat.customerName || 'Customer',
      text: text.trim(),
      time: timeStr,
      date: dateStr
    };

    chat.messages.push(newMsg);
    chat.lastUpdated = `${dateStr} ${timeStr}`;
    chat.status = 'waiting_admin';
    chat.unreadAdmin = (chat.unreadAdmin || 0) + 1;

    // Create admin alert
    if (!data.adminAlerts) data.adminAlerts = [];
    data.adminAlerts.unshift({
      id: `ALT-CHAT-${Date.now()}`,
      title: `💬 Inquiry from ${chat.customerName}`,
      message: text.length > 70 ? `${text.substring(0, 70)}...` : text,
      time: 'Just now',
      type: 'chat',
      unread: true,
      chatId: chat.id
    });

    this.save(data);
    return { chat, message: newMsg };
  },

  sendAdminChatMessage(chatId, text, adminName = 'Admin Frances Claire') {
    const data = this.get();
    if (!data.customerChats) data.customerChats = [...INITIAL_DATA.customerChats];

    const chat = data.customerChats.find(c => c.id === chatId);
    if (!chat) return null;

    const now = new Date();
    const timeStr = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const dateStr = now.toISOString().split('T')[0];
    const newMsg = {
      id: `msg_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      sender: 'admin',
      senderName: adminName,
      text: text.trim(),
      time: timeStr,
      date: dateStr
    };

    chat.messages.push(newMsg);
    chat.lastUpdated = `${dateStr} ${timeStr}`;
    chat.status = 'replied';
    chat.unreadAdmin = 0;
    chat.unreadCustomer = (chat.unreadCustomer || 0) + 1;

    // Dispatch notification to customer's account/inbox
    if (!data.notifications) data.notifications = [];
    data.notifications.unshift({
      id: `SMS-${new Date().getFullYear()}-${Math.floor(100 + Math.random() * 900)}`,
      type: "Admin Inquiry Reply",
      recipient: chat.customerName || "Customer",
      phone: chat.phone || (chat.email ? chat.email : "Online Chat"),
      email: chat.email || "",
      channel: "SMS Gateway",
      message: `MICHAEL'S RESORT: Hi ${chat.customerName}! Admin Frances Claire replied to your message: "${text.length > 90 ? text.substring(0, 90) + '...' : text}"`,
      status: "Sent",
      timestamp: `${dateStr} ${timeStr}`
    });

    this.save(data);
    return { chat, message: newMsg };
  },

  markChatRead(chatId, asRole = 'admin') {
    const data = this.get();
    if (!data.customerChats) return;
    const chat = data.customerChats.find(c => c.id === chatId);
    if (chat) {
      const changed = asRole === 'admin' ? (chat.unreadAdmin || 0) !== 0 : (chat.unreadCustomer || 0) !== 0;
      if (!changed) return;
      if (asRole === 'admin') chat.unreadAdmin = 0;
      else chat.unreadCustomer = 0;
      this.save(data);
    }
  },

  getSmsGatewayConfig() {
    const data = this.get();
    const saved = data.smsGatewayConfig || {};
    const prevProvider = String(saved.provider || '').toLowerCase();
    const isLegacy = !saved.provider || prevProvider.includes('philsms') || prevProvider.includes('traccar');
    return {
      provider: isLegacy ? 'TextBee' : saved.provider,
      apiKey: isLegacy ? '' : (saved.apiKey || ''),
      deviceId: isLegacy ? '' : (saved.deviceId || ''),
      senderName: (saved.senderName && saved.senderName !== 'PhilSMS') ? saved.senderName : 'MICHAELS',
      webhookUrl: 'https://api.textbee.dev/api/v1/gateway/send-sms',
      enabled: saved.enabled !== false
    };
  },

  formatPhoneForE164(rawPhone) {
    const digits = String(rawPhone || '').replace(/\D/g, '');
    if (digits.startsWith('09') && digits.length === 11) {
      return '+63' + digits.substring(1);
    }
    if (digits.startsWith('9') && digits.length === 10) {
      return '+63' + digits;
    }
    if (digits.startsWith('63') && digits.length >= 11) {
      return '+' + digits;
    }
    return String(rawPhone || '').trim();
  },

  async dispatchTextBeeSmsDirect(phone, message, deviceId, apiKey) {
    if (!apiKey || !deviceId || typeof fetch !== 'function') return null;
    const formattedPhone = this.formatPhoneForE164(phone);
    if (!formattedPhone) return null;

    const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = controller ? setTimeout(() => controller.abort(), 10000) : null;
    try {
      const res = await fetch('https://api.textbee.dev/api/v1/gateway/send-sms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-api-key': String(apiKey).trim()
        },
        body: JSON.stringify({
          recipients: [formattedPhone],
          message,
          deviceId: String(deviceId).trim()
        }),
        ...(controller ? { signal: controller.signal } : {})
      });
      return await res.json().catch(() => ({ ok: res.ok, status: res.status }));
    } catch (e) {
      // Browser CORS fallback: Spring Boot notification-service or Next.js route dispatches server-side
      return null;
    } finally {
      if (timer) clearTimeout(timer);
    }
  },

  dispatchSmsByProvider(phone, message, cfg = {}) {
    const provider = String(cfg.provider || 'TextBee').toLowerCase();
    if (provider.includes('textbee') && cfg.apiKey && cfg.deviceId) {
      return this.dispatchTextBeeSmsDirect(phone, message, cfg.deviceId, cfg.apiKey);
    }
    return null;
  },

  saveSmsGatewayConfig(cfg = {}) {
    const data = this.get();
    data.smsGatewayConfig = {
      ...this.getSmsGatewayConfig(),
      ...cfg,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    this.save(data);
    return data.smsGatewayConfig;
  },

  sendCustomSms({ recipient, phone, type = 'Custom SMS Notice', message, bookingRef = '' }) {
    const cleanRecipient = (recipient || 'Guest Customer').trim();
    const cleanPhone = (phone || '').trim();
    const cleanMsg = (message || '').trim();
    if (!cleanPhone || !cleanMsg) {
      return { success: false, message: 'Recipient mobile number and SMS message are required.' };
    }

    if (window.MPRSecurity) {
      const threat =
        window.MPRSecurity.detectMaliciousInput(cleanRecipient, 'SMS Recipient') ||
        window.MPRSecurity.detectMaliciousInput(cleanPhone, 'SMS Phone') ||
        window.MPRSecurity.detectMaliciousInput(cleanMsg, 'SMS Message');
      if (threat) {
        window.MPRSecurity.logSecurityIncident(threat, 'Direct SMS Dispatch');
        window.MPRSecurity.notifyBlocked(threat);
        return { success: false, message: `🛡️ Security Shield Blocked: ${threat.type}` };
      }
    }

    const data = this.get();
    if (!data.notifications) data.notifications = [];
    if (!data.auditHistory) data.auditHistory = [];

    const cfg = this.getSmsGatewayConfig();
    const year = new Date().getFullYear();
    const rand = Math.floor(100 + Math.random() * 900);
    const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

    const smsEntry = {
      id: `SMS-${year}-${rand}`,
      type: type || 'Custom SMS Notice',
      recipient: cleanRecipient,
      phone: cleanPhone,
      channel: `SMS Gateway (${cfg.provider || 'TextBee'})`,
      message: cleanMsg,
      status: 'Sent',
      timestamp: nowStr
    };

    data.notifications.unshift(smsEntry);
    data.auditHistory.unshift({
      id: `HIST-${Date.now()}-${rand}`,
      timestamp: nowStr,
      action: 'SMS Dispatched',
      refId: bookingRef || smsEntry.id,
      actor: (this.getCurrentUser()?.name) || 'Admin',
      details: `Sent "${smsEntry.type}" SMS to ${cleanRecipient} (${cleanPhone}) via ${cfg.provider || 'TextBee'}.`,
      status: 'Success'
    });

    this.save(data);

    // Dispatch via backend notification-service when online (falls back to direct browser TextBee if offline)
    if (window.MPRApi && MPRApi.online && typeof window.MPRApi.sendSms === 'function') {
      window.MPRApi.sendSms({
        recipient: cleanRecipient,
        phone: cleanPhone,
        type: smsEntry.type,
        channel: smsEntry.channel,
        message: cleanMsg,
        provider: cfg.provider || 'TextBee',
        deviceId: cfg.deviceId || '',
        apiKey: cfg.apiKey || '',
        senderId: cfg.senderName || 'MICHAELS'
      }).catch(() => this.dispatchSmsByProvider(cleanPhone, cleanMsg, cfg));
    } else {
      this.dispatchSmsByProvider(cleanPhone, cleanMsg, cfg);
    }

    // 3. Also support Next.js API Route (/api/sms/send) if running under Next.js server
    if ((cfg.apiKey || cfg.deviceId) && typeof fetch === 'function') {
      fetch('/api/sms/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: cfg.provider || 'TextBee',
          deviceId: cfg.deviceId || '',
          apiKey: cfg.apiKey || '',
          senderName: cfg.senderName || 'MICHAELS',
          recipient: cleanRecipient,
          phone: cleanPhone,
          type: smsEntry.type,
          message: cleanMsg
        })
      }).catch(() => { });
    }

    window.dispatchEvent(new CustomEvent('mpr-data-changed'));
    return { success: true, sms: smsEntry };
  },

  // ==========================================================================
  // DATA RETENTION POLICY, ARCHIVE VAULT & BACKUP RECOVERY METHODS
  // (Aligned with Philippine BIR Revenue Regulations & RA 10173 Data Privacy Act)
  // ==========================================================================
  getRetentionPolicy() {
    const defaults = {
      financialRetentionDays: 3650, // 10 Years (BIR Revenue Regulations: 5yr hard + 5yr electronic)
      customersRetentionDays: 730, // 2 Years (RA 10173 Data Privacy Act inactive account retention)
      bookingsRetentionDays: 1095, // 3 Years (Past Booking Logs for support & dispute resolution)
      pendingExpiryHours: 168, // 7 Days / 168 Hours for unaccepted Pending bookings (24h to 30d standard)
      cancelledRetentionDays: 30, // 30 Days for Cancelled / Abandoned / Rejected bookings
      auditLogsRetentionDays: 365, // 1 Year (90 Days to 1 Year for System & Security Audit Trails)
      autoSaveFormDrafts: false,
      autoArchiveDeletedRecords: true,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    try {
      const raw = localStorage.getItem('mprbms_retention_policy_v1');
      if (raw) {
        return { ...defaults, ...JSON.parse(raw) };
      }
    } catch (e) { }
    return defaults;
  },

  saveRetentionPolicy(updates = {}) {
    const current = this.getRetentionPolicy();
    const next = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    localStorage.setItem('mprbms_retention_policy_v1', JSON.stringify(next));
    this.logHistory(
      'Data Retention Policy Updated',
      'RETENTION-CFG',
      (this.getCurrentUser()?.name) || 'Admin',
      `Updated PH Standard Retention Schedule: Financial/BIR=${next.financialRetentionDays}d, Customers=${next.customersRetentionDays}d, Past Bookings=${next.bookingsRetentionDays}d, Cancelled/Temp=${next.cancelledRetentionDays}d, Pending Window=${next.pendingExpiryHours}h, Audit/Security=${next.auditLogsRetentionDays}d.`,
      'Success'
    );
    window.dispatchEvent(new CustomEvent('mpr-data-changed'));
    return next;
  },

  getRetentionVault() {
    try {
      const raw = localStorage.getItem('mprbms_retention_vault_v1');
      if (!raw) return [];
      const list = JSON.parse(raw);
      return Array.isArray(list) ? list : [];
    } catch (e) {
      return [];
    }
  },

  archiveToRetentionVault(category, recordData, reason = 'Archived by System') {
    const policy = this.getRetentionPolicy();
    if (policy.autoArchiveDeletedRecords === false) return null;
    try {
      const vault = this.getRetentionVault();
      const now = new Date();
      const catLower = (category || '').toLowerCase();
      const statusLower = String(recordData?.status || '').toLowerCase();

      let days = Number(policy.bookingsRetentionDays || 1095);
      if (catLower.includes('payment') || catLower.includes('financial') || catLower.includes('receipt')) {
        days = Number(policy.financialRetentionDays || 3650);
      } else if (catLower.includes('customer')) {
        days = Number(policy.customersRetentionDays || 730);
      } else if (catLower.includes('cancelled') || catLower.includes('abandoned') || statusLower === 'cancelled') {
        days = Number(policy.cancelledRetentionDays || 30);
      } else if (catLower.includes('audit') || catLower.includes('security')) {
        days = Number(policy.auditLogsRetentionDays || 365);
      }

      const expiresDate = days > 0
        ? new Date(now.getTime() + days * 86400000).toISOString().split('T')[0]
        : 'Indefinite';

      const entry = {
        archiveId: `VAULT-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        category,
        recordId: recordData?.id || recordData?.customerRef || recordData?.bookingRef || 'REC',
        label: recordData?.customerName || recordData?.name || recordData?.recipient || 'System Record',
        reason,
        archivedBy: (this.getCurrentUser()?.name) || 'Admin',
        archivedAt: now.toISOString().replace('T', ' ').substring(0, 16),
        retainUntil: expiresDate,
        payload: JSON.parse(JSON.stringify(recordData))
      };

      vault.unshift(entry);
      // Cap vault at 250 entries to prevent storage overflow
      localStorage.setItem('mprbms_retention_vault_v1', JSON.stringify(vault.slice(0, 250)));
      return entry;
    } catch (e) {
      console.warn('[MPRRetention] Archive error:', e);
      return null;
    }
  },

  runRetentionComplianceSweep() {
    const policy = this.getRetentionPolicy();
    const data = this.get();
    const now = Date.now();
    let expiredPendingCount = 0;
    let archivedCancelledCount = 0;
    let trimmedAuditCount = 0;
    let cleanedDraftsCount = 0;

    // 1. Check Unaccepted Pending Bookings (24 Hours to 30 Days rule)
    const pendingHours = Number(policy.pendingExpiryHours || 0);
    if (pendingHours > 0 && Array.isArray(data.reservations)) {
      const pendingLimitMs = pendingHours * 3600000;
      data.reservations.forEach(r => {
        if (r && r.status === 'Pending' && r.createdAt) {
          const createdMs = new Date(r.createdAt.replace(' ', 'T')).getTime();
          if (!isNaN(createdMs) && now - createdMs > pendingLimitMs) {
            r.status = 'Cancelled';
            r.cancellationReason = `Auto-expired after ${pendingHours}h without owner confirmation (Retention Policy)`;
            expiredPendingCount++;
          }
        }
      });
    }

    // 2. Archive Cancelled / Unaccepted Bookings older than cancelledRetentionDays (24h to 30d rule)
    const cancelDays = Number(policy.cancelledRetentionDays || 30);
    if (cancelDays > 0 && Array.isArray(data.reservations)) {
      const cancelLimitMs = cancelDays * 86400000;
      const keptReservations = [];
      data.reservations.forEach(r => {
        if (r && r.status === 'Cancelled' && r.createdAt) {
          const refTime = new Date(r.createdAt.replace(' ', 'T')).getTime();
          if (!isNaN(refTime) && now - refTime > cancelLimitMs) {
            this.archiveToRetentionVault('Cancelled / Abandoned Booking', r, `Auto-archived after ${cancelDays} days (Temporary/Cancelled Retention Rule)`);
            archivedCancelledCount++;
            return;
          }
        }
        keptReservations.push(r);
      });
      data.reservations = keptReservations;
    }

    // 3. Trim System & Security Audit Logs older than auditLogsRetentionDays (90d to 1yr rule)
    const auditDays = Number(policy.auditLogsRetentionDays || 365);
    if (auditDays > 0 && Array.isArray(data.auditHistory)) {
      const auditLimitMs = auditDays * 86400000;
      const beforeLen = data.auditHistory.length;
      data.auditHistory = data.auditHistory.filter(h => {
        if (!h || !h.timestamp) return true;
        const ts = new Date(h.timestamp.replace(' ', 'T')).getTime();
        if (!isNaN(ts) && now - ts > auditLimitMs) return false;
        return true;
      });
      trimmedAuditCount = beforeLen - data.auditHistory.length;
    }

    // 4. Clean stale temporary form drafts older than cancelledRetentionDays
    if (window.MPRRetention) {
      const drafts = window.MPRRetention.getAllDrafts();
      const draftLimitMs = Math.max(1, cancelDays) * 86400000;
      let modifiedDrafts = false;
      Object.entries(drafts).forEach(([k, v]) => {
        if (v && v.updatedAt) {
          const ts = new Date(v.updatedAt.replace(' ', 'T')).getTime();
          if (!isNaN(ts) && now - ts > draftLimitMs) {
            delete drafts[k];
            cleanedDraftsCount++;
            modifiedDrafts = true;
          }
        }
      });
      if (modifiedDrafts) {
        localStorage.setItem(window.MPRRetention.DRAFT_STORAGE_KEY, JSON.stringify(drafts));
      }
    }

    if (expiredPendingCount > 0 || archivedCancelledCount > 0 || trimmedAuditCount > 0) {
      this.save(data);
    }

    this.logHistory(
      'Retention Compliance Sweep',
      'PH-DPA-BIR',
      (this.getCurrentUser()?.name) || 'Admin',
      `Executed PH Standard Retention Check: ${expiredPendingCount} stale Pending expired, ${archivedCancelledCount} old Cancelled bookings archived, ${trimmedAuditCount} expired audit logs trimmed, ${cleanedDraftsCount} stale drafts cleaned.`,
      'Completed'
    );

    return {
      success: true,
      expiredPendingCount,
      archivedCancelledCount,
      trimmedAuditCount,
      cleanedDraftsCount
    };
  },

  restoreFromRetentionVault(archiveId) {
    const vault = this.getRetentionVault();
    const idx = vault.findIndex(v => v.archiveId === archiveId);
    if (idx === -1) {
      return { success: false, message: 'Archived record not found in Retention Vault.' };
    }

    const entry = vault[idx];
    const data = this.get();
    const payload = entry.payload;

    if (entry.category.toLowerCase().includes('customer')) {
      if (!data.customers) data.customers = [];
      const exists = data.customers.some(c => c.id === payload.id);
      if (!exists) {
        data.customers.unshift(payload);
      }
      if (window.MPRApi && typeof window.MPRApi.upsertCustomer === 'function') {
        window.MPRApi.upsertCustomer({
          userId: payload.userId,
          name: payload.name,
          phone: payload.phone,
          email: payload.email,
          address: payload.address
        }).catch(() => { });
      }
    } else if (entry.category.toLowerCase().includes('reservation')) {
      if (!data.reservations) data.reservations = [];
      const exists = data.reservations.some(r => r.id === payload.id);
      if (!exists) {
        data.reservations.unshift(payload);
      }
      if (!data.payments) data.payments = [];
      const hasPay = data.payments.some(p => p.bookingRef === payload.id);
      if (!hasPay) {
        data.payments.unshift({
          id: `PAY-RESTORED-${Date.now()}`,
          paymentRef: `PAY-RESTORED-${Date.now()}`,
          bookingRef: payload.id,
          customerName: payload.customerName,
          amount: payload.amountPaid || 1500,
          paymentType: payload.paymentType || 'downpayment',
          paymentMethod: payload.paymentMethod || 'GCash',
          transactionReference: payload.gcashRefNumber || `RESTORED-${payload.id}`,
          status: payload.paymentStatus || 'Pending Balance',
          createdAt: payload.createdAt || new Date().toISOString().replace('T', ' ').substring(0, 16)
        });
      }
      if (window.MPRApi && typeof window.MPRApi.createReservation === 'function') {
        window.MPRApi.createReservation(payload).catch(() => { });
      }
    }

    vault.splice(idx, 1);
    localStorage.setItem('mprbms_retention_vault_v1', JSON.stringify(vault));
    this.save(data);

    this.logHistory(
      'Record Restored from Vault',
      entry.recordId,
      (this.getCurrentUser()?.name) || 'Admin',
      `Restored ${entry.category} "${entry.label}" (${entry.recordId}) from Data Retention Vault back to active system.`,
      'Confirmed'
    );

    return {
      success: true,
      entry,
      message: `Restored ${entry.category} "${entry.label}" (${entry.recordId}) to active records!`
    };
  },

  exportFullBackupJson() {
    const payload = {
      system: "Michael's Private Resort Booking Management System (MPRBMS)",
      exportedAt: new Date().toISOString(),
      retentionPolicy: this.getRetentionPolicy(),
      activeData: this.get(),
      retentionVault: this.getRetentionVault(),
      formDrafts: window.MPRRetention ? window.MPRRetention.getAllDrafts() : {}
    };
    return JSON.stringify(payload, null, 2);
  },

  importFullBackupJson(rawJson) {
    try {
      const parsed = typeof rawJson === 'string' ? JSON.parse(rawJson) : rawJson;
      const storeData = parsed.activeData || parsed;
      if (!storeData || !Array.isArray(storeData.reservations)) {
        return { success: false, message: 'Invalid backup file format.' };
      }
      if (parsed.retentionPolicy) {
        localStorage.setItem('mprbms_retention_policy_v1', JSON.stringify(parsed.retentionPolicy));
      }
      if (Array.isArray(parsed.retentionVault)) {
        localStorage.setItem('mprbms_retention_vault_v1', JSON.stringify(parsed.retentionVault));
      }
      this.save(storeData);
      this.logHistory(
        'System Snapshot Restored',
        'BACKUP-RESTORE',
        (this.getCurrentUser()?.name) || 'Admin',
        `Imported full system data retention snapshot (${storeData.reservations.length} reservations, ${(storeData.customers || []).length} customers).`,
        'Confirmed'
      );
      return {
        success: true,
        message: `Restored ${storeData.reservations.length} reservations and ${(storeData.customers || []).length} customers from backup!`
      };
    } catch (e) {
      return { success: false, message: 'Failed to parse backup JSON file.' };
    }
  },

  // ==========================================================================
  // SESSION SECURITY CONFIGURATION & MONITOR METHODS
  // ==========================================================================
  getSessionSecurityConfig() {
    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      return window.MPRSessionSecurity.getConfig();
    }
    return {
      adminIdleMinutes: 15,
      customerIdleMinutes: 30,
      maxSessionHours: 12,
      maxFailedAttempts: 5,
      lockoutSeconds: 60,
      enforceTamperCheck: true,
      enforceFingerprint: true
    };
  },

  saveSessionSecurityConfig(updates = {}) {
    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      return window.MPRSessionSecurity.saveConfig(updates);
    }
    return updates;
  },

  getActiveSessionInfo() {
    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      return window.MPRSessionSecurity.getActiveSessionMeta();
    }
    return null;
  },

  forceRotateAllSessions() {
    if (typeof window !== 'undefined' && window.MPRSessionSecurity) {
      return window.MPRSessionSecurity.forceRotateAllSessions();
    }
    return { success: false };
  }
};

// ============================================================================
// MPRSecurity — Web Application Firewall (WAF), SQL Injection & XSS Shield
// Protects all typeable forms, store actions, and API payloads across the system
// ============================================================================
const MPRSecurity = {
  patterns: [
    {
      type: 'SQL Injection (Auth Tautology)',
      regex: /(?:'|"|\b)\s*(?:OR|AND)\s+['"\d\w]+\s*=\s*['"\d\w]+/i
    },
    {
      type: 'SQL Injection (UNION Query)',
      regex: /\bUNION\s+(?:ALL\s+)?SELECT\b/i
    },
    {
      type: 'SQL Injection (Stacked Destructive Query)',
      regex: /;\s*(?:SELECT|DROP|DELETE|TRUNCATE|ALTER|INSERT|UPDATE|EXEC|EXECUTE|DECLARE|GRANT|REVOKE)\s+(?:TABLE|FROM|DATABASE|INTO|USER|VIEW|\*)/i
    },
    {
      type: 'SQL Injection (Comment Termination Bypass)',
      regex: /(?:'|")\s*(?:--|#|\/\*)/i
    },
    {
      type: 'SQL Injection (System / Time-Based Blind Probe)',
      regex: /\b(?:INFORMATION_SCHEMA|SLEEP\s*\(\s*\d+|BENCHMARK\s*\(|WAITFOR\s+DELAY|xp_cmdshell|LOAD_FILE\s*\(|INTO\s+(?:OUTFILE|DUMPFILE))\b/i
    },
    {
      type: 'Cross-Site Scripting (XSS Script/HTML Tag)',
      regex: /<\s*\/?\s*(?:script|iframe|object|embed|applet|meta|svg|math|base)\b[^>]*>/i
    },
    {
      type: 'Cross-Site Scripting (DOM Event Handler)',
      regex: /<[^>]+?\bon(?:error|load|click|mouseover|mouseenter|focus|blur|submit|change|keyup|keydown|animationstart|toggle)\s*=/i
    },
    {
      type: 'Cross-Site Scripting (Executable URI / Eval)',
      regex: /(?:javascript|vbscript|data\s*:\s*text\/html)\s*:|\b(?:document\.cookie|eval\s*\(|Function\s*\()\b/i
    },
    {
      type: 'Path Traversal / Command Injection',
      regex: /(?:\.\.\/|\.\.\\){2,}|(?:\/etc\/passwd|\/bin\/sh|\bcmd\.exe\b|\bpowershell\.exe\b)/i
    }
  ],

  detectMaliciousInput(value, fieldLabel = 'Input Field') {
    if (value == null) return null;
    const str = String(value);
    if (!str || str.length < 2) return null;
    // Skip base64 data URLs for uploaded images
    if (str.startsWith('data:image/')) return null;

    for (const rule of this.patterns) {
      if (rule.regex.test(str)) {
        return {
          type: rule.type,
          field: fieldLabel,
          sample: str.length > 80 ? str.substring(0, 80) + '...' : str
        };
      }
    }
    return null;
  },

  inspectPayload(payload, parentKey = 'Payload') {
    if (payload == null) return null;
    if (typeof payload === 'string') {
      return this.detectMaliciousInput(payload, parentKey);
    }
    if (Array.isArray(payload)) {
      for (let i = 0; i < payload.length; i++) {
        const res = this.inspectPayload(payload[i], `${parentKey}[${i}]`);
        if (res) return res;
      }
      return null;
    }
    if (typeof payload === 'object') {
      for (const [key, val] of Object.entries(payload)) {
        const res = this.inspectPayload(val, key);
        if (res) return res;
      }
    }
    return null;
  },

  sanitizeInput(value) {
    if (typeof value !== 'string') return value;
    if (value.startsWith('data:image/')) return value;
    return value
      .replace(/\0/g, '')
      .replace(/<\s*\/?\s*script\b[^>]*>/gi, '')
      .replace(/javascript\s*:/gi, '');
  },

  logSecurityIncident(threat, sourceContext = 'Form Submission') {
    try {
      const data = MPRStore.get();
      if (!data.auditHistory) data.auditHistory = [];
      if (!data.adminAlerts) data.adminAlerts = [];

      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);
      const currentUser = MPRStore.getCurrentUser();
      const actorName = currentUser ? `${currentUser.name} (${currentUser.role})` : 'Unauthenticated Visitor';

      data.auditHistory.unshift({
        id: `SEC-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
        timestamp: nowStr,
        action: 'Security Threat Blocked',
        refId: 'WAF-SHIELD',
        actor: actorName,
        details: `Blocked ${threat.type} in "${threat.field}" (${sourceContext}). Payload snippet: ${threat.sample.replace(/[<>]/g, '')}`,
        status: 'Flagged'
      });

      data.adminAlerts.unshift({
        id: `ALT-SEC-${Date.now()}`,
        title: `🛡️ Security Shield: ${threat.type} Blocked`,
        message: `Blocked malicious input in "${threat.field}" from ${actorName}. Incident recorded in Audit History.`,
        time: 'Just now',
        type: 'cancel',
        unread: true
      });

      MPRStore.save(data);
    } catch (e) {
      console.warn('[MPRSecurity] Incident log error:', e);
    }
  },

  notifyBlocked(threat, inputEl = null) {
    if (inputEl && inputEl.style) {
      inputEl.style.borderColor = '#dc2626';
      inputEl.style.boxShadow = '0 0 0 3px rgba(220, 38, 38, 0.22)';
      try {
        inputEl.focus();
      } catch (e) { }
    }
    const msg = `🛡️ Security Shield Blocked: ${threat.type} detected in "${threat.field}". Malicious inputs are prohibited and logged.`;
    if (typeof window.showToast === 'function') {
      window.showToast(msg, '🛡️');
    } else {
      alert(msg);
    }
  },

  getFieldLabel(el) {
    if (!el) return 'Form Field';
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label');
    if (el.placeholder) return el.placeholder.substring(0, 36);
    if (el.id) return el.id;
    if (el.name) return el.name;
    return 'Input Field';
  },

  scanContainerInputs(containerEl, contextLabel = 'Form') {
    if (!containerEl || typeof containerEl.querySelectorAll !== 'function') return null;
    const fields = containerEl.querySelectorAll('input:not([type="file"]):not([type="hidden"]):not([type="checkbox"]):not([type="radio"]), textarea');
    for (const field of fields) {
      const threat = this.detectMaliciousInput(field.value, this.getFieldLabel(field));
      if (threat) {
        this.logSecurityIncident(threat, contextLabel);
        this.notifyBlocked(threat, field);
        return threat;
      }
    }
    return null;
  },

  attachGlobalFormProtection() {
    if (typeof document === 'undefined' || this._attached) return;
    this._attached = true;

    // 1. Real-time input & paste inspection on all typeable fields
    document.addEventListener('input', (event) => {
      const target = event.target;
      if (!target || (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA')) return;
      if (target.type === 'file' || target.type === 'checkbox' || target.type === 'radio') return;

      const threat = this.detectMaliciousInput(target.value, this.getFieldLabel(target));
      if (threat) {
        target.style.borderColor = '#dc2626';
        target.style.boxShadow = '0 0 0 3px rgba(220, 38, 38, 0.22)';
        target.dataset.mprSecurityFlagged = 'true';
        target.title = `🛡️ Security Warning: ${threat.type} pattern detected`;
      } else if (target.dataset.mprSecurityFlagged === 'true') {
        target.style.borderColor = '';
        target.style.boxShadow = '';
        delete target.dataset.mprSecurityFlagged;
        target.title = '';
      }
    }, true);

    // 2. Capture-phase <form> submit interceptor (blocks both Vanilla JS and React forms before handler runs)
    document.addEventListener('submit', (event) => {
      const form = event.target;
      const threat = this.scanContainerInputs(form, 'Form Submission');
      if (threat) {
        event.preventDefault();
        event.stopPropagation();
        if (typeof event.stopImmediatePropagation === 'function') {
          event.stopImmediatePropagation();
        }
      }
    }, true);

    // 3. Capture-phase button click interceptor for modal/wizard actions that use onclick without a <form>
    document.addEventListener('click', (event) => {
      const btn = event.target && event.target.closest ? event.target.closest('button, [role="button"]') : null;
      if (!btn) return;

      // Never block Cancel / Close / Toggle password visibility buttons
      const text = (btn.textContent || '').trim().toLowerCase();
      if (
        btn.classList.contains('modal-close-btn') ||
        btn.classList.contains('modal-close') ||
        text === 'cancel' ||
        text === 'close' ||
        text === '✕' ||
        text === '👁️' ||
        text === '🙈'
      ) {
        return;
      }

      const isActionBtn =
        btn.type === 'submit' ||
        btn.classList.contains('btn-primary') ||
        btn.classList.contains('btn-accent') ||
        btn.classList.contains('btn-danger') ||
        (btn.getAttribute('onclick') && /submit|execute|confirm|save|send|login|register|book/i.test(btn.getAttribute('onclick')));

      if (!isActionBtn) return;

      const scope = btn.closest('form, .modal-dialog, .modal, .wizard-card, .admin-card, .card, .chatbot-window');
      if (scope) {
        const threat = this.scanContainerInputs(scope, 'Interactive Action');
        if (threat) {
          event.preventDefault();
          event.stopPropagation();
          if (typeof event.stopImmediatePropagation === 'function') {
            event.stopImmediatePropagation();
          }
        }
      }
    }, true);
  }
};

if (typeof window !== 'undefined') {
  window.MPRSecurity = MPRSecurity;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => MPRSecurity.attachGlobalFormProtection());
  } else {
    MPRSecurity.attachGlobalFormProtection();
  }
}

// ============================================================================
// MPRRetention — Real-Time Form Input Draft Retention & IndexedDB Mirror
// Automatically retains Customer & Admin typed inputs across page reloads
// and mirrors all store data into IndexedDB for redundant durability.
// ============================================================================
const MPRRetention = {
  DRAFT_STORAGE_KEY: 'mprbms_form_draft_retention_v1',
  IDB_NAME: 'MPRBMS_RetentionDB',
  IDB_STORE: 'snapshots',

  getAllDrafts() {
    try {
      const raw = localStorage.getItem(this.DRAFT_STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  },

  saveDraftField(fieldKey, value) {
    if (!fieldKey) return;
    const policy = MPRStore.getRetentionPolicy();
    if (policy && policy.autoSaveFormDrafts === false) return;

    // Never retain malicious inputs
    if (window.MPRSecurity && window.MPRSecurity.detectMaliciousInput(value, fieldKey)) {
      return;
    }

    try {
      const drafts = this.getAllDrafts();
      if (value === '' || value == null) {
        delete drafts[fieldKey];
      } else {
        drafts[fieldKey] = {
          value: String(value),
          updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
        };
      }
      localStorage.setItem(this.DRAFT_STORAGE_KEY, JSON.stringify(drafts));
    } catch (e) { }
  },

  clearDraftsInContainer(containerEl) {
    if (!containerEl || typeof containerEl.querySelectorAll !== 'function') return;
    try {
      const drafts = this.getAllDrafts();
      const fields = containerEl.querySelectorAll('input, textarea, select');
      fields.forEach(f => {
        const key = this.getFieldRetentionKey(f);
        if (key && drafts[key]) delete drafts[key];
      });
      localStorage.setItem(this.DRAFT_STORAGE_KEY, JSON.stringify(drafts));
    } catch (e) { }
  },

  clearAllDrafts() {
    localStorage.removeItem(this.DRAFT_STORAGE_KEY);
  },

  getFieldRetentionKey(el) {
    if (!el || !el.tagName) return null;
    const tag = el.tagName.toUpperCase();
    if (tag !== 'INPUT' && tag !== 'TEXTAREA' && tag !== 'SELECT') return null;

    const type = (el.type || '').toLowerCase();
    // Never retain passwords, files, hidden tokens, or status dropdowns in tables
    if (
      type === 'password' ||
      type === 'file' ||
      type === 'hidden' ||
      type === 'checkbox' ||
      type === 'radio' ||
      type === 'submit' ||
      type === 'button'
    ) {
      return null;
    }
    if (
      el.classList.contains('admin-status-dropdown') ||
      el.classList.contains('audit-status-select')
    ) {
      return null;
    }

    // Never retain auth/login/register/password-reset/OTP fields so codes & user details are never pre-filled
    if (el.closest && (
      el.closest('#modal-auth') ||
      el.closest('#modal-forgot-password') ||
      el.closest('#modal-otp-verify') ||
      el.closest('#modal-google-otp')
    )) {
      return null;
    }

    const idOrName = el.id || el.name;
    if (idOrName && (
      String(idOrName).startsWith('auth-') ||
      String(idOrName).startsWith('forgot-pw-') ||
      /(otp|pin)/i.test(String(idOrName))
    )) {
      return null;
    }
    if (!idOrName) return null;
    // Skip transient table search inputs
    if (/search/i.test(idOrName)) return null;
    return `field:${idOrName}`;
  },

  restoreDraftsInNode(rootNode = document) {
    if (!rootNode || typeof rootNode.querySelectorAll !== 'function') return;
    const policy = MPRStore.getRetentionPolicy();
    if (policy && policy.autoSaveFormDrafts === false) return;

    const drafts = this.getAllDrafts();
    if (!drafts || Object.keys(drafts).length === 0) return;

    const fields = rootNode.querySelectorAll('input, textarea');
    fields.forEach(el => {
      if (document.activeElement === el) return;
      const key = this.getFieldRetentionKey(el);
      if (!key || !drafts[key]) return;
      const savedVal = drafts[key].value;
      if (savedVal && (!el.value || el.value.trim() === '')) {
        el.value = savedVal;
      }
    });
  },

  mirrorStoreToIndexedDB(data) {
    if (typeof indexedDB === 'undefined') return;
    try {
      const req = indexedDB.open(this.IDB_NAME, 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(this.IDB_STORE)) {
          db.createObjectStore(this.IDB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        const db = e.target.result;
        const tx = db.transaction(this.IDB_STORE, 'readwrite');
        const store = tx.objectStore(this.IDB_STORE);
        store.put({
          id: 'latest_snapshot',
          updatedAt: new Date().toISOString(),
          data
        });
      };
    } catch (e) { }
  },

  attachGlobalDraftRetention() {
    if (typeof document === 'undefined' || this._attached) return;
    this._attached = true;

    const policy = MPRStore.getRetentionPolicy();
    if (policy && policy.autoSaveFormDrafts === false) {
      this.clearAllDrafts();
    }

    // 1. Auto-save every customer & admin input as they type
    document.addEventListener('input', (event) => {
      const target = event.target;
      const key = this.getFieldRetentionKey(target);
      if (key) {
        this.saveDraftField(key, target.value);
      }
    }, true);

    document.addEventListener('change', (event) => {
      const target = event.target;
      const key = this.getFieldRetentionKey(target);
      if (key) {
        this.saveDraftField(key, target.value);
      }
    }, true);

    // 2. Clear temporary form drafts once a form is legitimately submitted
    document.addEventListener('submit', (event) => {
      if (!event.defaultPrevented && event.target) {
        setTimeout(() => this.clearDraftsInContainer(event.target), 150);
      }
    }, false);

    // 3. Automatically restore retained drafts whenever views or modals render
    this.restoreDraftsInNode(document);
    if (typeof MutationObserver !== 'undefined' && document.body) {
      let debounceTimer = null;
      const observer = new MutationObserver(() => {
        if (debounceTimer) clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          this.restoreDraftsInNode(document);
        }, 120);
      });
      observer.observe(document.body, { childList: true, subtree: true });
    }
  }
};

if (typeof window !== 'undefined') {
  window.MPRRetention = MPRRetention;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => MPRRetention.attachGlobalDraftRetention());
  } else {
    MPRRetention.attachGlobalDraftRetention();
  }
}

// ============================================================================
// MPRSessionSecurity — Signed Session Tokens, Tamper Detection, Idle Timeout,
// Device Fingerprint Binding & Brute-Force Login Rate Limiting
// ============================================================================
const MPRSessionSecurity = {
  META_KEY: 'mprbms_session_meta_v1',
  CFG_KEY: 'mprbms_session_sec_cfg_v1',
  SALT_KEY: 'mprbms_session_salt_v1',
  RATE_KEY: 'mprbms_auth_ratelimit_v1',
  _lastActivityWrite: 0,
  _warningBannerEl: null,

  getSecretSalt() {
    let salt = localStorage.getItem(this.SALT_KEY);
    if (!salt) {
      salt = `MPR-SALT-${Date.now()}-${Math.random().toString(36).substring(2, 12)}`;
      localStorage.setItem(this.SALT_KEY, salt);
    }
    return salt;
  },

  getConfig() {
    try {
      const raw = localStorage.getItem(this.CFG_KEY);
      if (raw) return JSON.parse(raw);
    } catch (e) { }
    return {
      adminIdleMinutes: 15,
      customerIdleMinutes: 30,
      maxSessionHours: 12,
      maxFailedAttempts: 5,
      lockoutSeconds: 60,
      enforceTamperCheck: true,
      enforceFingerprint: true
    };
  },

  saveConfig(updates = {}) {
    const next = {
      ...this.getConfig(),
      ...updates,
      updatedAt: new Date().toISOString().replace('T', ' ').substring(0, 16)
    };
    localStorage.setItem(this.CFG_KEY, JSON.stringify(next));
    MPRStore.logHistory(
      'Session Security Updated',
      'SESSION-SEC',
      'Admin',
      `Updated Session Security: Admin Idle=${next.adminIdleMinutes}m, Customer Idle=${next.customerIdleMinutes}m, Max Session=${next.maxSessionHours}h, Tamper Guard=${next.enforceTamperCheck ? 'ON' : 'OFF'}.`,
      'Success'
    );
    window.dispatchEvent(new CustomEvent('mpr-data-changed'));
    return next;
  },

  getDeviceFingerprint() {
    try {
      const ua = typeof navigator !== 'undefined' ? (navigator.userAgent || '') : '';
      const lang = typeof navigator !== 'undefined' ? (navigator.language || '') : '';
      const tz = typeof Intl !== 'undefined' ? (Intl.DateTimeFormat().resolvedOptions().timeZone || '') : '';
      return this.hashString(`${ua}|${lang}|${tz}`);
    } catch (e) {
      return 'FP-DEFAULT';
    }
  },

  hashString(str) {
    let h1 = 0xdeadbeef ^ str.length;
    let h2 = 0x41c6ce57 ^ str.length;
    for (let i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).toUpperCase();
  },

  computeSignature(user, sessionId, deviceFp, issuedAt) {
    const salt = this.getSecretSalt();
    const idPart = String(user?.id || '');
    const rolePart = String(user?.role || 'customer');
    const payload = `${idPart}|${rolePart}|${sessionId}|${deviceFp}|${issuedAt}|${salt}`;
    return `SIG-${this.hashString(payload)}`;
  },

  issueSessionToken(user, remember = true) {
    if (!user) return null;
    const now = Date.now();
    const sessionId = `SESS-${new Date().getFullYear()}-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const deviceFp = this.getDeviceFingerprint();
    const signature = this.computeSignature(user, sessionId, deviceFp, now);

    const meta = {
      sessionId,
      userId: user.id || '',
      role: user.role || 'customer',
      userName: user.name || 'User',
      deviceFp,
      issuedAt: now,
      issuedAtFormatted: new Date(now).toISOString().replace('T', ' ').substring(0, 16),
      lastActiveAt: now,
      lastActiveFormatted: new Date(now).toISOString().replace('T', ' ').substring(0, 16),
      signature
    };

    const raw = JSON.stringify(meta);
    sessionStorage.setItem(this.META_KEY, raw);
    if (remember) {
      localStorage.setItem(this.META_KEY, raw);
    } else {
      localStorage.removeItem(this.META_KEY);
    }
    this.hideWarningBanner();
    return meta;
  },

  clearSessionToken() {
    sessionStorage.removeItem(this.META_KEY);
    localStorage.removeItem(this.META_KEY);
    this.hideWarningBanner();
  },

  getActiveSessionMeta() {
    const raw = sessionStorage.getItem(this.META_KEY) || localStorage.getItem(this.META_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch (e) {
      return null;
    }
  },

  verifyActiveSession(user) {
    if (!user) return { valid: false };
    const cfg = this.getConfig();
    let meta = this.getActiveSessionMeta();

    // Seamlessly bootstrap session metadata for pre-existing logged-in user on upgrade
    if (!meta) {
      const remember = localStorage.getItem('mprbms_authenticated_v1') === 'true';
      meta = this.issueSessionToken(user, remember);
      return { valid: true, meta };
    }

    // 1. Anti-Spoofing Signature & Role Integrity Check
    if (cfg.enforceTamperCheck !== false) {
      const expectedSig = this.computeSignature(user, meta.sessionId, meta.deviceFp, meta.issuedAt);
      const roleMismatch = (user.role || 'customer') !== (meta.role || 'customer');
      const idMismatch = String(user.id || '') !== String(meta.userId || '');
      if (expectedSig !== meta.signature || roleMismatch || idMismatch) {
        this.terminateCompromisedSession(
          'Session Tampering Blocked',
          `Detected unauthorized session modification (Stored Role: "${meta.role}" vs Claimed Role: "${user.role}"). Session ${meta.sessionId} terminated immediately.`
        );
        return { valid: false, reason: 'tampered' };
      }
    }

    // 2. Device / Browser Fingerprint Check
    if (cfg.enforceFingerprint !== false) {
      const currentFp = this.getDeviceFingerprint();
      if (meta.deviceFp && meta.deviceFp !== currentFp) {
        this.terminateCompromisedSession(
          'Session Hijack Blocked',
          `Device/browser fingerprint mismatch for session ${meta.sessionId}. Session terminated.`
        );
        return { valid: false, reason: 'fingerprint' };
      }
    }

    // 3. Maximum Session Lifetime Check
    const maxHours = Number(cfg.maxSessionHours || 12);
    if (maxHours > 0 && Date.now() - (meta.issuedAt || 0) > maxHours * 3600000) {
      this.terminateCompromisedSession(
        'Session Lifetime Expired',
        `Session ${meta.sessionId} for ${meta.userName} reached maximum ${maxHours}-hour lifetime and was signed out.`,
        false
      );
      return { valid: false, reason: 'expired' };
    }

    return { valid: true, meta };
  },

  terminateCompromisedSession(actionTitle, detailsMsg, isThreat = true) {
    localStorage.removeItem('mprbms_current_user_v1');
    localStorage.removeItem('mprbms_authenticated_v1');
    sessionStorage.removeItem('mprbms_current_user_v1');
    sessionStorage.removeItem('mprbms_authenticated_v1');
    this.clearSessionToken();

    try {
      const data = MPRStore.get();
      if (!data.auditHistory) data.auditHistory = [];
      if (!data.adminAlerts) data.adminAlerts = [];
      const nowStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

      data.auditHistory.unshift({
        id: `SEC-SESS-${Date.now()}`,
        timestamp: nowStr,
        action: actionTitle,
        refId: 'SESSION-GUARD',
        actor: 'Session Security Monitor',
        details: detailsMsg,
        status: isThreat ? 'Flagged' : 'Completed'
      });

      if (isThreat) {
        data.adminAlerts.unshift({
          id: `ALT-SESS-${Date.now()}`,
          title: `🛡️ ${actionTitle}`,
          message: detailsMsg,
          time: 'Just now',
          type: 'cancel',
          unread: true
        });
      }
      MPRStore.save(data);
    } catch (e) { }

    if (typeof window.showToast === 'function') {
      window.showToast(`🔒 ${actionTitle}: Please sign in again.`, '🔒');
    }
    window.dispatchEvent(new CustomEvent('mpr-auth-changed', { detail: null }));
  },

  // ==========================================================================
  // BRUTE-FORCE LOGIN & PASSWORD RATE LIMITING (5-Attempt Cooldown)
  // ==========================================================================
  getRateLimitState() {
    try {
      const raw = sessionStorage.getItem(this.RATE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (e) {
      return {};
    }
  },

  checkRateLimit(bucket = 'login') {
    const state = this.getRateLimitState();
    const entry = state[bucket];
    if (!entry || !entry.lockoutUntil) return { allowed: true };

    const remainingSec = Math.ceil((entry.lockoutUntil - Date.now()) / 1000);
    if (remainingSec > 0) {
      return {
        allowed: false,
        remainingSec,
        message: `🔒 Too many failed password attempts. Please wait ${remainingSec}s before trying again.`
      };
    }

    // Cooldown elapsed
    delete state[bucket];
    sessionStorage.setItem(this.RATE_KEY, JSON.stringify(state));
    return { allowed: true };
  },

  recordFailedAttempt(bucket = 'login', targetLabel = 'Account') {
    const cfg = this.getConfig();
    const maxAttempts = Number(cfg.maxFailedAttempts || 5);
    const lockoutSeconds = Number(cfg.lockoutSeconds || 60);

    const state = this.getRateLimitState();
    const entry = state[bucket] || { count: 0, lockoutUntil: 0 };
    entry.count += 1;

    if (entry.count >= maxAttempts) {
      entry.lockoutUntil = Date.now() + lockoutSeconds * 1000;
      state[bucket] = entry;
      sessionStorage.setItem(this.RATE_KEY, JSON.stringify(state));

      try {
        MPRStore.logHistory(
          'Brute-Force Lockout Triggered',
          'RATE-LIMIT',
          'Session Security Monitor',
          `Blocked ${entry.count} consecutive failed password attempts on "${targetLabel}" (${bucket}). Temporary ${lockoutSeconds}s cooldown enforced.`,
          'Flagged'
        );
      } catch (e) { }

      return {
        locked: true,
        message: `🔒 Security Lockout: ${maxAttempts} failed attempts detected. Temporarily locked for ${lockoutSeconds} seconds.`
      };
    }

    state[bucket] = entry;
    sessionStorage.setItem(this.RATE_KEY, JSON.stringify(state));
    return {
      locked: false,
      attemptsRemaining: maxAttempts - entry.count
    };
  },

  resetRateLimit(bucket = 'login') {
    const state = this.getRateLimitState();
    if (state[bucket]) {
      delete state[bucket];
      sessionStorage.setItem(this.RATE_KEY, JSON.stringify(state));
    }
  },

  // ==========================================================================
  // IDLE SESSION TIMEOUT & STAY-LOGGED-IN WARNING BANNER
  // ==========================================================================
  recordUserActivity() {
    const now = Date.now();
    if (now - this._lastActivityWrite < 4000) return;
    this._lastActivityWrite = now;

    const meta = this.getActiveSessionMeta();
    if (!meta) return;

    meta.lastActiveAt = now;
    meta.lastActiveFormatted = new Date(now).toISOString().replace('T', ' ').substring(0, 16);
    const raw = JSON.stringify(meta);
    sessionStorage.setItem(this.META_KEY, raw);
    if (localStorage.getItem(this.META_KEY)) {
      localStorage.setItem(this.META_KEY, raw);
    }
    this.hideWarningBanner();
  },

  checkIdleTimeout() {
    const isAuth = sessionStorage.getItem('mprbms_authenticated_v1') === 'true' || localStorage.getItem('mprbms_authenticated_v1') === 'true';
    if (!isAuth) {
      this.hideWarningBanner();
      return;
    }

    const meta = this.getActiveSessionMeta();
    if (!meta) return;

    const cfg = this.getConfig();
    const idleMinutes = meta.role === 'admin'
      ? Number(cfg.adminIdleMinutes ?? 15)
      : Number(cfg.customerIdleMinutes ?? 30);

    // 0 means idle timeout is disabled
    if (idleMinutes <= 0) {
      this.hideWarningBanner();
      return;
    }

    const idleLimitMs = idleMinutes * 60 * 1000;
    const elapsedMs = Date.now() - (meta.lastActiveAt || meta.issuedAt || Date.now());
    const remainingMs = idleLimitMs - elapsedMs;

    if (remainingMs <= 0) {
      this.hideWarningBanner();
      this.terminateCompromisedSession(
        'Idle Session Auto-Logout',
        `Session ${meta.sessionId} for ${meta.userName} (${meta.role}) automatically locked after ${idleMinutes} minutes of inactivity. Unsaved form drafts remain protected.`,
        false
      );
      if (typeof window.switchPortal === 'function' && meta.role === 'admin') {
        window.switchPortal('customer');
      }
      return;
    }

    // Show 60-second countdown warning banner before session locks
    if (remainingMs <= 60000) {
      this.showWarningBanner(Math.ceil(remainingMs / 1000));
    } else {
      this.hideWarningBanner();
    }
  },

  showWarningBanner(secondsLeft) {
    if (typeof document === 'undefined' || !document.body) return;
    if (!this._warningBannerEl) {
      const div = document.createElement('div');
      div.id = 'mpr-session-timeout-banner';
      div.style.cssText = 'position:fixed; top:18px; right:18px; z-index:99999; background:#1e293b; color:#ffffff; border:2px solid #f59e0b; border-radius:12px; padding:14px 18px; box-shadow:0 12px 28px rgba(0,0,0,0.28); display:flex; align-items:center; gap:14px; font-family:inherit; max-width:420px;';
      document.body.appendChild(div);
      this._warningBannerEl = div;
    }
    this._warningBannerEl.style.display = 'flex';
    this._warningBannerEl.innerHTML = `
      <div style="font-size:1.3rem;">⏳</div>
      <div style="flex:1; font-size:0.82rem; line-height:1.4;">
        <div style="font-weight:700; color:#fbbf24;">Session Expiring Due to Inactivity</div>
        <div>Auto-locking in <strong>${secondsLeft}s</strong>. Unsaved drafts are safe.</div>
      </div>
      <button type="button" onclick="window.MPRSessionSecurity && window.MPRSessionSecurity.recordUserActivity()" style="background:#16a34a; color:#fff; border:none; border-radius:8px; padding:7px 12px; font-size:0.78rem; font-weight:700; cursor:pointer; white-space:nowrap;">
        Stay Logged In
      </button>
    `;
  },

  hideWarningBanner() {
    if (this._warningBannerEl) {
      this._warningBannerEl.style.display = 'none';
    }
  },

  forceRotateAllSessions() {
    // Rotate cryptographic salt so all existing session signatures become invalid
    const newSalt = `MPR-SALT-${Date.now()}-${Math.random().toString(36).substring(2, 12)}`;
    localStorage.setItem(this.SALT_KEY, newSalt);

    // Re-issue a fresh signed token for the current active user so the Admin stays signed in with a new Session ID
    const rawUser = sessionStorage.getItem('mprbms_current_user_v1') || localStorage.getItem('mprbms_current_user_v1');
    let newMeta = null;
    if (rawUser) {
      try {
        const user = JSON.parse(rawUser);
        const remember = localStorage.getItem('mprbms_authenticated_v1') === 'true';
        newMeta = this.issueSessionToken(user, remember);
      } catch (e) { }
    }

    MPRStore.logHistory(
      'Session Key Rotated',
      newMeta ? newMeta.sessionId : 'ALL-SESSIONS',
      'Admin',
      'Rotated cryptographic session signing salt and invalidated any external/stale session tokens.',
      'Confirmed'
    );
    window.dispatchEvent(new CustomEvent('mpr-data-changed'));
    return { success: true, meta: newMeta };
  },

  attachSessionMonitor() {
    if (typeof window === 'undefined' || this._attached) return;
    this._attached = true;

    const events = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(evt => {
      window.addEventListener(evt, () => this.recordUserActivity(), { passive: true });
    });

    // Ensure any currently logged-in user has a signed session token
    MPRStore.getCurrentUser();

    setInterval(() => {
      this.checkIdleTimeout();
    }, 5000);
  }
};

if (typeof window !== 'undefined') {
  window.MPRSessionSecurity = MPRSessionSecurity;
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', () => MPRSessionSecurity.attachSessionMonitor());
  } else {
    MPRSessionSecurity.attachSessionMonitor();
  }
}

// Automatic background sync & keep-alive on load
if (typeof window !== 'undefined') {
  const bootBackendSync = () => {
    MPRStore.syncWithBackend();
    MPRStore.startBackendKeepAlive();
  };
  if (document.readyState === 'loading') {
    window.addEventListener('DOMContentLoaded', bootBackendSync);
  } else {
    bootBackendSync();
  }
}
