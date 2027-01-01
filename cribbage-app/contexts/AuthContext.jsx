'use client';

import { createContext, useState, useEffect, useContext, useCallback, useRef } from 'react';
import { setCookie, destroyCookie } from 'nookies';
import { userPool } from '@/lib/cognito';
import { clearGuestGame } from '@/lib/guestGame';

export const AuthContext = createContext();

function setToken(session) {
  setCookie(null, 'token', session.getIdToken().getJwtToken(), {
    path: '/', sameSite: 'lax', secure: process.env.NODE_ENV === 'production',
    maxAge: 30 * 24 * 60 * 60,
  });
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [status, setStatus] = useState('checking');
  const generation = useRef(0);

  const finish = useCallback((account, nextStatus) => {
    generation.current++;
    if (account) clearGuestGame();
    if (nextStatus === 'guest') destroyCookie(null, 'token', { path: '/' });
    setUser(account);
    setStatus(nextStatus);
  }, []);

  const check = useCallback((preserve = false) => {
    const attempt = ++generation.current;
    const unavailable = () => {
      if (attempt === generation.current) setStatus('unavailable');
    };
    try {
      const account = userPool.getCurrentUser();
      if (!account) return preserve ? unavailable() : finish(null, 'guest');
      const timeout = setTimeout(unavailable, 6000);
      account.getSession((err, session) => {
        if (attempt !== generation.current) return;
        if (err || !session?.isValid()) {
          clearTimeout(timeout);
          if (preserve) return unavailable();
          if (err && err.code !== 'NotAuthorizedException' && !/authenticate/i.test(err.message)) return unavailable();
          return finish(null, 'guest');
        }
        account.getUserAttributes((error, attributes) => {
          clearTimeout(timeout);
          if (attempt !== generation.current) return;
          if (error) return unavailable();
          account.attributes = Object.fromEntries(attributes.map(a => [a.getName(), a.getValue()]));
          setToken(session);
          finish(account, 'member');
        });
      });
    } catch { unavailable(); }
  }, [finish]);

  useEffect(() => {
    const changed = (event) => {
      if (event.key === null || event.key.endsWith('.LastAuthUser')) {
        if (userPool.getCurrentUser()?.getUsername() === user?.getUsername()) return;
        setStatus('checking');
        setUser(null);
        check();
      }
    };
    window.addEventListener('storage', changed);
    return () => window.removeEventListener('storage', changed);
  }, [check, user]);

  useEffect(() => {
    const timer = setTimeout(check, 0);
    return () => clearTimeout(timer);
  }, [check]);

  // Renew before private operations. Pin each request to the mounted account
  // even if a different tab changes the shared cookie during a save.
  const accountFetch = useCallback(async (path, options = {}) => {
    const attempt = generation.current;
    const current = userPool.getCurrentUser();
    if (!user || current?.getUsername() !== user.getUsername()) throw new Error('Account changed');
    try {
      const session = await new Promise((resolve, reject) =>
        current.getSession((error, value) => error ? reject(error) : resolve(value)));
      if (attempt !== generation.current || !session?.isValid()) throw new Error('Session expired');
      setToken(session);
      const response = await fetch(path, { ...options, headers: {
        ...options.headers, Authorization: 'Bearer ' + session.getIdToken().getJwtToken(),
      } });
      if (response.status === 401 || (path.startsWith('/api/game-') && !response.ok)) {
        throw new Error('Account request failed');
      }
      return response;
    } catch (error) {
      if (attempt === generation.current && path.startsWith('/api/game-')) setStatus('paused');
      throw error;
    }
  }, [user]);

  const signOut = () => {
    userPool.getCurrentUser()?.signOut();
    try { localStorage.removeItem('isLoggedIn'); } catch { /* Storage disabled. */ }
    finish(null, 'guest');
  };

  return (
    <AuthContext.Provider value={{
      user, status, loading: status === 'checking', isGuest: status === 'guest' || status === 'offline',
      setUser: account => finish(account, 'member'), signOut, check: () => check(!!user), accountFetch,
      playOffline: () => finish(null, 'offline'),
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
