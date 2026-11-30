import { ShieldAlert, SignpostBig } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { homePathForRole } from '../routes/navigation';

function StatusPage({ icon, title, message }: { icon: ReactNode; title: string; message: string }) {
  const { user } = useAuth();
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      {icon}
      <h1 className="text-2xl font-semibold">{title}</h1>
      <p className="max-w-md text-sm text-slate-500">{message}</p>
      <Link
        to={user ? homePathForRole(user.role) : '/login'}
        className="focus-ring rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700"
      >
        {user ? 'Go to my dashboard' : 'Go to sign in'}
      </Link>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <StatusPage
      icon={<SignpostBig className="h-12 w-12 text-slate-300" />}
      title="Page not found"
      message="The page you are looking for does not exist or has moved."
    />
  );
}

export function UnauthorizedPage() {
  return (
    <StatusPage
      icon={<ShieldAlert className="h-12 w-12 text-amber-400" />}
      title="Access restricted"
      message="Your role does not have access to this area. If you think this is a mistake, contact your administrator."
    />
  );
}
