import React, { createContext, useContext, useState, useEffect } from 'react';
import authService from '../services/authService';
import { checkBackendHealth } from '../services/api';

const AuthContext = createContext();

const normalizeUser = (u) => {
  if (!u) return null;
  return {
    ...u,
    name: u.display_name || u.name || u.username || '',
    role: u.role || 'ML Engineer',
    avatar: u.avatar_url ?? u.avatar ?? '',
  };
};

export const AuthProvider = ({ children }) => {
  // Restore user session synchronously from localStorage on page reload
  const getStoredUser = () => {
    try {
      const stored = localStorage.getItem('neuroml_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  };

  const getStoredToken = () => {
    try {
      return localStorage.getItem('neuroml_token');
    } catch {
      return null;
    }
  };

  const initialUser = getStoredUser();
  const initialToken = getStoredToken();
  const hasStoredSession = !!(initialToken || initialUser);

  const [user, setUser] = useState(initialUser);
  const [isAuthenticated, setIsAuthenticated] = useState(hasStoredSession);
  // Never block the initial route on a sleeping Render backend when no local session exists
  const [isInitializing, setIsInitializing] = useState(false);
  const [demoMode, setDemoMode] = useState(false);

  const toggleDemoMode = () => {
    setDemoMode((prev) => !prev);
  };

  // Verify stored session in background, or warm up Render backend without blocking /login
  useEffect(() => {
    const checkAuthSession = async () => {
      const hasStoredToken = !!localStorage.getItem('neuroml_token');
      if (!hasStoredToken && !initialUser) {
        // Wake Render free-tier container in the background while user views /login
        checkBackendHealth().catch(() => {});
        return;
      }

      try {
        const userData = normalizeUser(await authService.getMe());
        if (userData && userData.id) {
          setUser(userData);
          setIsAuthenticated(true);
          try {
            localStorage.setItem('neuroml_user', JSON.stringify(userData));
          } catch (e) {}
        } else if (!hasStoredToken) {
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (err) {
        // If 401 Unauthorized, session has genuinely expired
        if (err.status === 401) {
          try {
            localStorage.removeItem('neuroml_token');
            localStorage.removeItem('neuroml_user');
          } catch (e) {}
          setUser(null);
          setIsAuthenticated(false);
        }
      } finally {
        setIsInitializing(false);
      }
    };

    checkAuthSession();

    const handleUnauthorized = () => {
      setUser(null);
      setIsAuthenticated(false);
      setIsInitializing(false);
    };
    window.addEventListener('neuroml:unauthorized', handleUnauthorized);

    // Keep Render warm only while user actively views the app (zero idle/closed-tab quota burn)
    const HEARTBEAT_MS = 10 * 60 * 1000;
    let lastPingAt = Date.now();
    const heartbeatId = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        lastPingAt = Date.now();
        checkBackendHealth(45000).catch(() => {});
      }
    }, HEARTBEAT_MS);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible' && Date.now() - lastPingAt >= HEARTBEAT_MS) {
        lastPingAt = Date.now();
        checkBackendHealth(45000).catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.removeEventListener('neuroml:unauthorized', handleUnauthorized);
      window.clearInterval(heartbeatId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const login = async (credentialsOrEmail, password) => {
    const creds = typeof credentialsOrEmail === 'object' && credentialsOrEmail !== null
      ? credentialsOrEmail
      : { email: credentialsOrEmail, password };
    const response = await authService.login(creds);
    const loggedUser = normalizeUser(response.user || response);
    const token = response.access_token;

    if (token) {
      try {
        localStorage.setItem('neuroml_token', token);
      } catch (e) {}
    }
    if (loggedUser) {
      try {
        localStorage.setItem('neuroml_user', JSON.stringify(loggedUser));
      } catch (e) {}
    }

    setUser(loggedUser);
    setIsAuthenticated(true);
    return loggedUser;
  };

  const register = async (credentialsOrUsername, email, password) => {
    const creds = typeof credentialsOrUsername === 'object' && credentialsOrUsername !== null
      ? credentialsOrUsername
      : { username: credentialsOrUsername, email, password };
    const response = await authService.register(creds);
    const registeredUser = normalizeUser(response.user || response);
    const token = response.access_token;

    if (token) {
      try {
        localStorage.setItem('neuroml_token', token);
      } catch (e) {}
    }
    if (registeredUser) {
      try {
        localStorage.setItem('neuroml_user', JSON.stringify(registeredUser));
      } catch (e) {}
    }

    setUser(registeredUser);
    setIsAuthenticated(true);
    return registeredUser;
  };

  const clearAuthStorage = () => {
    try {
      const uid = user?.id;
      localStorage.removeItem('neuroml_token');
      localStorage.removeItem('neuroml_user');
      localStorage.removeItem('neuroml_datasets');
      localStorage.removeItem('neuroml_models');
      localStorage.removeItem('neuroml_training_history');
      localStorage.removeItem('neuroml_predictions');
      if (uid) localStorage.removeItem(`neuroml_ws_v1_${uid}`);
    } catch (e) {}
  };

  const logout = async () => {
    try {
      await authService.logout();
    } catch (err) {
      console.warn('Logout API call failed:', err);
    } finally {
      clearAuthStorage();
      setUser(null);
      setIsAuthenticated(false);
    }
  };

  const deleteAccount = async () => {
    await authService.deleteAccount();
    clearAuthStorage();
    setUser(null);
    setIsAuthenticated(false);
  };

  const updateProfile = async (data) => {
    // Update optimistically, then persist to Neon PostgreSQL via PATCH /api/auth/me
    setUser((prev) => {
      const updated = normalizeUser({
        ...prev,
        ...data,
        display_name: data.name !== undefined ? data.name : prev?.display_name,
        avatar_url: data.avatar !== undefined ? data.avatar : prev?.avatar_url,
      });
      try {
        localStorage.setItem('neuroml_user', JSON.stringify(updated));
      } catch (e) {}
      return updated;
    });
    try {
      const remote = normalizeUser(await authService.updateProfile(data));
      if (remote) {
        setUser(remote);
        try {
          localStorage.setItem('neuroml_user', JSON.stringify(remote));
        } catch (e) {}
      }
      return true;
    } catch {
      return false;
    }
  };

  const enterDemoMode = async () => {
    try {
      await login('demo.engineer@neuroml.ai', 'demo123');
      return true;
    } catch {
      await register('Demo Engineer', 'demo.engineer@neuroml.ai', 'demo123');
      return true;
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated,
        isInitializing,
        login,
        register,
        logout,
        deleteAccount,
        updateProfile,
        enterDemoMode,
        demoMode,
        toggleDemoMode,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
