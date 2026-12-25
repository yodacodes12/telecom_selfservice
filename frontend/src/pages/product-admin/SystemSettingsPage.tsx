import { useState, type FormEvent } from 'react';
import { Save, ShieldAlert } from 'lucide-react';
import {
  Button,
  Card,
  ErrorState,
  LoadingState,
  PageHeader,
  TextField,
} from '../../components/ui';
import { useAsync } from '../../hooks/useAsync';
import { useNotify } from '../../hooks/useNotify';
import { adminService } from '../../services/adminService';
import { getErrorMessage } from '../../services/api';

interface SettingsEdits {
  goodwillApprovalThreshold?: number;
  maxActivePlansPerType?: number;
  defaultPlanValidityDays?: number;
  maxScheduledLaunchesAheadDays?: number;
  lowDataAlertThresholdPct?: number;
  otpExpirySeconds?: number;
  maxFailedLoginAttempts?: number;
  requireTwoPersonApproval?: boolean;
}

export function SystemSettingsPage() {
  const notify = useNotify();
  const { data: settings, loading, error, reload } = useAsync(() => adminService.getSettings(), []);
  const [edits, setEdits] = useState<SettingsEdits>({});
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      await adminService.updateSettings({
        goodwillApprovalThreshold:
          edits.goodwillApprovalThreshold ?? settings.goodwillApprovalThreshold,
        maxActivePlansPerType: edits.maxActivePlansPerType ?? settings.maxActivePlansPerType,
        defaultPlanValidityDays: edits.defaultPlanValidityDays ?? settings.defaultPlanValidityDays,
        maxScheduledLaunchesAheadDays:
          edits.maxScheduledLaunchesAheadDays ?? settings.maxScheduledLaunchesAheadDays,
        lowDataAlertThresholdPct:
          edits.lowDataAlertThresholdPct ?? settings.lowDataAlertThresholdPct,
        otpExpirySeconds: edits.otpExpirySeconds ?? settings.otpExpirySeconds,
        maxFailedLoginAttempts: edits.maxFailedLoginAttempts ?? settings.maxFailedLoginAttempts,
        requireTwoPersonApproval:
          edits.requireTwoPersonApproval ?? settings.requireTwoPersonApproval,
      });
      notify('success', 'System settings updated and recorded in audit log.');
      setEdits({});
      reload();
    } catch (err) {
      notify('error', getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingState label="Loading system settings…" />;
  if (error || !settings) return <ErrorState message={error ?? 'Failed to load settings'} onRetry={reload} />;

  return (
    <>
      <PageHeader
        title="System Settings"
        description="Configure limits, thresholds and goodwill credit approval rules (FR-12, AC-08)."
      />

      <form onSubmit={handleSave} className="space-y-6">
        <Card
          title={
            <span className="inline-flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-amber-600" />
              Goodwill Credit Approval Configuration
            </span>
          }
          description="Shared with Module 5 (Customer Care) via GET /api/v1/admin/settings."
        >
          <div className="max-w-sm">
            <TextField
              label="Supervisor approval threshold (₹)"
              type="number"
              min="0"
              value={String(edits.goodwillApprovalThreshold ?? settings.goodwillApprovalThreshold)}
              onChange={(e) =>
                setEdits((prev) => ({
                  ...prev,
                  goodwillApprovalThreshold: Number(e.target.value),
                }))
              }
              hint="Credits above this amount require supervisor approval."
              required
            />
          </div>
        </Card>

        <Card title="Catalog & Governance Limits">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TextField
              label="Max active plans per type"
              type="number"
              min="1"
              value={String(edits.maxActivePlansPerType ?? settings.maxActivePlansPerType)}
              onChange={(e) =>
                setEdits((prev) => ({ ...prev, maxActivePlansPerType: Number(e.target.value) }))
              }
              required
            />
            <TextField
              label="Default plan validity (days)"
              type="number"
              min="1"
              value={String(edits.defaultPlanValidityDays ?? settings.defaultPlanValidityDays)}
              onChange={(e) =>
                setEdits((prev) => ({ ...prev, defaultPlanValidityDays: Number(e.target.value) }))
              }
              required
            />
            <TextField
              label="Max scheduled launch horizon (days)"
              type="number"
              min="1"
              value={String(
                edits.maxScheduledLaunchesAheadDays ?? settings.maxScheduledLaunchesAheadDays,
              )}
              onChange={(e) =>
                setEdits((prev) => ({
                  ...prev,
                  maxScheduledLaunchesAheadDays: Number(e.target.value),
                }))
              }
              required
            />
            <div className="flex items-center sm:col-span-2 lg:col-span-3">
              <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={edits.requireTwoPersonApproval ?? settings.requireTwoPersonApproval}
                  onChange={(e) =>
                    setEdits((prev) => ({ ...prev, requireTwoPersonApproval: e.target.checked }))
                  }
                  className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                />
                Require two-person approval before publishing new plans
              </label>
            </div>
          </div>
        </Card>

        <Card title="Usage & Security Thresholds">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            <TextField
              label="Low-data alert threshold (%)"
              type="number"
              min="1"
              max="99"
              value={String(edits.lowDataAlertThresholdPct ?? settings.lowDataAlertThresholdPct)}
              onChange={(e) =>
                setEdits((prev) => ({
                  ...prev,
                  lowDataAlertThresholdPct: Number(e.target.value),
                }))
              }
              required
            />
            <TextField
              label="OTP expiry (seconds)"
              type="number"
              min="30"
              value={String(edits.otpExpirySeconds ?? settings.otpExpirySeconds)}
              onChange={(e) =>
                setEdits((prev) => ({ ...prev, otpExpirySeconds: Number(e.target.value) }))
              }
              required
            />
            <TextField
              label="Max failed login attempts"
              type="number"
              min="1"
              value={String(edits.maxFailedLoginAttempts ?? settings.maxFailedLoginAttempts)}
              onChange={(e) =>
                setEdits((prev) => ({ ...prev, maxFailedLoginAttempts: Number(e.target.value) }))
              }
              required
            />
          </div>
        </Card>

        <div className="flex items-center justify-between gap-4">
          <p className="text-xs text-slate-500">
            Last updated by {settings.updatedBy} on{' '}
            {new Date(settings.updatedAt).toLocaleString()}
          </p>
          <Button type="submit" loading={saving} icon={<Save className="h-4 w-4" />}>
            Save Settings
          </Button>
        </div>
      </form>
    </>
  );
}
