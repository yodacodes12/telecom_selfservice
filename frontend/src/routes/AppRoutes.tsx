import { lazy, Suspense } from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { LoadingState } from '../components/ui';
import { useAuth } from '../hooks/useAuth';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage, UnauthorizedPage } from '../pages/StatusPages';
import { homePathForRole, PORTALS } from './navigation';
import { ProtectedRoute } from './ProtectedRoute';

// Portal pages are code-split so each role only downloads its own console.
const AgentDashboardPage = lazy(() =>
  import('../pages/agent/AgentDashboardPage').then((m) => ({ default: m.AgentDashboardPage })),
);
const ComplaintsPage = lazy(() =>
  import('../pages/agent/ComplaintsPage').then((m) => ({ default: m.ComplaintsPage })),
);
const CustomerDetailsPage = lazy(() =>
  import('../pages/agent/CustomerDetailsPage').then((m) => ({ default: m.CustomerDetailsPage })),
);
const CustomerSearchPage = lazy(() =>
  import('../pages/agent/CustomerSearchPage').then((m) => ({ default: m.CustomerSearchPage })),
);
const GoodwillCreditsPage = lazy(() =>
  import('../pages/agent/GoodwillCreditsPage').then((m) => ({ default: m.GoodwillCreditsPage })),
);
const ServiceRequestsPage = lazy(() =>
  import('../pages/agent/ServiceRequestsPage').then((m) => ({ default: m.ServiceRequestsPage })),
);
const AddonsPage = lazy(() =>
  import('../pages/customer/AddonsPage').then((m) => ({ default: m.AddonsPage })),
);
const ConnectionsPage = lazy(() =>
  import('../pages/customer/ConnectionsPage').then((m) => ({ default: m.ConnectionsPage })),
);
const CustomerDashboardPage = lazy(() =>
  import('../pages/customer/DashboardPage').then((m) => ({ default: m.CustomerDashboardPage })),
);
const PlansPage = lazy(() =>
  import('../pages/customer/PlansPage').then((m) => ({ default: m.PlansPage })),
);
const RechargeBillsPage = lazy(() =>
  import('../pages/customer/RechargeBillsPage').then((m) => ({ default: m.RechargeBillsPage })),
);
const SupportPage = lazy(() =>
  import('../pages/customer/SupportPage').then((m) => ({ default: m.SupportPage })),
);
const UsagePage = lazy(() =>
  import('../pages/customer/UsagePage').then((m) => ({ default: m.UsagePage })),
);
const AddonManagementPage = lazy(() =>
  import('../pages/product-admin/AddonManagementPage').then((m) => ({
    default: m.AddonManagementPage,
  })),
);
const AdminDashboardPage = lazy(() =>
  import('../pages/product-admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
);
const EligibilityRulesPage = lazy(() =>
  import('../pages/product-admin/EligibilityRulesPage').then((m) => ({
    default: m.EligibilityRulesPage,
  })),
);
const PlanManagementPage = lazy(() =>
  import('../pages/product-admin/PlanManagementPage').then((m) => ({
    default: m.PlanManagementPage,
  })),
);
const ScheduledLaunchesPage = lazy(() =>
  import('../pages/product-admin/ScheduledLaunchesPage').then((m) => ({
    default: m.ScheduledLaunchesPage,
  })),
);
const UsersRolesPage = lazy(() =>
  import('../pages/product-admin/UsersRolesPage').then((m) => ({
    default: m.UsersRolesPage,
  })),
);
const SystemSettingsPage = lazy(() =>
  import('../pages/product-admin/SystemSettingsPage').then((m) => ({
    default: m.SystemSettingsPage,
  })),
);
const AuditLogsPage = lazy(() =>
  import('../pages/product-admin/AuditLogsPage').then((m) => ({
    default: m.AuditLogsPage,
  })),
);

const [customerPortal, agentPortal, adminPortal] = PORTALS;

function RootRedirect() {
  const { user, initializing } = useAuth();
  if (initializing) return <LoadingState label="Restoring your session…" />;
  return <Navigate to={user ? homePathForRole(user.role) : '/login'} replace />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState />}>
      <Routes>
        <Route path="/" element={<RootRedirect />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/unauthorized" element={<UnauthorizedPage />} />

        <Route element={<ProtectedRoute roles={customerPortal.roles} />}>
          <Route path="/customer" element={<DashboardLayout portal={customerPortal} />}>
            <Route index element={<CustomerDashboardPage />} />
            <Route path="connections" element={<ConnectionsPage />} />
            <Route path="usage" element={<UsagePage />} />
            <Route path="plans" element={<PlansPage />} />
            <Route path="billing" element={<RechargeBillsPage />} />
            <Route path="addons" element={<AddonsPage />} />
            <Route path="support" element={<SupportPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={agentPortal.roles} />}>
          <Route path="/agent" element={<DashboardLayout portal={agentPortal} />}>
            <Route index element={<AgentDashboardPage />} />
            <Route path="customers" element={<CustomerSearchPage />} />
            <Route path="customers/details" element={<CustomerDetailsPage />} />
            <Route path="service-requests" element={<ServiceRequestsPage />} />
            <Route path="complaints" element={<ComplaintsPage />} />
            <Route path="goodwill-credits" element={<GoodwillCreditsPage />} />
          </Route>
        </Route>

        <Route element={<ProtectedRoute roles={adminPortal.roles} />}>
          <Route path="/admin" element={<DashboardLayout portal={adminPortal} />}>
            <Route index element={<AdminDashboardPage />} />
            <Route path="plans" element={<PlanManagementPage />} />
            <Route path="addons" element={<AddonManagementPage />} />
            <Route path="eligibility" element={<EligibilityRulesPage />} />
            <Route path="launches" element={<ScheduledLaunchesPage />} />
            <Route path="users" element={<UsersRolesPage />} />
            <Route path="settings" element={<SystemSettingsPage />} />
            <Route path="audit-logs" element={<AuditLogsPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
