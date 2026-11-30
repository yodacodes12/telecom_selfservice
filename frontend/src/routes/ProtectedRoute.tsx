import type { ReactNode } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { LoadingState } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import type { Role } from '../types/auth';

interface ProtectedRouteProps {
  /** Roles allowed to see the nested routes. Omit to allow any signed-in user. */
  roles?: Role[];
  children?: ReactNode;
}

/**
 * Guards nested routes: unauthenticated users go to /login (remembering where
 * they were heading); signed-in users without the right role go to /unauthorized.
 * The API enforces the same RBAC, so this is a UX guard, not the security boundary.
 */
export function ProtectedRoute({ roles, children }: ProtectedRouteProps) {
  const { user, initializing } = useAuth();
  const location = useLocation();

  if (initializing) return <LoadingState label="Restoring your session…" />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/unauthorized" replace />;

  return children ? <>{children}</> : <Outlet />;
}
