/**
 * Central RBAC definition. Shared by the API (authorization middleware) and the
 * database seed so that roles in the DB and checks in code never drift apart.
 */
export const ROLES = ['CUSTOMER', 'AGENT', 'PRODUCT_ADMIN', 'SUPERVISOR', 'ADMINISTRATOR'] as const;
export type Role = (typeof ROLES)[number];

export const PERMISSIONS = {
  SELF_PROFILE_READ: 'self:profile:read',
  SELF_CONNECTIONS_READ: 'self:connections:read',
  SELF_USAGE_READ: 'self:usage:read',
  SELF_BILLING_READ: 'self:billing:read',
  SELF_PAYMENTS_WRITE: 'self:payments:write',
  SELF_PLANS_WRITE: 'self:plans:write',
  SELF_TICKETS_WRITE: 'self:tickets:write',
  CATALOG_READ: 'catalog:read',
  CUSTOMERS_READ: 'customers:read',
  CUSTOMERS_WRITE: 'customers:write',
  TICKETS_MANAGE: 'tickets:manage',
  SERVICE_REQUESTS_MANAGE: 'service-requests:manage',
  CREDITS_REQUEST: 'credits:request',
  CREDITS_APPROVE: 'credits:approve',
  CATALOG_MANAGE: 'catalog:manage',
  ELIGIBILITY_MANAGE: 'eligibility:manage',
  LAUNCHES_MANAGE: 'launches:manage',
  USERS_MANAGE: 'users:manage',
  SECURITY_SETTINGS_MANAGE: 'settings:security:manage',
  AUDIT_READ: 'audit:read',
} as const;
export type Permission = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

const P = PERMISSIONS;

const AGENT_PERMS: Permission[] = [
  P.CATALOG_READ,
  P.CUSTOMERS_READ,
  P.CUSTOMERS_WRITE,
  P.TICKETS_MANAGE,
  P.SERVICE_REQUESTS_MANAGE,
  P.CREDITS_REQUEST,
];

export const ROLE_PERMISSIONS: Record<Role, Permission[]> = {
  CUSTOMER: [
    P.SELF_PROFILE_READ,
    P.SELF_CONNECTIONS_READ,
    P.SELF_USAGE_READ,
    P.SELF_BILLING_READ,
    P.SELF_PAYMENTS_WRITE,
    P.SELF_PLANS_WRITE,
    P.SELF_TICKETS_WRITE,
    P.CATALOG_READ,
  ],
  AGENT: AGENT_PERMS,
  SUPERVISOR: [...AGENT_PERMS, P.CREDITS_APPROVE, P.AUDIT_READ],
  PRODUCT_ADMIN: [
    P.CATALOG_READ,
    P.CATALOG_MANAGE,
    P.ELIGIBILITY_MANAGE,
    P.LAUNCHES_MANAGE,
    P.AUDIT_READ,
  ],
  ADMINISTRATOR: [
    P.CATALOG_READ,
    P.USERS_MANAGE,
    P.SECURITY_SETTINGS_MANAGE,
    P.AUDIT_READ,
    P.CREDITS_APPROVE,
  ],
};

export const ROLE_DESCRIPTIONS: Record<Role, string> = {
  CUSTOMER: 'Subscriber managing their own connections, plans, usage and bills',
  AGENT: 'Customer care agent handling customer queries, tickets and service requests',
  SUPERVISOR: 'Customer care supervisor; agent rights plus approvals and audit access',
  PRODUCT_ADMIN: 'Product administrator managing plans, add-ons, eligibility and launches',
  ADMINISTRATOR: 'System administrator managing users, roles, security settings and audit logs',
};

export function roleHasPermission(role: Role, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}
