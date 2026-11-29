import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';

const AuthContext = createContext(null);

export function AuthProvider({ children, onShowToast, onPortalChange }) {
  const [currentUser, setCurrentUser] = useState(() => {
    return window.MPRStore ? window.MPRStore.getCurrentUser() : null;
  });
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState('login');
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);

  const refreshCurrentUser = useCallback(() => {
    if (window.MPRStore) {
      setCurrentUser(window.MPRStore.getCurrentUser());
    }
  }, []);

  useEffect(() => {
    window.addEventListener('storage', refreshCurrentUser);
    return () => window.removeEventListener('storage', refreshCurrentUser);
  }, [refreshCurrentUser]);

  const openAuthModal = useCallback((tab = 'login') => {
    setAuthModalTab(tab);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => {
    setAuthModalOpen(false);
  }, []);

  const login = useCallback(async (identifier, password, rememberMe = true) => {
    if (!window.MPRStore) return { success: false, message: 'Store not initialized.' };

    let result = window.MPRStore.authenticate(identifier, password, rememberMe);

    if (window.MPRApi && typeof window.MPRApi.login === 'function') {
      try {
        const apiRes = await window.MPRApi.login(identifier, password);
        if (apiRes && apiRes.user) {
          window.MPRStore.setCurrentUser(apiRes.user, rememberMe);
          result = { success: true, user: apiRes.user };
        }
      } catch (err) {
        // Fallback to local store result
      }
    }

    if (result.success) {
      setCurrentUser(result.user);
      setAuthModalOpen(false);
      if (onShowToast) {
        onShowToast(`Welcome back, ${result.user.name}!`, '👋');
      }
      if (result.user.role === 'admin' && onPortalChange) {
        onPortalChange('admin');
      }
    }
    return result;
  }, [onShowToast, onPortalChange]);

  const register = useCallback(async (payload) => {
    if (!window.MPRStore) return { success: false, message: 'Store not initialized.' };

    const result = window.MPRStore.registerCustomer(payload);
    if (result.success) {
      if (window.MPRApi && typeof window.MPRApi.register === 'function') {
        try {
          await window.MPRApi.register(payload);
        } catch (err) {
          console.warn('[API] Register fallback to local store:', err);
        }
      }
      setCurrentUser(result.user);
      setAuthModalOpen(false);
      if (onShowToast) {
        onShowToast(`Account created! Welcome, ${result.user.name}!`, '🎉');
      }
    }
    return result;
  }, [onShowToast]);

  const loginWithSocial = useCallback(async (provider) => {
    try {
      let profile = null;
      if (provider === 'google' && typeof window.signInWithGoogle === 'function') {
        profile = await window.signInWithGoogle();
      } else if (provider === 'facebook' && typeof window.signInWithFacebook === 'function') {
        profile = await window.signInWithFacebook();
      } else {
        // Simulated instant OAuth fallback if script wasn't loaded
        profile = {
          provider,
          uid: `${provider.toUpperCase()}-DEMO-001`,
          name: provider === 'google' ? 'Maria Clara Santos' : 'Juan Dela Cruz',
          email: provider === 'google' ? 'mariaclara.google@gmail.com' : 'juandelacruz.fb@gmail.com'
        };
      }

      if (!profile || !window.MPRStore) {
        return { success: false, message: 'Social login cancelled.' };
      }

      const result = window.MPRStore.authenticateSocial(profile);
      if (result.success) {
        setCurrentUser(result.user);
        setAuthModalOpen(false);
        if (onShowToast) {
          onShowToast(`Signed in with ${provider === 'google' ? 'Google' : 'Facebook'} as ${result.user.name}!`, '🎉');
        }
      }
      return result;
    } catch (err) {
      return { success: false, message: err?.message || 'Social sign-in failed.' };
    }
  }, [onShowToast]);

  const findUserByIdentity = useCallback((identity) => {
    if (!window.MPRStore) return null;
    return window.MPRStore.findUserByIdentity(identity);
  }, []);

  const resetPassword = useCallback(async (identifier, newPassword) => {
    if (!window.MPRStore) return { success: false, message: 'Store not initialized.' };
    const result = window.MPRStore.resetPassword(identifier, newPassword);
    if (window.MPRApi && typeof window.MPRApi.resetPassword === 'function') {
      try {
        await window.MPRApi.resetPassword(identifier, newPassword);
      } catch (e) {
        console.warn('[API] Reset password sync note:', e);
      }
    }
    if (result.success && result.user) {
      window.MPRStore.setCurrentUser(result.user, true);
      setCurrentUser(result.user);
      setAuthModalOpen(false);
      if (onShowToast) {
        onShowToast('🎉 Password reset successfully! You are now logged in.', '✅');
      }
      if (result.user.role === 'admin' && onPortalChange) {
        onPortalChange('admin');
      }
    }
    return result;
  }, [onShowToast, onPortalChange]);

  const requestLogout = useCallback(() => {
    setLogoutModalOpen(true);
  }, []);

  const cancelLogout = useCallback(() => {
    setLogoutModalOpen(false);
  }, []);

  const logout = useCallback(() => {
    if (window.MPRStore) {
      window.MPRStore.clearCurrentUser();
    }
    setCurrentUser(null);
    setLogoutModalOpen(false);
    if (onPortalChange) {
      onPortalChange('customer');
    }
    if (onShowToast) {
      onShowToast('You have been signed out safely.', '🔒');
    }
  }, [onPortalChange, onShowToast]);

  const updateProfile = useCallback((updates) => {
    if (!window.MPRStore || !currentUser) return { success: false };
    const result = window.MPRStore.updateUserProfile(currentUser.id, updates);
    if (result.success) {
      setCurrentUser(result.user);
      if (onShowToast) onShowToast('Profile updated successfully!', '✅');
    }
    return result;
  }, [currentUser, onShowToast]);

  const changePassword = useCallback((currentPassword, newPassword) => {
    if (!window.MPRStore || !currentUser) return { success: false };
    const result = window.MPRStore.changePassword(currentUser.id, currentPassword, newPassword);
    if (result.success && onShowToast) {
      onShowToast('Password changed successfully!', '🔐');
    }
    return result;
  }, [currentUser, onShowToast]);

  const value = {
    currentUser,
    isAdmin: currentUser?.role === 'admin',
    authModalOpen,
    authModalTab,
    logoutModalOpen,
    openAuthModal,
    closeAuthModal,
    login,
    register,
    loginWithSocial,
    findUserByIdentity,
    resetPassword,
    requestLogout,
    cancelLogout,
    logout,
    updateProfile,
    changePassword,
    refreshCurrentUser
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

window.MPRAuthContext = { AuthProvider, useAuth };
