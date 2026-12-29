import { useEffect, useState } from 'react';
import { router } from 'expo-router';
import { api, setUnauthorizedHandler } from './api';
import { AuthUser, clearToken, getToken, setToken } from './auth';
import { registerForPush, unregisterPush } from './push';

// Signed-in user, cached for the app session. Filled from the login/sign-up response
// or, on a cold start with a stored token, from GET /auth/me.
let currentUser: AuthUser | null = null;
const listeners = new Set<(user: AuthUser | null) => void>();

function setCurrentUser(user: AuthUser | null) {
  currentUser = user;
  listeners.forEach((listener) => listener(user));
  // Workers get a notification on this phone when work is assigned to them
  if (user?.role === 'worker') registerForPush();
}

// Call after a successful login / sign-up / OTP verification
export async function startSession(token: string, user: AuthUser): Promise<void> {
  await setToken(token);
  (globalThis as any).__mobileToken = token;
  setCurrentUser(user);
}

export async function signOut(): Promise<void> {
  await unregisterPush();
  await clearToken();
  (globalThis as any).__mobileToken = null;
  setCurrentUser(null);
  router.replace('/auth/login');
}

setUnauthorizedHandler(() => {
  signOut();
});

async function loadUser(): Promise<AuthUser | null> {
  if (currentUser) return currentUser;
  const token = await getToken();
  if (!token) return null;
  (globalThis as any).__mobileToken = token;
  try {
    const res = await api.get('/auth/me');
    setCurrentUser(res.data.data);
  } catch {
    // 401s are handled by the api interceptor (signs out); other errors leave the user unknown
  }
  return currentUser;
}

// { user, ready } — ready becomes true once the stored session has been checked
export function useSession() {
  const [user, setUser] = useState<AuthUser | null>(currentUser);
  const [ready, setReady] = useState(currentUser !== null);

  useEffect(() => {
    let mounted = true;
    listeners.add(setUser);
    loadUser().then((loaded) => {
      if (!mounted) return;
      setUser(loaded);
      setReady(true);
    });
    return () => {
      mounted = false;
      listeners.delete(setUser);
    };
  }, []);

  return { user, ready };
}
