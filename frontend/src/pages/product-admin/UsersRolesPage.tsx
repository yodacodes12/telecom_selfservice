import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import { Avatar } from '../../components/admin/Avatar';
import {
  Badge,
  Button,
  Card,
  DataTable,
  ErrorState,
  LoadingState,
  PageHeader,
  SelectField,
  StatusBadge,
  TextField,
  type Column,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useAuth } from '../../hooks/useAuth';
import { useNotify } from '../../hooks/useNotify';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { ManagedUser, UserStatus } from '../../types/admin';
import type { Role } from '../../types/auth';

const ALL_ROLES: Role[] = ['CUSTOMER', 'AGENT', 'SUPERVISOR', 'PRODUCT_ADMIN', 'ADMINISTRATOR'];
const ALL_STATUSES: UserStatus[] = ['ACTIVE', 'LOCKED', 'DISABLED'];

export function UsersRolesPage() {
  const { user: currentUser } = useAuth();
  const isSysAdmin = currentUser?.role === 'ADMINISTRATOR';
  const notify = useNotify();
  const { data: users, loading, error, reload } = useAsync(() => adminService.listUsers(), []);
  const [showCreate, setShowCreate] = useState(false);
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('AGENT');
  const [saving, setSaving] = useState(false);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await adminService.createUser({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim() || null,
        role,
      });
      notify('success', `Created user "${fullName}" with role ${role}.`);
      setFullName('');
      setEmail('');
      setPhone('');
      setRole('AGENT');
      setShowCreate(false);
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleUpdate = async (id: string, patch: { role?: Role; status?: UserStatus }) => {
    try {
      await adminService.updateUser(id, patch);
      notify('success', 'User updated and recorded in audit log.');
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState label="Loading users…" />;
  if (error || !users) return <ErrorState message={error ?? 'Failed to load users'} onRetry={reload} />;

  const columns: Column<ManagedUser>[] = [
    {
      key: 'user',
      header: 'User',
      render: (u) => (
        <div className="flex items-center gap-3">
          <Avatar name={u.fullName} />
          <div>
            <p className="font-medium text-slate-900">{u.fullName}</p>
            <p className="text-xs text-slate-500">{u.email}</p>
          </div>
        </div>
      ),
    },
    { key: 'phone', header: 'Phone', render: (u) => u.phone ?? '—' },
    {
      key: 'role',
      header: 'Role',
      render: (u) => {
        const isSelf = currentUser?.id === u.id;
        return (
          <select
            aria-label={`Role for ${u.fullName}`}
            value={u.role}
            disabled={!isSysAdmin || isSelf}
            title={
              !isSysAdmin
                ? 'Only ADMINISTRATOR can change roles'
                : isSelf
                  ? 'You cannot change your own role'
                  : undefined
            }
            onChange={(e) => handleUpdate(u.id, { role: e.target.value as Role })}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
          >
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {r}
              </option>
            ))}
          </select>
        );
      },
    },
    {
      key: 'status',
      header: 'Status',
      render: (u) => {
        const isSelf = currentUser?.id === u.id;
        return (
          <div className="flex items-center gap-2">
            <StatusBadge status={u.status} />
            <select
              aria-label={`Status for ${u.fullName}`}
              value={u.status}
              disabled={!isSysAdmin || isSelf}
              title={
                !isSysAdmin
                  ? 'Only ADMINISTRATOR can change account status'
                  : isSelf
                    ? 'You cannot change your own status'
                    : undefined
              }
              onChange={(e) => handleUpdate(u.id, { status: e.target.value as UserStatus })}
              className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-800 focus:border-brand-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500"
            >
              {ALL_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        );
      },
    },
    {
      key: 'lastLogin',
      header: 'Last Login',
      render: (u) => (u.lastLoginAt ? new Date(u.lastLoginAt).toLocaleDateString() : 'Never'),
    },
  ];

  return (
    <>
      <PageHeader
        title="Users & Roles"
        description={
          isSysAdmin
            ? 'Create users and assign RBAC roles enforced by authentication.'
            : 'Read-only view. Only an ADMINISTRATOR can create users or change roles/status.'
        }
        actions={
          isSysAdmin ? (
            <Button icon={<Plus className="h-4 w-4" />} onClick={() => setShowCreate((v) => !v)}>
              {showCreate ? 'Close Form' : 'Add User'}
            </Button>
          ) : undefined
        }
      />

      {showCreate && (
        <Card className="mb-6" title="Create User">
          <form onSubmit={handleCreate} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <TextField
              label="Full name"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              required
            />
            <TextField
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <TextField
              label="Phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+919876500099"
            />
            <SelectField
              label="Role"
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
            >
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </SelectField>
            <div className="sm:col-span-2 lg:col-span-4">
              <Button type="submit" loading={saving}>
                Create User
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card
        title={`Users (${users.length})`}
        actions={
          <Badge tone="brand">
            {users.filter((u) => u.status === 'ACTIVE').length} active
          </Badge>
        }
      >
        <DataTable columns={columns} rows={users} rowKey={(u) => u.id} />
      </Card>
    </>
  );
}
