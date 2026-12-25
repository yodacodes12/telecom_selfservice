import { useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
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
  type AddOnPayload,
} from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { AddOnCategory, AdminAddOn, PlanStatus, PlanType } from '../../types/admin';

interface FormState {
  code: string;
  name: string;
  description: string;
  category: AddOnCategory;
  status: PlanStatus;
  price: string;
  validityDays: string;
  dataMb: string;
  voiceMinutes: string;
  smsCount: string;
  applicablePlanTypes: PlanType[];
}

const EMPTY_FORM: FormState = {
  code: '',
  name: '',
  description: '',
  category: 'DATA',
  status: 'DRAFT',
  price: '98',
  validityDays: '28',
  dataMb: '10240',
  voiceMinutes: '',
  smsCount: '',
  applicablePlanTypes: ['PREPAID', 'POSTPAID'],
};

export function AddonManagementPage() {
  const notify = useNotify();
  const { data: addons, loading, error, reload } = useAsync(() => adminService.listAddOns(), []);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showEditor, setShowEditor] = useState(false);
  const [form, setForm] = useState<FormState>(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setShowEditor(true);
  };

  const openEdit = (addon: AdminAddOn) => {
    setEditingId(addon.id);
    setForm({
      code: addon.code,
      name: addon.name,
      description: addon.description ?? '',
      category: addon.category,
      status: addon.status,
      price: String(addon.price),
      validityDays: String(addon.validityDays),
      dataMb: addon.dataMb === null ? '' : String(addon.dataMb),
      voiceMinutes: addon.voiceMinutes === null ? '' : String(addon.voiceMinutes),
      smsCount: addon.smsCount === null ? '' : String(addon.smsCount),
      applicablePlanTypes: addon.applicablePlanTypes,
    });
    setShowEditor(true);
  };

  const togglePlanType = (type: PlanType) => {
    setForm((prev) => {
      const exists = prev.applicablePlanTypes.includes(type);
      const next = exists
        ? prev.applicablePlanTypes.filter((t) => t !== type)
        : [...prev.applicablePlanTypes, type];
      return { ...prev, applicablePlanTypes: next.length ? next : [type] };
    });
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload: AddOnPayload = {
        code: form.code.trim(),
        name: form.name.trim(),
        description: form.description.trim() || null,
        category: form.category,
        status: form.status,
        price: Number(form.price),
        validityDays: Number(form.validityDays),
        dataMb: form.dataMb.trim() === '' ? null : Number(form.dataMb),
        voiceMinutes: form.voiceMinutes.trim() === '' ? null : Number(form.voiceMinutes),
        smsCount: form.smsCount.trim() === '' ? null : Number(form.smsCount),
        applicablePlanTypes: form.applicablePlanTypes,
      };
      if (editingId) {
        await adminService.updateAddOn(editingId, payload);
        notify('success', 'Add-on updated.');
      } else {
        await adminService.createAddOn(payload);
        notify('success', 'Add-on created.');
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

  const handleRetire = async (addon: AdminAddOn) => {
    try {
      await adminService.retireAddOn(addon.id);
      notify('success', `Retired "${addon.name}".`);
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    }
  };

  if (loading) return <LoadingState label="Loading add-ons…" />;
  if (error || !addons) return <ErrorState message={error ?? 'Failed to load add-ons'} onRetry={reload} />;

  const columns: Column<AdminAddOn>[] = [
    {
      key: 'name',
      header: 'Add-on',
      render: (a) => (
        <div>
          <p className="font-medium text-slate-900">{a.name}</p>
          <p className="text-xs text-slate-500">{a.code}</p>
        </div>
      ),
    },
    { key: 'category', header: 'Category', render: (a) => <Badge tone="brand">{a.category}</Badge> },
    { key: 'price', header: 'Price', render: (a) => `₹${a.price}` },
    { key: 'validity', header: 'Validity', render: (a) => `${a.validityDays}d` },
    {
      key: 'allowance',
      header: 'Allowances',
      render: (a) => (
        <span className="text-xs text-slate-600">
          {a.dataMb ? formatDataAllowance(a.dataMb) : null}
          {a.voiceMinutes ? ` ${formatCountAllowance(a.voiceMinutes, 'min')}` : null}
          {a.smsCount ? ` ${formatCountAllowance(a.smsCount, 'SMS')}` : null}
          {!a.dataMb && !a.voiceMinutes && !a.smsCount ? '—' : null}
        </span>
      ),
    },
    {
      key: 'types',
      header: 'Plan Types',
      render: (a) => a.applicablePlanTypes.join(', '),
    },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
    {
      key: 'actions',
      header: 'Actions',
      render: (a) => (
        <div className="flex items-center gap-1">
          <Button size="sm" variant="ghost" icon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(a)}>
            Edit
          </Button>
          {a.status !== 'RETIRED' && (
            <Button
              size="sm"
              variant="ghost"
              icon={<Trash2 className="h-3.5 w-3.5 text-rose-600" />}
              onClick={() => handleRetire(a)}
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
        title="Add-on Management"
        description="Create, edit and retire add-on packs with custom usage allowances (FR-07)."
        actions={
          <Button icon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            New Add-on
          </Button>
        }
      />

      {showEditor && (
        <Card
          className="mb-6"
          title={editingId ? 'Edit Add-on' : 'Create Add-on'}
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
              required
            />
            <TextField
              label="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
            <SelectField
              label="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value as AddOnCategory })}
            >
              <option value="DATA">DATA</option>
              <option value="VOICE">VOICE</option>
              <option value="SMS">SMS</option>
              <option value="ROAMING">ROAMING</option>
              <option value="OTT">OTT</option>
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
              value={form.dataMb}
              onChange={(e) => setForm({ ...form, dataMb: e.target.value })}
            />
            <TextField
              label="Voice (minutes)"
              type="number"
              min="0"
              value={form.voiceMinutes}
              onChange={(e) => setForm({ ...form, voiceMinutes: e.target.value })}
            />
            <TextField
              label="SMS count"
              type="number"
              min="0"
              value={form.smsCount}
              onChange={(e) => setForm({ ...form, smsCount: e.target.value })}
            />
            <div className="sm:col-span-2 lg:col-span-3">
              <p className="mb-1.5 text-sm font-medium text-slate-700">Applicable plan types</p>
              <div className="flex gap-4 text-sm">
                {(['PREPAID', 'POSTPAID'] as PlanType[]).map((type) => (
                  <label key={type} className="inline-flex items-center gap-2 text-slate-700">
                    <input
                      type="checkbox"
                      checked={form.applicablePlanTypes.includes(type)}
                      onChange={() => togglePlanType(type)}
                      className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                    />
                    {type}
                  </label>
                ))}
              </div>
            </div>
            <TextField
              label="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="sm:col-span-2 lg:col-span-3"
            />
            <div className="flex gap-2 sm:col-span-2 lg:col-span-3">
              <Button type="submit" loading={saving}>
                {editingId ? 'Save Changes' : 'Create Add-on'}
              </Button>
              <Button type="button" variant="secondary" onClick={() => setShowEditor(false)}>
                Cancel
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card title={`Add-ons (${addons.length})`}>
        <DataTable columns={columns} rows={addons} rowKey={(a) => a.id} />
      </Card>
    </>
  );
}
