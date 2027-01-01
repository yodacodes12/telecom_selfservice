import { useState, useEffect, type FormEvent } from 'react';
import { api, getErrorMessage } from '../services/api';
import { useAuth } from '../hooks/useAuth';
import type { ApiSuccess, CustomerProfile } from '../types/api';
import type { LoginResponse } from '../types/auth';
import { Button, TextField, SelectField } from './ui';

interface Challenge {
  challengeId: string;
  expiresAt: string;
  maskedPhone: string;
  delivery: 'terminal' | 'sms';
}
type Purpose = 'lost' | 'login' | 'register' | 'alternate' | 'link' | 'sim';
interface Props {
  purpose: Purpose;
  profile?: CustomerProfile;
  onDone?: (message: string) => void;
}
const titles = {
  lost: 'Submit replacement request',
  login: 'Sign in',
  register: 'Create account',
  alternate: 'Confirm both numbers',
  link: 'Confirm connection',
  sim: 'Request SIM replacement',
};

export function VerificationForm({ purpose, profile, onDone }: Props) {
  const { acceptSession } = useAuth();
  const [pending, setPending] = useState<(Challenge & { sent: number }) | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now);
  const path = profile ? '/auth/account' : '/auth/otp';
  useEffect(() => {
    if (!pending) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [pending]);
  const remaining = pending
    ? Math.max(0, Math.ceil((Date.parse(pending.expiresAt) - now) / 1000))
    : 0;
  const cooldown = pending ? Math.max(0, 30 - Math.floor((now - pending.sent) / 1000)) : 0;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = e.currentTarget;
    const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value');
    const fields = Object.fromEntries(new FormData(form));
    setBusy(true);
    setError('');
    try {
      if (!pending || action === 'resend') {
        delete fields.code;
        delete fields.primaryCode;
        const { data } = await api.post<ApiSuccess<Challenge>>(path + '/request', {
          purpose,
          ...fields,
        });
        setPending({ ...data.data, sent: Date.now() });
        setNow(Date.now());
      } else {
        const { data } = await api.post<ApiSuccess<LoginResponse | { message: string }>>(
          path + '/verify',
          { challengeId: pending.challengeId, code: fields.code, primaryCode: fields.primaryCode },
        );
        if ('token' in data.data) acceptSession(data.data);
        else onDone?.(data.data.message);
      }
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="space-y-4" onSubmit={submit}>
      <div hidden={!!pending} className="space-y-4">
        {purpose === 'register' && (
          <>
            <div className="grid grid-cols-2 gap-3">
              <TextField name="firstName" label="First name" required maxLength={60} />
              <TextField name="lastName" label="Last name" required maxLength={60} />
            </div>
            <TextField label="Email" name="email" type="email" required maxLength={254} />
            <SelectField label="Account type" name="type">
              <option value="PREPAID">Prepaid</option>
              <option value="POSTPAID">Postpaid</option>
            </SelectField>
          </>
        )}
        {purpose === 'link' && (
          <>
            <SelectField name="accountId" label="Account" required>
              {profile?.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.accountNumber} · {a.type}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Nickname"
              name="nickname"
              maxLength={40}
              placeholder="Work or family"
            />
          </>
        )}
        {purpose === 'sim' ? (
          <>
            <SelectField label="Number to replace" name="connectionId" required>
              {profile?.accounts
                .flatMap((a) => a.connections)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.msisdn} · {c.nickname}
                  </option>
                ))}
            </SelectField>
            <p className="text-sm text-slate-600">
              We’ll verify the request using your saved alternate number ending in{' '}
              {profile?.alternatePhone?.slice(-4)}.
            </p>
          </>
        ) : (
          <TextField
            label={
              purpose === 'alternate'
                ? 'Alternate mobile number'
                : purpose === 'link'
                  ? 'New mobile number'
                  : 'Mobile number'
            }
            name="phone"
            required
            type="tel"
            autoComplete="tel"
            maxLength={24}
            pattern="(\+91[ ]?)?[6-9][0-9]{9}"
            placeholder="10 digits"
            hint={
              purpose === 'login'
                ? 'Enter your primary number. Demo: 9000000001'
                : purpose === 'alternate'
                  ? 'You need access to both your primary and alternate numbers.'
                  : 'Use a 10-digit Indian number or include +91.'
            }
          />
        )}
        {purpose === 'lost' && (
          <TextField
            label="Verified alternate number"
            name="alternate"
            type="tel"
            required
            pattern="(\+91[ ]?)?[6-9][0-9]{9}"
            placeholder="10 digits"
          />
        )}
      </div>
      {pending && (
        <div className="space-y-3" key={pending.challengeId}>
          <p className="text-sm text-slate-600">
            Code for {pending.maskedPhone} ·{' '}
            {remaining
              ? 'Expires in ' +
                Math.floor(remaining / 60) +
                ':' +
                String(remaining % 60).padStart(2, '0')
              : 'Expired'}
          </p>
          {pending.delivery === 'terminal' && (
            <p className="rounded-lg bg-brand-50 p-3 text-sm text-brand-900">
              Check the backend terminal for{' '}
              {purpose === 'alternate' ? 'both verification codes' : 'your verification code'}. Look
              for [OTP].
            </p>
          )}
          <TextField
            name="code"
            label={purpose === 'alternate' ? 'Alternate number code' : 'Verification code'}
            required
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="[0-9]{6}"
            maxLength={6}
          />
          {purpose === 'alternate' && (
            <TextField
              name="primaryCode"
              label="Primary number code"
              inputMode="numeric"
              required
              pattern="[0-9]{6}"
              maxLength={6}
            />
          )}
        </div>
      )}
      {error && (
        <p role="alert" className="text-sm text-rose-700">
          {error}
        </p>
      )}
      <Button type="submit" className="w-full" loading={busy} disabled={!!pending && !remaining}>
        {pending ? titles[purpose] : purpose === 'alternate' ? 'Send both codes' : 'Send code'}
      </Button>
      {pending && (
        <div className="flex justify-between">
          <Button
            type="button"
            variant="ghost"
            disabled={busy}
            onClick={() => {
              setPending(null);
              setError('');
            }}
          >
            Back
          </Button>
          <Button
            type="submit"
            value="resend"
            formNoValidate
            variant="ghost"
            disabled={busy || !!cooldown}
          >
            Resend{cooldown ? ' in ' + cooldown + 's' : ''}
          </Button>
        </div>
      )}
    </form>
  );
}
