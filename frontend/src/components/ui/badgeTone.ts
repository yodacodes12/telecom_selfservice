export type BadgeTone = 'neutral' | 'brand' | 'success' | 'warning' | 'danger';

/** Maps common status strings to a badge tone. */
export function statusTone(status: string): BadgeTone {
  const s = status.toUpperCase();
  if (['ACTIVE', 'PAID', 'RESOLVED', 'APPROVED', 'COMPLETED', 'CONNECTED', 'OK'].includes(s))
    return 'success';
  if (
    ['PENDING', 'DUE', 'OPEN', 'IN_PROGRESS', 'SCHEDULED', 'PENDING_APPROVAL', 'MEDIUM'].includes(s)
  )
    return 'warning';
  if (
    ['SUSPENDED', 'FAILED', 'OVERDUE', 'REJECTED', 'HIGH', 'CRITICAL', 'DISCONNECTED'].includes(s)
  )
    return 'danger';
  if (['DRAFT', 'LOW'].includes(s)) return 'neutral';
  return 'brand';
}
