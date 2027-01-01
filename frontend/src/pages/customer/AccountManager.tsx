import { useState, type FormEvent } from 'react';
import { Button, Card, TextField, StatusBadge } from '../../components/ui';
import { VerificationForm } from '../../components/VerificationForm';
import { useAuth } from '../../hooks/useAuth';
import { useNotify } from '../../hooks/useNotify';
import { api, getErrorMessage } from '../../services/api';
import type { CustomerProfile } from '../../types/api';

const actions = {
  link: 'Add connection',
  alternate: 'Verify alternate contact',
  sim: 'Replace SIM',
};
export function AccountManager({
  profile,
  reload,
}: {
  profile: CustomerProfile;
  reload: () => void;
}) {
  const [action, setAction] = useState<keyof typeof actions | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { refresh } = useAuth();
  const notify = useNotify();
  function done(message: string) {
    notify('success', message);
    reload();
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api.patch('/customers/me', Object.fromEntries(new FormData(e.currentTarget)));
      await refresh();
      done('Profile updated.');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  }
  const lines = profile.accounts.flatMap((a) => a.connections);
  return (
    <div className="mt-6 grid items-start gap-6 xl:grid-cols-2">
      <Card title="Customer profile" description={'Primary number · ' + profile.phone}>
        <form onSubmit={save} className="grid grid-cols-2 gap-4">
          <TextField
            label="First name"
            name="firstName"
            defaultValue={profile.firstName}
            maxLength={60}
            required
          />
          <TextField
            label="Last name"
            name="lastName"
            defaultValue={profile.lastName}
            maxLength={60}
            required
          />
          <TextField
            label="Email"
            type="email"
            className="col-span-2"
            name="email"
            required
            defaultValue={profile.email}
            maxLength={254}
          />
          <TextField
            label="Street address"
            className="col-span-2"
            name="addressLine1"
            defaultValue={profile.addressLine1 ?? ''}
            maxLength={200}
          />
          <TextField label="City" name="city" defaultValue={profile.city ?? ''} maxLength={80} />
          <TextField label="State" name="state" defaultValue={profile.state ?? ''} maxLength={80} />
          <TextField
            label="Postal code"
            name="postalCode"
            defaultValue={profile.postalCode ?? ''}
            pattern="[0-9]{6}"
            maxLength={6}
          />
          <Button className="self-end" type="submit" loading={busy}>
            Save changes
          </Button>
          {error && (
            <p role="alert" className="col-span-2 text-sm text-rose-700">
              {error}
            </p>
          )}
        </form>
      </Card>
      <Card
        title="Connections and SIM security"
        description={
          profile.alternatePhone
            ? 'Verified alternate · ' + profile.alternatePhone
            : 'Verify an alternate contact before requesting a replacement SIM.'
        }
      >
        <div className="flex flex-wrap gap-2">
          {(Object.keys(actions) as (keyof typeof actions)[]).map((k) => (
            <Button
              size="sm"
              variant={action === k ? 'primary' : 'secondary'}
              key={k}
              disabled={k === 'sim' && !profile.alternatePhone}
              onClick={() => setAction(action === k ? null : k)}
            >
              {actions[k]}
            </Button>
          ))}
        </div>
        {action && (
          <div className="mt-5 border-t pt-5">
            <VerificationForm key={action} purpose={action} profile={profile} onDone={done} />
          </div>
        )}
        {!!profile.serviceRequests?.length && (
          <div className="mt-5 space-y-2 border-t pt-4">
            <h3 className="text-sm font-semibold">SIM replacement requests</h3>
            {profile.serviceRequests.map((r) => (
              <div
                className="flex flex-wrap items-center justify-between gap-2 text-xs"
                key={r.requestNumber}
              >
                <span>
                  {lines.find((l) => l.id === r.connectionId)?.msisdn} · {r.requestNumber}
                </span>
                <StatusBadge status={r.status} />
              </div>
            ))}
          </div>
        )}
      </Card>
    </div>
  );
}
