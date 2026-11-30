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
        <h1 className="text-2xl font-semibold">Sign in</h1>
        <p className="mt-1 text-sm text-slate-500">
          Customers, care agents and product admins use the same sign-in.
        </p>

        <form className="mt-8 space-y-4" onSubmit={handleSubmit} noValidate>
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
          <p className="text-center text-xs text-slate-500">
            Mobile-number OTP sign-in for customers arrives in Phase 2.
          </p>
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
      </div>
    </AuthLayout>
  );
}
