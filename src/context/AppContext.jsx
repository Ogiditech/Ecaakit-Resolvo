import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api, setUnauthorizedHandler } from '../lib/api';

const AppContext = createContext(null);

const readPref = (key, fallback) => {
  try {
    return localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
};

const writePref = (key, value) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — preference just won't persist */
  }
};

const emptySummary = { counts: { Open: 0, Pending: 0, Resolved: 0, Escalated: 0 }, notifications: [] };

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(() => readPref('resolvo-theme', 'dark'));
  const [agent, setAgent] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [summary, setSummary] = useState(emptySummary);
  const [readRefs, setReadRefs] = useState(() => {
    try {
      return new Set(JSON.parse(readPref('resolvo-read-notifications', '[]')));
    } catch {
      return new Set();
    }
  });
  const [toasts, setToasts] = useState([]);
  const profileQueue = useRef(Promise.resolve());

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    writePref('resolvo-theme', theme);
  }, [theme]);

  const toast = useCallback((message, type = 'success') => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, message, type }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  // --- auth ---------------------------------------------------------------
  useEffect(() => {
    api('/auth/me')
      .then((d) => setAgent(d.agent))
      .catch(() => setAgent(null))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(() => setAgent(null));
  }, []);

  const login = useCallback(async (email, password) => {
    const d = await api('/auth/login', { method: 'POST', body: { email, password } });
    setAgent(d.agent);
    return d.agent;
  }, []);

  const signup = useCallback(async (form) => {
    const d = await api('/auth/signup', { method: 'POST', body: form });
    setAgent(d.agent);
    return d.agent;
  }, []);

  const logout = useCallback(async () => {
    await api('/auth/logout', { method: 'POST' }).catch(() => {});
    setAgent(null);
    setSummary(emptySummary);
  }, []);

  const updateProfile = useCallback(
    async (patch) => {
      const keys = Object.keys(patch);
      let previous;
      setAgent((a) => {
        previous = a;
        return { ...a, ...patch }; // optimistic
      });
      // Apply only the fields this request changed, so an older response can't undo a newer change.
      const applyOnly = (source) => setAgent((a) => ({ ...a, ...Object.fromEntries(keys.map((k) => [k, source[k]])) }));
      // Saves run one at a time in click order, so quick double-clicks reach the database in the right order.
      const run = profileQueue.current.then(() => api('/profile', { method: 'PATCH', body: patch }));
      profileQueue.current = run.catch(() => {});
      try {
        const d = await run;
        applyOnly(d.agent);
        return d.agent;
      } catch (err) {
        applyOnly(previous);
        toast(err.message, 'error');
        throw err;
      }
    },
    [toast],
  );

  // --- navbar badge + notifications ---------------------------------------
  const refreshSummary = useCallback(async () => {
    try {
      setSummary(await api('/tickets?view=summary'));
    } catch {
      /* the page itself shows the error state */
    }
  }, []);

  useEffect(() => {
    if (!agent) return;
    refreshSummary();
    const id = setInterval(refreshSummary, 30000);
    return () => clearInterval(id);
  }, [agent?.id, refreshSummary]); // eslint-disable-line react-hooks/exhaustive-deps

  const notifications = summary.notifications.map((n) => ({ ...n, read: readRefs.has(`${n.ref}:${n.at}`) }));

  const markNotificationsRead = useCallback(() => {
    setReadRefs((prev) => {
      const next = new Set(prev);
      summary.notifications.forEach((n) => next.add(`${n.ref}:${n.at}`));
      writePref('resolvo-read-notifications', JSON.stringify([...next].slice(-200)));
      return next;
    });
  }, [summary.notifications]);

  const value = useMemo(
    () => ({
      theme,
      toggleTheme: () => setTheme((t) => (t === 'dark' ? 'light' : 'dark')),
      agent,
      authLoading,
      login,
      signup,
      logout,
      updateProfile,
      counts: summary.counts,
      refreshSummary,
      notifications,
      unreadCount: notifications.filter((n) => !n.read).length,
      markNotificationsRead,
      toasts,
      toast,
      dismissToast,
    }),
    [theme, agent, authLoading, login, signup, logout, updateProfile, summary.counts, refreshSummary, notifications, markNotificationsRead, toasts, toast, dismissToast],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
