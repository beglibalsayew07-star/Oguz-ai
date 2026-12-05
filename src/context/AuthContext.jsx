import { createContext, useContext, useMemo, useState, useEffect } from 'react';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const AuthContext = createContext(null);

function getStoredSession() {
  const sessionToken = sessionStorage.getItem('ua_token') || '';
  const localToken = localStorage.getItem('ua_token') || '';
  const rememberMe = !sessionToken && Boolean(localToken);
  const storage = rememberMe ? localStorage : sessionStorage;
  const token = rememberMe ? localToken : sessionToken;
  if (!token) {
    localStorage.removeItem('ua_user');
    sessionStorage.removeItem('ua_user');
    return { token: '', user: null, rememberMe };
  }

  storage.removeItem('ua_user');
  return { token, user: null, rememberMe };
}

export function AuthProvider({ children }) {
  const [session] = useState(getStoredSession);
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(session.token);
  const [rememberMe, setRememberMe] = useState(session.rememberMe ?? true);
  const [loading, setLoading] = useState(false);
  const [isInitializing, setIsInitializing] = useState(Boolean(session.token));
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;

    if (user) {
      storage.setItem('ua_user', JSON.stringify(user));
    } else {
      storage.removeItem('ua_user');
    }
    otherStorage.removeItem('ua_user');
  }, [user, rememberMe]);

  useEffect(() => {
    const storage = rememberMe ? localStorage : sessionStorage;
    const otherStorage = rememberMe ? sessionStorage : localStorage;

    if (token) {
      storage.setItem('ua_token', token);
    } else {
      storage.removeItem('ua_token');
    }
    otherStorage.removeItem('ua_token');
  }, [token, rememberMe]);

  useEffect(() => {
    if (!token) return undefined;

    let active = true;
    const verifySession = async () => {
      let clearSession = false;
      try {
        const response = await fetch(`${API_BASE_URL}/auth/me`, {
          headers: {
  Authorization: `Bearer ${token}`,
},
        });
        const data = await response.json();

        if (!response.ok || !data.user) {
          clearSession = response.status === 401 || response.status === 403;
          throw new Error(data.message || 'Saklanan giriş maglumatlary nädogry ýa-da möhleti gutardy.');
        }

        if (active) {
          setUser(data.user);
          setSessionError('');
        }
      } catch (error) {
        if (active) {
          if (clearSession) setToken('');
          setSessionError(error instanceof TypeError || error instanceof SyntaxError
            ? 'Serwere birikmek bolmady. Internet baglanyşygyny barlaň.'
            : error.message || 'Giriş ýagdaýyny barlamak başartmady. Täzeden synanyşyň.');
        }
      } finally {
        if (active) setIsInitializing(false);
      }
    };

    verifySession();
    return () => {
      active = false;
    };
  }, [token]);

  const login = async ({ email, password, rememberMe: shouldRemember = true }) => {
    setLoading(true);
    setSessionError('');
    try {
      const response = await fetch(`${API_BASE_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase(), password }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Ulgama girmek başartmady. Täzeden synanyşyň.');
      }

      setUser(data.user);
      setToken(data.token);
      setRememberMe(Boolean(shouldRemember));
      setSessionError('');
      setIsInitializing(false);
      return data;
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error('Serwere birikmek bolmady. Internet baglanyşygyny barlaň.', { cause: error });
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const register = async ({ name, email, password, confirmPassword }) => {
    setLoading(true);
    setSessionError('');
    try {
      const response = await fetch(`${API_BASE_URL}/auth/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim().toLowerCase(),
          password,
          confirmPassword,
        }),
      });
      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || 'Hasaba durmak başartmady. Täzeden synanyşyň.');
      }

      setUser(data.user);
      setToken(data.token);
      setRememberMe(true);
      setSessionError('');
      setIsInitializing(false);
      return data;
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error('Serwere birikmek bolmady. Internet baglanyşygyny barlaň.', { cause: error });
      }
      throw error;
    } finally {
      setLoading(false);
    }
  };

  const logout = () => {
    setUser(null);
    setToken('');
    setSessionError('');
  };

  const updateUser = (updatedUser) => {
    setUser((currentUser) => (currentUser ? { ...currentUser, ...updatedUser } : currentUser));
  };

  const value = useMemo(
    () => ({
      user,
      token,
      loading,
      isInitializing,
      sessionError,
      login,
      register,
      logout,
      updateUser,
    }),
    [user, token, loading, isInitializing, sessionError]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('AuthContext-i ulanmaly');
  }
  return context;
}
