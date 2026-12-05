import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, loadToken, loadUser, saveToken, saveUser, setSessionLostHandler, tokenRole, unwrap, type StoredUser } from '@/api/client';
import { useLogin, useMe } from '@/api/hooks';

type Auth = {
  ready: boolean;
  signedIn: boolean;
  user: StoredUser | null;
  /** Platform role from the token: "ADMIN" or "MEMBER". */
  role: string | null;
  /** From GET /auth/me: an approved moderator of some community, or an admin. */
  canModerate: boolean;
  /** Set when the server stopped accepting the session; the sign-in page says so. */
  expired: boolean;
  /** False while /auth/me is still loading, so guards don't flash "not allowed". */
  accessKnown: boolean;
  signIn: (email: string, password: string, name?: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth>({
  ready: false,
  signedIn: false,
  user: null,
  role: null,
  canModerate: false,
  expired: false,
  accessKnown: false,
  signIn: async () => {},
  signOut: async () => {},
});

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const login = useLogin();
  const qc = useQueryClient();
  const [expired, setExpired] = useState(false);
  const meQuery = useMe(signedIn);
  const me = meQuery.data;

  useEffect(() => {
    Promise.all([loadToken(), loadUser()]).then(([token, u]) => {
      setSignedIn(!!token);
      setUser(u);
      setRole(tokenRole());
      setReady(true);
    });
  }, []);

  const signIn = useCallback(
    async (email: string, password: string, name?: string) => {
      const { access_token } = await login.mutateAsync({ email, password });
      const em = email.toLowerCase().trim();
      const local = em.split('@')[0] ?? em;
      // The real display name comes from /auth/me once it loads; this is only the first paint.
      const stored = { email: em, name: name || local.charAt(0).toUpperCase() + local.slice(1) };
      qc.clear(); // never show the previous person's data
      // Persist token & user in parallel; saveToken sets memoryToken synchronously so prefetches start immediately.
      const persist = Promise.all([saveToken(access_token), saveUser(stored)]);
      void qc.prefetchQuery({
        queryKey: ['requests'],
        queryFn: async () => unwrap(await api.GET('/api/v1/requests')),
      });
      void qc.prefetchQuery({
        queryKey: ['items'],
        queryFn: async () => unwrap(await api.GET('/api/v1/items')),
      });
      await persist;
      setUser(stored);
      setRole(tokenRole());
      setExpired(false);
      setSignedIn(true);
    },
    [login, qc],
  );

  const signOut = useCallback(async () => {
    await saveToken(null);
    await saveUser(null);
    qc.clear();
    setUser(null);
    setRole(null);
    setSignedIn(false);
  }, [qc]);

  // The server refused our token (expired or revoked): sign out once and tell the person why.
  useEffect(() => {
    setSessionLostHandler(() => {
      setExpired(true);
      void signOut();
    });
    return () => setSessionLostHandler(null);
  }, [signOut]);

  // The account's own name from /auth/me wins over the first-paint guess; it is saved for the next start.
  const shown = useMemo(() => (me && user ? { email: user.email, name: me.name } : user), [me, user]);
  useEffect(() => {
    if (shown && shown !== user) void saveUser(shown);
  }, [shown, user]);

  const value = useMemo(
    () => ({
      ready,
      signedIn,
      user: shown,
      role,
      canModerate: !!me?.can_moderate,
      expired,
      accessKnown: !meQuery.isPending || !signedIn,
      signIn,
      signOut,
    }),
    [ready, signedIn, shown, role, me, meQuery.isPending, expired, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
