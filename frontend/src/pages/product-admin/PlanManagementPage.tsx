import { useState, type FormEvent } from 'react';
import { CheckCircle2, History, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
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
import { useNotify } from '../../hooks/useNotify';
import {
  adminService,
  formatCountAllowance,
  formatDataAllowance,
  type PlanPayload,
} from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { AdminPlan, PlanStatus, PlanType } from '../../types/admin';

interface FormState {
  code: string;
  name: string;
  description: string;
  type: PlanType;
  status: PlanStatus;
  price: string;
  validityDays: string;
  dataMb: string;
  voiceMinutes: string;
  smsCount: string;
  launchAt: string;
  reason: string;
}

const EMPTY_FORM: FormState = {
  code: '',
  name: '',
  description: '',
  type: 'PREPAID',
  status: 'DRAFT',
  price: '299',
  validityDays: '28',
  dataMb: '42000',
  voiceMinutes: '',
  smsCount: '100',
  launchAt: '',
  reason: '',
};

function toFormState(plan: AdminPlan): FormState {
  return {
    code: plan.code,
    name: plan.name,
    description: plan.description ?? '',
    type: plan.type,
    status: plan.status,
    price: String(plan.price),
    validityDays: String(plan.validityDays),
    dataMb: plan.dataMb === null ? '' : String(plan.dataMb),
    voiceMinutes: plan.voiceMinutes === null ? '' : String(plan.voiceMinutes),
    smsCount: plan.smsCount === null ? '' : String(plan.smsCount),
    launchAt: plan.launchAt ? plan.launchAt.slice(0, 10) : '',
    reason: '',
  };
}

export function PlanManagementPage() {
  const notify = useNotify();
  const { data: plans, loading, error, reload } = useAsync(() => adminService.listPlans(), []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [historyPlan, setHistoryPlan] = useState<AdminPlan | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowEditor(true);
  };

  const openEdit = (plan: AdminPlan) => {
    setEditingId(plan.id);
    setForm(toFormState(plan));
    setShowEditor(true);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: PlanPayload = {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        type: form.type,
        status: form.status,
        price: Number(form.price),
        validityDays: Number(form.validityDays),
        dataMb: form.dataMb.trim() === '' ? null : Number(form.dataMb),
        voiceMinutes: form.voiceMinutes.trim() === '' ? null : Number(form.voiceMinutes),
        smsCount: form.smsCount.trim() === '' ? null : Number(form.smsCount),
        launchAt: form.launchAt ? new Date(`${form.launchAt}T00:00:00.000Z`).toISOString() : null,
        ...(editingId && form.reason.trim() ? { reason: form.reason.trim() } : {}),
      };
      if (editingId) {
        await adminService.updatePlan(editingId, payload);
        notify('success', 'Plan updated and version snapshot saved.');
      } else {
        await adminService.createPlan(payload);
        notify('success', 'Plan created successfully.');
      }
      setShowEditor(false);
      setEditingId(null);
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleRetire = async (plan: AdminPlan) => {
    try {
      await adminService.retirePlan(plan.id);
      notify('success', `Retired "${plan.name}".`);
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    }
  };

  const handleApprove = async (plan: AdminPlan) => {
    try {
      await adminService.approvePlan(plan.id);
      notify('success', `Approved "${plan.name}" for publishing.`);
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    }
  };

  const handleRollback = async (plan: AdminPlan, version: number) => {
    try {
      const updated = await adminService.rollbackPlan(plan.id, version);
      notify('success', `Rolled back "${updated.name}" to v${version}.`);
      setHistoryPlan(updated);
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState label="Loading plans…" />;
  if (error || !plans) return <ErrorState message={error ?? 'Failed to load plans'} onRetry={reload} />;

  const filtered =
    statusFilter === 'ALL' ? plans : plans.filter((p) => p.status === statusFilter);

  const columns: Column<AdminPlan>[] = [
    {
      key: 'name',
      header: 'Plan',
      render: (p) => (
        <div>
          <p className="font-medium text-slate-900">{p.name}</p>
          <p className="text-xs text-slate-500">
            {p.code} · v{p.version}
          </p>
        </div>
      ),
    },
    { key: 'type', header: 'Type', render: (p) => <Badge tone="brand">{p.type}</Badge> },
    { key: 'price', header: 'Price', render: (p) => `₹${p.price}` },
    { key: 'validity', header: 'Validity', render: (p) => `${p.validityDays}d` },
    {
      key: 'allowance',
      header: 'Allowances',
      render: (p) => (
        <span className="text-xs text-slate-600">
          {formatDataAllowance(p.dataMb)} · {formatCountAllowance(p.voiceMinutes, 'min')} ·{' '}
          {formatCountAllowance(p.smsCount, 'SMS')}
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (p) => (
        <div className="flex flex-col gap-1">
          <StatusBadge status={p.status} />
          {p.approvalStatus === 'PENDING_APPROVAL' && (
            <Badge tone="warning">Needs approval</Badge>
          )}
        </div>
      ),
    },
    {
      key: 'launch',
      header: 'Launch Date',
      render: (p) => (p.launchAt ? p.launchAt.slice(0, 10) : '—'),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (p) => (
        <div className="flex flex-wrap items-center gap-1">
          <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(p)}>
            Edit
          </Button>
          {p.approvalStatus === 'PENDING_APPROVAL' && (
            <Button
              size="sm"
              variant="ghost"
              icon={<CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />}
              onClick={() => handleApprove(p)}
            >
              Approve
            </Button>
          )}
          <Button
            size="sm"
            variant="ghost"
            icon={<History className="h-3.5 w-3.5" />}
            onClick={() => setHistoryPlan(p)}
          >
            v{p.version}
          </Button>
          {p.status !== 'RETIRED' && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
              onClick={() => handleRetire(p)}
            >
              Retire
            </Button>
          )}
        </div>
      ),
    },
  ];

  return (
    <>
      <PageHeader
        title="Plan Management"
        description="Create, edit, approve, retire and roll back prepaid and postpaid plans (FR-03)."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New Plan
          </Button>
        }
      />

      {showEditor && (
        <Card
          className="mb-6"
          title={editingId ? 'Edit Plan' : 'Create Plan'}
          description="Leave Data / Voice / SMS blank for Unlimited."
          actions={
            <Button size="sm" variant="ghost" onClick={() => setShowEditor(false)}>
              Cancel
            </Button>
          }
        >
          <form onSubmit={handleSubmit} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TextField
              label="Code"
              value={form.code}
              onChange={(e) => setForm({ ...form, code: e.target.value })}
              placeholder="PRE_COMBO_349"
              required
            />
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              placeholder="Combo 349"
              required
            />
            <SelectField
              label="Type"
              value={form.type}
              onChange={(e) => setForm({ ...form, type: e.target.value as PlanType })}
            >
              <option value="PREPAID">PREPAID</option>
              <option value="POSTPAID">POSTPAID</option>
            </SelectField>
            <TextField
              label="Price (₹)"
              type="number"
              min="1"
              step="0.01"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              required
            />
            <TextField
              label="Validity (days)"
              type="number"
              min="1"
              value={form.validityDays}
              onChange={(e) => setForm({ ...form, validityDays: e.target.value })}
              required
            />
            <SelectField
              label="Status"
              value={form.status}
              onChange={(e) => setForm({ ...form, status: e.target.value as PlanStatus })}
            >
              <option value="DRAFT">DRAFT</option>
              <option value="SCHEDULED">SCHEDULED</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="RETIRED">RETIRED</option>
            </SelectField>
            <TextField
              label="Data (MB)"
              type="number"
              min="0"
              placeholder="Unlimited"
              value={form.dataMb}
              onChange={(e) => setForm({ ...form, dataMb: e.target.value })}
            />
            <TextField
              label="Voice (minutes)"
              type="number"
              min="0"
              placeholder="Unlimited"
              value={form.voiceMinutes}
              onChange={(e) => setForm({ ...form, voiceMinutes: e.target.value })}
            />
            <TextField
              label="SMS count"
              type="number"
              min="0"
              placeholder="Unlimited"
              value={form.smsCount}
              onChange={(e) => setForm({ ...form, smsCount: e.target.value })}
            />
            <TextField
              label="Launch date"
              type="date"
              value={form.launchAt}
              onChange={(e) => setForm({ ...form, launchAt: e.target.value })}
              hint="Future dates stay hidden from catalog until launch date."
            />
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sm:col-span-2"
            />
            {editingId && (
              <TextField
                label="Change reason (for version history)"
                value={form.reason}
                onChange={(e) => setForm({ ...form, reason: e.target.value })}
                placeholder="e.g. Q1 pricing update"
                className="sm:col-span-2 lg:col-span-3"
              />
            )}
            <div className="flex items-center gap-2 sm:col-span-2 lg:col-span-3">
              <Button type="submit" loading={saving}>
                {editingId ? 'Save Changes' : 'Create Plan'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowEditor(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      {historyPlan && (
        <Card
          className="mb-6"
          title={`Version History — ${historyPlan.name} (current: v${historyPlan.version})`}
          description="Compare previous snapshots and restore an earlier version."
          actions={
            <Button size="sm" variant="ghost" onClick={() => setHistoryPlan(null)}>
              Close
            </Button>
          }
        >
          {historyPlan.versions.length === 0 ? (
            <p className="text-sm text-slate-500">
              No previous versions yet. Edit this plan to create a snapshot.
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 text-sm">
              {[...historyPlan.versions].reverse().map((ver) => (
                <li key={ver.version} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="font-medium text-slate-900">
                      v{ver.version} · ₹{ver.snapshot.price} · {ver.snapshot.validityDays}d ·{' '}
                      {ver.snapshot.status}
                    </p>
                    <p className="text-xs text-slate-500">
                      {ver.reason} — saved by {ver.savedBy} on{' '}
                      {new Date(ver.savedAt).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="secondary"
                    icon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={() => handleRollback(historyPlan, ver.version)}
                  >
                    Restore v{ver.version}
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <Card
        title={`Plans (${filtered.length})`}
        actions={
          <SelectField
            label=""
            aria-label="Filter by status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="w-40"
          >
            <option value="ALL">All statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="SCHEDULED">Scheduled</option>
            <option value="DRAFT">Draft</option>
            <option value="RETIRED">Retired</option>
          </SelectField>
        }
      >
        <DataTable columns={columns} rows={filtered} rowKey={(p) => p.id} emptyMessage="No plans match this filter" />
      </Card>
    </>
  );
}
