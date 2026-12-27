import { useMemo, useState } from 'react';
import { CheckCircle2, Sparkles } from 'lucide-react';
import {
  Badge,
  Button,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  SelectField,
  TextField,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useNotify } from '../../hooks/useNotify';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';
import type { EligibilityRules } from '../../types/admin';

function buildSentences(rules: EligibilityRules): string[] {
  const sentences: string[] = [];
  if (rules.customerType && rules.customerType !== 'ALL') {
    sentences.push(
      `${rules.customerType === 'PREPAID' ? 'Prepaid' : 'Postpaid'} customers only.`,
    );
  } else {
    sentences.push('Available to both Prepaid and Postpaid customers.');
  }
  if (rules.minTenureMonths != null && rules.maxTenureMonths != null) {
    sentences.push(`Tenure between ${rules.minTenureMonths} and ${rules.maxTenureMonths} months.`);
  } else if (rules.minTenureMonths != null) {
    sentences.push(`At least ${rules.minTenureMonths} months' tenure.`);
  } else if (rules.maxTenureMonths != null) {
    sentences.push(`Up to ${rules.maxTenureMonths} months' tenure.`);
  }
  if (rules.minBalance != null && rules.maxBalance != null) {
    sentences.push(`Account balance between ₹${rules.minBalance} and ₹${rules.maxBalance}.`);
  } else if (rules.minBalance != null) {
    sentences.push(`Minimum account balance of ₹${rules.minBalance}.`);
  } else if (rules.maxBalance != null) {
    sentences.push(`Maximum account balance of ₹${rules.maxBalance}.`);
  }
  if (rules.allowedCurrentPlans?.length) {
    sentences.push(`Current plan must be one of: ${rules.allowedCurrentPlans.join(', ')}.`);
  }
  if (rules.excludedCurrentPlans?.length) {
    sentences.push(`Excludes customers currently on: ${rules.excludedCurrentPlans.join(', ')}.`);
  }
  if (rules.kycRequired) {
    sentences.push('Customer must have completed KYC verification.');
  }
  return sentences;
}

interface RuleFormState {
  customerType: 'ALL' | 'PREPAID' | 'POSTPAID';
  minTenure: string;
  maxTenure: string;
  minBalance: string;
  maxBalance: string;
  allowedPlans: string;
  excludedPlans: string;
  kycRequired: boolean;
}

function rulesToForm(r: EligibilityRules | null | undefined): RuleFormState {
  return {
    customerType: r?.customerType ?? 'ALL',
    minTenure: r?.minTenureMonths != null ? String(r.minTenureMonths) : '',
    maxTenure: r?.maxTenureMonths != null ? String(r.maxTenureMonths) : '',
    minBalance: r?.minBalance != null ? String(r.minBalance) : '',
    maxBalance: r?.maxBalance != null ? String(r.maxBalance) : '',
    allowedPlans: r?.allowedCurrentPlans?.join(', ') ?? '',
    excludedPlans: r?.excludedCurrentPlans?.join(', ') ?? '',
    kycRequired: Boolean(r?.kycRequired),
  };
}

