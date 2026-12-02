import React, { createContext, useCallback, useContext, useState } from 'react';
import AuthOverlayModal from '../components/auth/AuthOverlayModal';

const AuthModalContext = createContext(null);

export function AuthModalProvider({ children }) {
  const [modalState, setModalState] = useState({
    open: false,
    mode: 'login', // 'login' | 'register' | 'forgot'
    email: '',
    registeredBanner: false,
    redirectTo: null,
  });

  const openAuthModal = useCallback(
    (mode = 'login', options = {}) => {
      setModalState({
        open: true,
        mode,
        email: options.email || '',
        registeredBanner: Boolean(options.registeredBanner),
        redirectTo: options.redirectTo || null,
      });
    },
    []
  );

  const closeAuthModal = useCallback(() => {
    setModalState((prev) => ({
      ...prev,
      open: false,
    }));
  }, []);

  const switchAuthMode = useCallback((mode, options = {}) => {
    setModalState((prev) => ({
      ...prev,
      open: true,
      mode,
      ...(options.email !== undefined ? { email: options.email } : {}),
      ...(options.registeredBanner !== undefined
        ? { registeredBanner: options.registeredBanner }
        : { registeredBanner: false }),
    }));
  }, []);

  return (
    <AuthModalContext.Provider
      value={{
        ...modalState,
        openAuthModal,
        openLogin: (opts) => openAuthModal('login', opts),
        openRegister: (opts) => openAuthModal('register', opts),
        openForgot: (opts) => openAuthModal('forgot', opts),
        closeAuthModal,
        switchAuthMode,
      }}
    >
      {children}
      <AuthOverlayModal />
    </AuthModalContext.Provider>
  );
}

export function useAuthModal() {
  const ctx = useContext(AuthModalContext);
  if (!ctx) {
    throw new Error('useAuthModal must be used inside AuthModalProvider');
  }
  return ctx;
}
