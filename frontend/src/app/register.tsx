import { Link, router } from 'expo-router';
import { MailCheck } from 'lucide-react-native';
import { useState } from 'react';

import { useRegister } from '@/api/hooks';
import { useAuth } from '@/auth/AuthProvider';
import { space } from '@/theme/tokens';
import { Button, Card, Stack, T, ToneIcon } from '@/ui/core';
import { CheckRow, Field, FormError } from '@/ui/form';
import { AuthShell } from '@/ui/AuthShell';

/** W8, FR-A-01: register with terms. The server answers 202 with one generic message whether or not
 *  the e-mail exists, so the screen never reveals existing accounts. */
export default function Register() {
  const reg = useRegister();
  const { signIn } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [terms, setTerms] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState<string | null>(null);
  const [signInError, setSignInError] = useState<string | null>(null);

  const submit = () => {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = 'Enter the name neighbours will see.';
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) e.email = 'Enter a valid e-mail address.';
    if (password.length < 8) e.password = 'Use at least 8 characters.';
    if (!terms) e.terms = 'You need to accept the terms to continue.';
    setErrors(e);
    if (Object.keys(e).length) return;
    reg.mutate(
      {
        display_name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        accepted_terms: true,
      },
      { onSuccess: (r) => setSent(r.message) },
    );
  };

  if (sent)
    return (
      <AuthShell backFallback="/welcome" title="Check your next step">
        <Card
          style={{
            alignItems: 'center',
            gap: space.md,
            paddingVertical: space.x3,
          }}>
          <ToneIcon icon={MailCheck} tone="green" size={64} />
          <T v="body" center>
            {sent}
          </T>
        </Card>
        <Stack gap={space.sm} style={{ marginTop: space.xl }}>
          <FormError>{signInError}</FormError>
          <Button label="Log in now" block onPress={() => signIn(email.trim(), password, name.trim()).catch((err) => setSignInError(err.message))} />
          <Button label="Back to the start" kind="ghost" block onPress={() => router.replace('/welcome')} />
        </Stack>
      </AuthShell>
    );

  return (
    <AuthShell
      backFallback="/welcome"
      title="Join Digital Mohalla"
      sub="Create your account, then join your mohalla with a quick location check or an invitation.">
      <Stack gap={space.lg}>
        <Field
          label="Your name"
          value={name}
          onChangeText={setName}
          autoComplete="name"
          error={errors.name}
          max={60}
          help="Shown to neighbours you lend to or borrow from."
        />
        <Field
          label="E-mail"
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          keyboardType="email-address"
          autoComplete="email"
          error={errors.email}
        />
        <Field
          label="Password"
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
          error={errors.password}
          help="At least 8 characters."
        />
        <Card tone="muted" pad={space.md}>
          <CheckRow
            label="I accept the terms and privacy notice"
            sub="Only your approximate area is kept. No exact address, no CNIC. Every assessment is decision support, not a guarantee."
            checked={terms}
            onChange={setTerms}
          />
          {errors.terms ? (
            <T v="xs" color="coral">
              {errors.terms}
            </T>
          ) : null}
        </Card>
        <FormError>{reg.error?.message}</FormError>
        <Button label="Create account" block loading={reg.isPending} onPress={submit} />
        <T v="small" color="text2" center>
          Already a member?{' '}
          <Link href="/login" replace>
            <T v="smallStrong" color="primary">
              Log in
            </T>
          </Link>
        </T>
      </Stack>
    </AuthShell>
  );
}