export function EligibilityRulesPage() {
  const notify = useNotify();
  const { data: plans, loading, error, reload } = useAsync(() => adminService.listPlans(), []);
  const [selectedPlanId, setSelectedPlanId] = useState<string>('');
  const [edits, setEdits] = useState<Partial<RuleFormState>>({});
  const [saving, setSaving] = useState(false);

  const activePlanId = selectedPlanId || plans?.[0]?.id || '';
  const selectedPlan = plans?.find((p) => p.id === activePlanId);

  const form: RuleFormState = useMemo(
    () => ({ ...rulesToForm(selectedPlan?.eligibilityRules), ...edits }),
    [selectedPlan, edits],
  );

  const draftRules: EligibilityRules = useMemo(
    () => ({
      customerType: form.customerType,
      minTenureMonths: form.minTenure.trim() === '' ? null : Number(form.minTenure),
      maxTenureMonths: form.maxTenure.trim() === '' ? null : Number(form.maxTenure),
      minBalance: form.minBalance.trim() === '' ? null : Number(form.minBalance),
      maxBalance: form.maxBalance.trim() === '' ? null : Number(form.maxBalance),
      allowedCurrentPlans: form.allowedPlans
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      excludedCurrentPlans: form.excludedPlans
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      kycRequired: form.kycRequired,
    }),
    [form],
  );

  const sentences = useMemo(() => buildSentences(draftRules), [draftRules]);

  const handleSave = async () => {
    if (!activePlanId) return;
    setSaving(true);
    try {
      await adminService.setEligibilityRules(activePlanId, draftRules);
      notify('success', 'Eligibility rules saved and recorded in audit log.');
      setEdits({});
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading eligibility rules…" />;
  if (error || !plans) return <ErrorState message={error ?? 'Failed to load plans'} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title="Plain-English Rule Builder"
        description="Define who can subscribe by customer type, current plan, tenure and balance (FR-04, BR-04)."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="Configure Rules">
          <div className="space-y-4">
            <SelectField
              label="Select plan"
              value={activePlanId}
              onChange={(e) => {
                setSelectedPlanId(e.target.value);
                setEdits({});
              }}
            >
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.code}) — {p.status}
                </option>
              ))}
            </SelectField>

            <div className="grid gap-4 sm:grid-cols-2">
              <SelectField
                label="Customer type"
                value={form.customerType}
                onChange={(e) =>
                  setEdits((prev) => ({
                    ...prev,
                    customerType: e.target.value as 'ALL' | 'PREPAID' | 'POSTPAID',
                  }))
                }
              >
                <option value="ALL">All (Prepaid & Postpaid)</option>
                <option value="PREPAID">Prepaid only</option>
                <option value="POSTPAID">Postpaid only</option>
              </SelectField>

              <div className="flex items-end pb-2">
                <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                  <input
                    type="checkbox"
                    checked={form.kycRequired}
                    onChange={(e) =>
                      setEdits((prev) => ({ ...prev, kycRequired: e.target.checked }))
                    }
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  Require KYC verification
                </label>
              </div>

              <TextField
                label="Minimum tenure (months)"
                type="number"
                min="0"
                placeholder="No minimum"
                value={form.minTenure}
                onChange={(e) => setEdits((prev) => ({ ...prev, minTenure: e.target.value }))}
              />
              <TextField
                label="Maximum tenure (months)"
                type="number"
                min="0"
                placeholder="No maximum"
                value={form.maxTenure}
                onChange={(e) => setEdits((prev) => ({ ...prev, maxTenure: e.target.value }))}
              />
              <TextField
                label="Minimum balance (₹)"
                type="number"
                min="0"
                placeholder="No minimum"
                value={form.minBalance}
                onChange={(e) => setEdits((prev) => ({ ...prev, minBalance: e.target.value }))}
              />
              <TextField
                label="Maximum balance (₹)"
                type="number"
                min="0"
                placeholder="No maximum"
                value={form.maxBalance}
                onChange={(e) => setEdits((prev) => ({ ...prev, maxBalance: e.target.value }))}
              />
            </div>

            <TextField
              label="Allowed current plans (comma-separated codes)"
              placeholder="e.g. PRE_BASIC_199, PRE_VALUE_299"
              value={form.allowedPlans}
              onChange={(e) => setEdits((prev) => ({ ...prev, allowedPlans: e.target.value }))}
            />
            <TextField
              label="Excluded current plans (comma-separated codes)"
              placeholder="e.g. PRE_LEGACY_99"
              value={form.excludedPlans}
              onChange={(e) => setEdits((prev) => ({ ...prev, excludedPlans: e.target.value }))}
            />

            <div className="pt-2">
              <Button loading={saving} onClick={handleSave}>
                Save Eligibility Rules
              </Button>
            </div>
          </div>
        </Card>

        <div className="space-y-6">
          <Card
            title="Plain-English Preview"
            description="Stored as structured JSON alongside the plan."
          >
            <div className="mb-3 flex items-center gap-2 text-xs font-medium text-brand-700">
              <Sparkles className="h-4 w-4" />
              Live rule summary
            </div>
            <ul className="space-y-2.5 text-sm text-slate-700">
              {sentences.map((s) => (
                <li key={s} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                  <span>{s}</span>
                </li>
              ))}
            </ul>
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-medium text-slate-500">Structured rule JSON</p>
              <pre className="max-h-56 overflow-auto rounded-lg bg-slate-900 p-3 text-xs text-slate-100">
                {JSON.stringify(draftRules, null, 2)}
              </pre>
            </div>
          </Card>

          {selectedPlan && (
            <Card title="Current Plan Status">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-600">{selectedPlan.name}</span>
                <Badge tone="brand">{selectedPlan.status}</Badge>
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Version v{selectedPlan.version} · ₹{selectedPlan.price}
              </p>
            </Card>
          )}
        </div>
      </div>
    </>
  );
}
