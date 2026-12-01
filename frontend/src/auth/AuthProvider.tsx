import { useQueryClient } from '@tanstack/react-query';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';

import { api, loadToken, loadUser, saveToken, saveUser, tokenRole, unwrap, type StoredUser } from '@/api/client';
import { useConsoleAccess, useLogin } from '@/api/hooks';

type Auth = {
  ready: boolean;
  signedIn: boolean;
  user: StoredUser | null;
  /** Platform role from the token: "ADMIN" or "MEMBER". */
  role: string | null;
  /** True when the moderation queue answers: a community moderator or an admin. */
  canModerate: boolean;
  signIn: (email: string, password: string, name?: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<Auth>({
  ready: false,
  signedIn: false,
  user: null,
  role: null,
  canModerate: false,
  signIn: async () => {},
  signOut: async () => {},
});

/** The seeded demo accounts (scripts/seed_demo.py, all synthetic) get their display names. The API
 *  has no "me" endpoint, so anyone else is shown by the name they registered with or their e-mail. */
const DEMO_NAMES: Record<string, string> = {
  // standard dataset (the live site)
  'es02-borrower@synthetic.invalid': 'Hassan Hashmi',
  'es01-newcomer@synthetic.invalid': 'Rizwan Javed',
  'es13-v@synthetic.invalid': 'Tahira Mirza',
  'es07-borrower@synthetic.invalid': 'Gulnaz Qureshi',
  'cast-l2@synthetic.invalid': 'Saima Khan',
  'mod-g7@synthetic.invalid': 'Samina Siddiqui',
  'mod-f10@synthetic.invalid': 'Parveen Malik',
  'mod-e7@synthetic.invalid': 'Rozina Cheema',
  'admin-1@synthetic.invalid': 'Mohsin Qureshi',
  // minimal seed (scripts/seed_demo.py)
  'borrower@example.test': 'Bilal',
  'borrower2@example.test': 'Chand',
  'lender@example.test': 'Ayesha',
  'moderator@example.test': 'Dua',
  'admin@example.test': 'Admin',
};

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [signedIn, setSignedIn] = useState(false);
  const [user, setUser] = useState<StoredUser | null>(null);
  const [role, setRole] = useState<string | null>(null);
  const login = useLogin();
  const qc = useQueryClient();
  const canModerate = useConsoleAccess(signedIn);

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
      const stored = { email: em, name: name || DEMO_NAMES[em] || local.charAt(0).toUpperCase() + local.slice(1) };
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

  const value = useMemo(
    () => ({ ready, signedIn, user, role, canModerate: canModerate || role === 'ADMIN', signIn, signOut }),
    [ready, signedIn, user, role, canModerate, signIn, signOut],
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
