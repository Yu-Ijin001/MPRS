import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const ResortDataContext = createContext(null);

export function ResortDataProvider({ children, onShowToast }) {
  const [storeData, setStoreData] = useState(() => {
    return window.MPRStore ? window.MPRStore.get() : {
      resortInfo: { name: "Michael's Private Resort", packagePrice: 15000, downpaymentPercent: 30, maxGuests: 20 },
      reservations: [],
      customers: [],
      smsNotifications: [],
      adminAlerts: [],
      facilities: [],
      auditHistory: [],
      liveChats: []
    };
  });

  const refreshData = useCallback(() => {
    if (window.MPRStore) {
      setStoreData({ ...window.MPRStore.get() });
    }
  }, []);

  useEffect(() => {
    if (window.MPRStore && typeof window.MPRStore.syncWithBackend === 'function') {
      window.MPRStore.syncWithBackend().then(() => {
        refreshData();
      }).catch(() => {});
    }

    const handleSyncComplete = () => refreshData();
    window.addEventListener('mpr-backend-sync-complete', handleSyncComplete);
    window.addEventListener('storage', handleSyncComplete);

    return () => {
      window.removeEventListener('mpr-backend-sync-complete', handleSyncComplete);
      window.removeEventListener('storage', handleSyncComplete);
    };
  }, [refreshData]);

  const addBooking = useCallback((bookingPayload) => {
    if (!window.MPRStore) return null;
    const created = window.MPRStore.addReservation(bookingPayload);
    refreshData();
    return created;
  }, [refreshData]);

  const updateReservationStatus = useCallback((resId, newStatus, reason = '') => {
    if (!window.MPRStore) return null;
    const updated = window.MPRStore.updateReservationStatus(resId, newStatus, reason);
    refreshData();
    if (onShowToast && updated) {
      onShowToast(`Reservation ${resId} status updated to ${newStatus}.`, '📋');
    }
    return updated;
  }, [refreshData, onShowToast]);

  const rescheduleBooking = useCallback((resId, newDate, actor = 'Customer') => {
    if (!window.MPRStore) return { success: false, message: 'Store not ready' };
    const result = window.MPRStore.rescheduleReservation(resId, newDate, actor);
    refreshData();
    if (result.success && onShowToast) {
      onShowToast(`Reservation ${resId} rescheduled to ${newDate}!`, '📅');
    }
    return result;
  }, [refreshData, onShowToast]);

  const collectCashBalance = useCallback((resId, amountCollected) => {
    if (!window.MPRStore) return null;
    const updated = window.MPRStore.collectBalancePayment(resId, amountCollected);
    refreshData();
    if (updated && onShowToast) {
      onShowToast(`Collected ₱${Number(amountCollected).toLocaleString()} balance for ${resId}!`, '💵');
    }
    return updated;
  }, [refreshData, onShowToast]);

  const updatePaymentStatus = useCallback((resId, newStatus) => {
    if (!window.MPRStore) return null;
    const data = window.MPRStore.get();
    const reservation = (data.reservations || []).find((item) => item.id === resId);
    if (!reservation) return null;

    const total = Number(reservation.totalAmount) || 5500;
    const updates = { paymentStatus: newStatus };

    if (newStatus === 'Paid') {
      updates.amountPaid = total;
      updates.balance = 0;
      updates.balanceRemaining = 0;
    } else if (newStatus === 'Pending Balance' || newStatus === 'Partially Paid') {
      const paid = Number(reservation.amountPaid) > 0 && Number(reservation.amountPaid) < total
        ? Number(reservation.amountPaid)
        : 1000;
      updates.amountPaid = paid;
      updates.balance = Math.max(0, total - paid);
      updates.balanceRemaining = Math.max(0, total - paid);
    } else if (newStatus === 'Refunded') {
      updates.paymentStatus = 'Refunded';
      updates.amountPaid = 0;
      updates.balance = 0;
      updates.balanceRemaining = 0;
      updates.status = 'Cancelled';
    } else if (newStatus === 'Unpaid') {
      updates.amountPaid = 0;
      updates.balance = total;
      updates.balanceRemaining = total;
    }

    const updated = window.MPRStore.updateReservation(resId, updates);
    refreshData();
    if (onShowToast) {
      onShowToast(`Payment status for ${resId} updated to ${newStatus}.`, '💳');
    }
    return updated;
  }, [refreshData, onShowToast]);

  const deleteBooking = useCallback((resId) => {
    if (!window.MPRStore) return false;
    window.MPRStore.deleteReservation(resId);
    refreshData();
    if (onShowToast) {
      onShowToast(`Reservation ${resId} removed.`, '🗑️');
    }
    return true;
  }, [refreshData, onShowToast]);

  const removeAllPaymentsAndReservations = useCallback(() => {
    if (!window.MPRStore) return { success: false };
    const res = window.MPRStore.removeAllPaymentsAndReservations();
    refreshData();
    if (onShowToast) {
      onShowToast('All payment & reservation records have been cleared.', '🧹');
    }
    return res;
  }, [refreshData, onShowToast]);

  const refreshLivePayments = useCallback(async () => {
    if (window.MPRStore && typeof window.MPRStore.syncWithBackend === 'function') {
      await window.MPRStore.syncWithBackend();
    }
    refreshData();
    if (onShowToast) {
      onShowToast('Payment & receipt ledger synced with database.', '🔄');
    }
  }, [refreshData, onShowToast]);

  const toggleFacilityStatus = useCallback((facilityId) => {
    if (!window.MPRStore) return;
    window.MPRStore.toggleFacilityStatus(facilityId);
    refreshData();
    if (onShowToast) {
      onShowToast('Facility status updated.', '🏡');
    }
  }, [refreshData, onShowToast]);

  const updateResortSettings = useCallback((newSettings) => {
    if (!window.MPRStore) return;
    const data = window.MPRStore.get();
    data.resortInfo = { ...data.resortInfo, ...newSettings };
    window.MPRStore.save(data);
    if (window.MPRApi && typeof window.MPRApi.updateSettings === 'function') {
      window.MPRApi.updateSettings({
        packagePrice: String(data.resortInfo.packagePrice),
        downpaymentPercent: String(data.resortInfo.downpaymentPercent),
        maxGuests: String(data.resortInfo.maxGuests)
      }).catch(() => {});
    }
    refreshData();
    if (onShowToast) {
      onShowToast('Resort package settings saved!', '⚙️');
    }
  }, [refreshData, onShowToast]);

  const markAllAlertsRead = useCallback(() => {
    if (!window.MPRStore) return;
    window.MPRStore.markAlertsRead();
    refreshData();
    if (onShowToast) {
      onShowToast('All admin alerts marked as read.', '✅');
    }
  }, [refreshData, onShowToast]);

  const toggleCustomerSuspension = useCallback((customerId) => {
    if (!window.MPRStore) return null;
    const res = window.MPRStore.toggleCustomerSuspension(customerId);
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(
        res.isSuspended ? `Suspended ${res.customer.name}` : `Reactivated ${res.customer.name}`,
        res.isSuspended ? '🚫' : '✅'
      );
    }
    return res;
  }, [refreshData, onShowToast]);

  const updateCustomerDetails = useCallback((customerId, updates) => {
    if (!window.MPRStore) return { success: false };
    const res = window.MPRStore.updateCustomerDetails(customerId, updates);
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(`Customer details updated for ${res.customer.name}.`, '✏️');
    }
    return res;
  }, [refreshData, onShowToast]);

  const deleteCustomerAccount = useCallback((customerId, options = { cancelBookings: true }) => {
    if (!window.MPRStore) return { success: false };
    const res = window.MPRStore.deleteCustomerAccount(customerId, options);
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(`Deleted customer profile: ${res.deletedName}.`, '🗑️');
    }
    return res;
  }, [refreshData, onShowToast]);

  const removeAllCustomerAccounts = useCallback(() => {
    if (!window.MPRStore) return { success: false };
    const res = window.MPRStore.removeAllCustomerAccounts();
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(`Cleared ${res.removedCustomers} customer records.`, '🧹');
    }
    return res;
  }, [refreshData, onShowToast]);

  const updateAuditHistoryStatus = useCallback((historyId, newStatus, optionalNote = '') => {
    if (!window.MPRStore) return { success: false };
    const res = window.MPRStore.updateAuditHistoryStatus(historyId, newStatus, optionalNote);
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(`Audit entry ${historyId} updated to "${newStatus}".`, '🛡️');
    }
    return res;
  }, [refreshData, onShowToast]);

  const sendCustomerChatMessage = useCallback((payload) => {
    if (!window.MPRStore) return null;
    const thread = window.MPRStore.sendCustomerChatMessage(payload);
    refreshData();
    return thread;
  }, [refreshData]);

  const sendAdminChatMessage = useCallback((threadId, text, adminName = 'Frances Claire (Admin)') => {
    if (!window.MPRStore) return null;
    const thread = window.MPRStore.sendAdminChatMessage(threadId, text, adminName);
    refreshData();
    if (thread && onShowToast) {
      onShowToast(`Reply sent to ${thread.customerName}.`, '💬');
    }
    return thread;
  }, [refreshData, onShowToast]);

  const markChatRead = useCallback((threadId, readerRole = 'admin') => {
    if (!window.MPRStore) return;
    window.MPRStore.markChatRead(threadId, readerRole);
    refreshData();
  }, [refreshData]);

  const dismissChat = useCallback((threadId) => {
    if (!window.MPRStore) return false;
    const ok = window.MPRStore.dismissChat(threadId);
    refreshData();
    if (ok && onShowToast) {
      onShowToast('Customer inquiry marked as resolved & dismissed.', '✅');
    }
    return ok;
  }, [refreshData, onShowToast]);

  const deleteChat = useCallback((threadId) => {
    if (!window.MPRStore) return false;
    const ok = window.MPRStore.deleteChat(threadId);
    refreshData();
    if (ok && onShowToast) {
      onShowToast('Chat conversation deleted.', '🗑️');
    }
    return ok;
  }, [refreshData, onShowToast]);

  const isDateBooked = useCallback((dateStr) => {
    if (!window.MPRStore) return false;
    return window.MPRStore.isDateBooked(dateStr);
  }, [storeData.reservations]);

  const isDatePending = useCallback((dateStr) => {
    if (!window.MPRStore) return false;
    return window.MPRStore.isDatePending(dateStr);
  }, [storeData.reservations]);

  const verifyAdminPassword = useCallback((inputPassword, actionLabel = 'Administrative Deletion') => {
    if (!window.MPRStore || typeof window.MPRStore.verifyAdminPassword !== 'function') {
      const ok = String(inputPassword || '').trim() === 'admin';
      return {
        valid: ok,
        message: ok ? '' : 'Incorrect administrator password. Action denied for security.'
      };
    }
    const res = window.MPRStore.verifyAdminPassword(inputPassword, actionLabel);
    refreshData();
    if (!res.valid && onShowToast) {
      onShowToast(res.message, '🔒');
    }
    return res;
  }, [refreshData, onShowToast]);

  const sendCustomSms = useCallback((payload) => {
    if (!window.MPRStore || typeof window.MPRStore.sendCustomSms !== 'function') {
      return { success: false, message: 'SMS store unavailable.' };
    }
    const res = window.MPRStore.sendCustomSms(payload);
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(`SMS sent to ${payload.recipient} (${payload.phone})!`, '📨');
    }
    return res;
  }, [refreshData, onShowToast]);

  const saveSmsGatewayConfig = useCallback((cfg) => {
    if (!window.MPRStore || typeof window.MPRStore.saveSmsGatewayConfig !== 'function') return null;
    const saved = window.MPRStore.saveSmsGatewayConfig(cfg);
    refreshData();
    if (onShowToast) {
      onShowToast(`SMS Gateway saved (${saved.provider})!`, '📲');
    }
    return saved;
  }, [refreshData, onShowToast]);

  const retentionPolicy = window.MPRStore && typeof window.MPRStore.getRetentionPolicy === 'function'
    ? window.MPRStore.getRetentionPolicy()
    : { bookingsRetentionDays: 1095, customersRetentionDays: 365, autoSaveFormDrafts: true, autoArchiveDeletedRecords: true };

  const retentionVault = window.MPRStore && typeof window.MPRStore.getRetentionVault === 'function'
    ? window.MPRStore.getRetentionVault()
    : [];

  const saveRetentionPolicy = useCallback((updates) => {
    if (!window.MPRStore || typeof window.MPRStore.saveRetentionPolicy !== 'function') return null;
    const saved = window.MPRStore.saveRetentionPolicy(updates);
    refreshData();
    if (onShowToast) {
      onShowToast('Data Retention Policy updated!', '🗄️');
    }
    return saved;
  }, [refreshData, onShowToast]);

  const restoreFromRetentionVault = useCallback((archiveId) => {
    if (!window.MPRStore || typeof window.MPRStore.restoreFromRetentionVault !== 'function') return null;
    const res = window.MPRStore.restoreFromRetentionVault(archiveId);
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(res.message, '♻️');
    }
    return res;
  }, [refreshData, onShowToast]);

  const sessionSecurityConfig = window.MPRStore && typeof window.MPRStore.getSessionSecurityConfig === 'function'
    ? window.MPRStore.getSessionSecurityConfig()
    : { adminIdleMinutes: 15, customerIdleMinutes: 30, maxSessionHours: 12, enforceTamperCheck: true };

  const activeSessionInfo = window.MPRStore && typeof window.MPRStore.getActiveSessionInfo === 'function'
    ? window.MPRStore.getActiveSessionInfo()
    : null;

  const saveSessionSecurityConfig = useCallback((updates) => {
    if (!window.MPRStore || typeof window.MPRStore.saveSessionSecurityConfig !== 'function') return null;
    const saved = window.MPRStore.saveSessionSecurityConfig(updates);
    refreshData();
    if (onShowToast) {
      onShowToast('Session Security settings updated!', '🔐');
    }
    return saved;
  }, [refreshData, onShowToast]);

  const forceRotateAllSessions = useCallback(() => {
    if (!window.MPRStore || typeof window.MPRStore.forceRotateAllSessions !== 'function') return null;
    const res = window.MPRStore.forceRotateAllSessions();
    refreshData();
    if (res?.success && onShowToast) {
      onShowToast(`Rotated session signing key! New ID: ${res.meta?.sessionId || 'Active'}`, '🔄');
    }
    return res;
  }, [refreshData, onShowToast]);

  const value = {
    storeData,
    resortInfo: storeData.resortInfo || { packagePrice: 15000, downpaymentPercent: 30, maxGuests: 20 },
    reservations: storeData.reservations || [],
    customers: storeData.customers || [],
    smsNotifications: storeData.smsNotifications || storeData.notifications || [],
    smsGatewayConfig: storeData.smsGatewayConfig || { provider: 'Semaphore PH / TiDB Gateway', senderName: 'MICHAELS', apiKey: '' },
    adminAlerts: storeData.adminAlerts || [],
    facilities: storeData.facilities || [],
    auditHistory: storeData.auditHistory || [],
    liveChats: storeData.liveChats || [],
    refreshData,
    addBooking,
    updateReservationStatus,
    rescheduleBooking,
    collectCashBalance,
    updatePaymentStatus,
    deleteBooking,
    removeAllPaymentsAndReservations,
    refreshLivePayments,
    toggleFacilityStatus,
    updateResortSettings,
    markAllAlertsRead,
    toggleCustomerSuspension,
    updateCustomerDetails,
    deleteCustomerAccount,
    removeAllCustomerAccounts,
    updateAuditHistoryStatus,
    sendCustomerChatMessage,
    sendAdminChatMessage,
    markChatRead,
    dismissChat,
    deleteChat,
    isDateBooked,
    isDatePending,
    verifyAdminPassword,
    sendCustomSms,
    saveSmsGatewayConfig,
    retentionPolicy,
    retentionVault,
    saveRetentionPolicy,
    restoreFromRetentionVault,
    sessionSecurityConfig,
    activeSessionInfo,
    saveSessionSecurityConfig,
    forceRotateAllSessions
  };

  return <ResortDataContext.Provider value={value}>{children}</ResortDataContext.Provider>;
}

export function useResortData() {
  const ctx = useContext(ResortDataContext);
  if (!ctx) throw new Error('useResortData must be used within a ResortDataProvider');
  return ctx;
}

window.MPRResortDataContext = { ResortDataProvider, useResortData };
