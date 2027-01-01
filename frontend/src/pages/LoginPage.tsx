import { VerificationForm } from '../components/VerificationForm';
import { LogIn } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { Button, TextField } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { useNotify } from '../hooks/useNotify';
import { AuthLayout } from '../layouts/AuthLayout';
import { getErrorMessage } from '../services/api';
import { homePathForRole, PORTALS } from '../routes/navigation';
import type { SessionUser } from '../types/auth';

const DEMO_ACCOUNTS = [
  { label: 'Administrator', email: 'admin@example.com' },
  { label: 'Customer', email: 'customer1@example.com' },
  { label: 'Care agent', email: 'agent1@example.com' },
  { label: 'Supervisor', email: 'supervisor@example.com' },
  { label: 'Product admin', email: 'productadmin@example.com' },
];

/** Return to the originally requested page when the role may see it; else the role home. */
function postLoginPath(user: SessionUser, from?: string) {
  const portal = PORTALS.find((p) => from?.startsWith(p.basePath));
  return from && portal?.roles.includes(user.role) ? from : homePathForRole(user.role);
}

export function LoginPage() {
  const { user, login } = useAuth();
  const notify = useNotify();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const [receipt, setReceipt] = useState('');
  const [mode, setMode] = useState<'lost' | 'password' | 'login' | 'register'>('password');
  const from = (location.state as { from?: string } | null)?.from;

  // Covers both "already signed in" and "just signed in": one redirect decision.
  if (user) return <Navigate to={postLoginPath(user, from)} replace />;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (!email || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    try {
      const signedIn = await login(email, password);
      notify('success', `Welcome back, ${signedIn.fullName.split(' ')[0]}`);
    } catch (err) {
      setError(getErrorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <AuthLayout>
      <div className="w-full max-w-sm">
        <h1 className="text-2xl font-semibold">
          {mode === 'lost'
            ? 'Replace a lost SIM'
            : mode === 'register'
              ? 'Create account'
              : 'Sign in'}
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          {mode === 'lost'
            ? 'Enter your primary mobile number and the alternate number you verified before losing your SIM.'
            : mode === 'password'
              ? 'Use your email and password, or choose mobile sign-in.'
              : mode === 'login'
                ? 'Sign in to your customer account by SMS.'
                : 'Verify your number to set up a customer account.'}
        </p>

        <div className="my-6 flex rounded-xl bg-slate-100 p-1">
          {(['password', 'login', 'register'] as const).map((key, i) => (
            <button
              key={key}
              type="button"
              aria-pressed={mode === key}
              className={
                'flex-1 rounded-lg px-2 py-2 text-sm font-medium ' +
                (mode === key ? 'bg-white text-brand-700 shadow-sm' : 'text-slate-600')
              }
              onClick={() => setMode(key)}
            >
              {['Password', 'Mobile OTP', 'Register'][i]}
            </button>
          ))}
        </div>
        {mode !== 'password' ? (
          <VerificationForm
            key={mode}
            purpose={mode}
            onDone={(message) => {
              setReceipt(message);
              setMode('login');
            }}
          />
        ) : (
          <>
            <form className="mt-4 space-y-4" onSubmit={handleSubmit} noValidate>
              <TextField
                label="Email"
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
              />
              <TextField
                label="Password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
              {error && (
                <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-700">
                  {error}
                </p>
              )}
              <Button
                type="submit"
                className="w-full"
                size="lg"
                loading={submitting}
                icon={<LogIn className="h-4 w-4" />}
              >
                Sign in
              </Button>
            </form>

            <div className="mt-8 rounded-xl border border-slate-200 bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                Demo accounts
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Password is the SEED_DEFAULT_PASSWORD from your local .env.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {DEMO_ACCOUNTS.map((a) => (
                  <button
                    key={a.email}
                    type="button"
                    onClick={() => setEmail(a.email)}
                    className="focus-ring rounded-lg border border-slate-200 px-3 py-2 text-left text-xs hover:border-brand-300 hover:bg-brand-50"
                  >
                    <span className="block font-medium text-slate-800">{a.label}</span>
                    <span className="block truncate text-slate-500">{a.email}</span>
                  </button>
                ))}
              </div>
            </div>
          </>
        )}
        {receipt && (
          <p role="status" className="mt-4 rounded-lg bg-green-50 p-3 text-sm text-green-900">
            {receipt}
          </p>
        )}
        {mode !== 'lost' && (
          <button
            type="button"
            onClick={() => {
              setReceipt('');
              setMode('lost');
            }}
            className="mt-5 text-sm font-medium text-brand-700 hover:underline"
          >
            Lost your SIM? Request a replacement
          </button>
        )}
      </div>
    </AuthLayout>
  );
}
