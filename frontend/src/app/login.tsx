import { Link, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { View } from 'react-native';

import { API_URL } from '@/api/client';
import { useAuth } from '@/auth/AuthProvider';
import { space } from '@/theme/tokens';
import { Avatar, Button, Card, Row, Stack, T } from '@/ui/core';
import { Field, FormError } from '@/ui/form';
import { AuthShell } from '@/ui/AuthShell';

/** Synthetic demo accounts of the standard dataset (scripts/load_dataset.py --demo-logins), the same
 *  ones the README lists. Shown only when EXPO_PUBLIC_DEMO_PASSWORD is set. */
const DEMO = [
  ['Hassan Hashmi', 'es02-borrower@synthetic.invalid', 'Borrower with history (ES-02)'],
  ['Rizwan Javed', 'es01-newcomer@synthetic.invalid', 'Newcomer, no history (ES-01)'],
  ['Tahira Mirza', 'es13-v@synthetic.invalid', 'Community paths (ES-13)'],
  ['Saima Khan', 'cast-L2@synthetic.invalid', 'Lender'],
  ['Samina Siddiqui', 'mod-g7@synthetic.invalid', 'Moderator, Sector G-7'],
  ['Mohsin Qureshi', 'admin-1@synthetic.invalid', 'Platform admin'],
] as const;
const DEMO_PASSWORD = process.env.EXPO_PUBLIC_DEMO_PASSWORD ?? '';

export default function Login() {
  const { signIn, expired } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [slow, setSlow] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Pre-warm the backend while the user is on the login screen (no-op if already awake).
  useEffect(() => {
    fetch(`${API_URL}/health`).catch(() => {});
  }, []);

  useEffect(() => {
    if (!busy) return;
    const id = setTimeout(() => setSlow(true), 2500);
    return () => clearTimeout(id);
  }, [busy]);

  const go = async (em: string, pw: string, key: string) => {
    setError(null);
    if (!em.includes('@') || !pw) return setError('Enter your e-mail and password.');
    setSlow(false);
    setBusy(key);
    try {
      await signIn(em, pw);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not sign in.');
    } finally {
      setSlow(false);
      setBusy(null);
    }
  };

  return (
    <AuthShell backFallback="/welcome" title="Welcome back" sub="Log in to borrow, lend and see what needs you.">
      <Stack gap={space.lg}>
        {expired ? (
          <Card tone="saffron" pad={space.md} accessibilityLabel="Session ended">
            <T v="small">Your session has ended. Please log in again.</T>
          </Card>
        ) : null}
        <Field
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          textContentType="username"
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="current-password"
          textContentType="password"
          onSubmitEditing={() => go(email, password, 'form')}
        />
        <FormError>{error}</FormError>
        <Button
          label={busy === 'form' && slow ? 'Waking server…' : 'Log in'}
          block
          loading={busy === 'form'}
          onPress={() => go(email, password, 'form')}
        />
        <T v="small" color="text2" center>
          New here?{' '}
          <Link href="/register" replace>
            <T v="smallStrong" color="primary">
              Create an account
            </T>
          </Link>
        </T>
        <T v="xs" color="text3" center>
          E-mail or phone one-time codes come in iteration 3. Until then, a registered account signs in with its password.
        </T>
      </Stack>
      {DEMO_PASSWORD ? (
        <Card tone="muted" style={{ marginTop: space.x3, gap: space.sm }}>
          <T v="h3">Demo accounts</T>
          <T v="xs" color="text2">
            Synthetic people for the live demo. Never reuse this password anywhere real.
          </T>
          {DEMO.map(([name, em, role]) => (
            <Row key={em} gap={space.md} style={{ minHeight: 52 }}>
              <Avatar name={name} size={36} />
              <View style={{ flex: 1 }}>
                <T v="smallStrong">{name}</T>
                <T v="xs" color="text2">
                  {role}
                </T>
              </View>
              <Button
                label="Use"
                size="sm"
                kind="secondary"
                loading={busy === em}
                onPress={() => go(em, DEMO_PASSWORD, em)}
                accessibilityLabel={`Log in as ${name}, ${role}`}
              />
            </Row>
          ))}
        </Card>
      ) : null}
      <View style={{ height: space.lg }} />
      <Button label="Back to the start" kind="ghost" onPress={() => router.replace('/welcome')} />
    </AuthShell>
  );
}
