import { CheckCircle2, Eye, Gift, ShieldCheck, XCircle } from 'lucide-react';
import { useState } from 'react';
import {
  CareDetailDrawer,
  CarePreviewBanner,
  CareShell,
  CareStatCard,
  CareStatusBadge,
} from '../../components/care/CareUI';
import { useCareData } from '../../components/care/useCareData';
import { Button, Card, DataTable, PageHeader } from '../../components/ui';
import { useAuth } from '../../hooks/useAuth';
import type { SampleGoodwillCredit } from '../../types/support';

export function GoodwillCreditsPage() {
  const { goodwillCredits } = useCareData();
  const { user } = useAuth();
  const isSupervisor = user?.role === 'SUPERVISOR';
  const [selectedCredit, setSelectedCredit] = useState<SampleGoodwillCredit | null>(null);

  const pendingCount = goodwillCredits.filter(
    (c) => c.status === 'PENDING_APPROVAL',
  ).length;
  const approvedCount = goodwillCredits.filter((c) => c.status === 'APPROVED').length;
  const rejectedCount = goodwillCredits.filter((c) => c.status === 'REJECTED').length;

  return (
    <CareShell>
      <PageHeader
        title="Goodwill Credits"
        description={
          isSupervisor
            ? 'Preview goodwill credit requests awaiting supervisor review and past approval decisions.'
            : 'Preview goodwill credit requests submitted for affected customers and their approval status.'
        }
      />

      <CarePreviewBanner>
        Showing sample goodwill credit records only. Supervisor approval actions and actual billing
        or balance adjustments are not active yet and will be implemented in a later review.
      </CarePreviewBanner>

      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <CareStatCard
          label="Pending Approval"
          value={pendingCount}
          hint="Awaiting supervisor decision"
          icon={Gift}
          tone="amber"
        />
        <CareStatCard
          label="Approved"
          value={approvedCount}
          hint="Sample approved credits"
          icon={CheckCircle2}
          tone="emerald"
        />
        <CareStatCard
          label="Rejected"
          value={rejectedCount}
          hint="Sample declined requests"
          icon={XCircle}
          tone="rose"
        />
      </div>

      <Card
        title="Goodwill credit requests"
        description="Status preview across Pending, Approved, and Rejected records."
      >
        <DataTable
          rows={goodwillCredits}
          rowKey={(r) => r.id}
          caption="Sample goodwill credit requests"
          columns={[
            {
              key: 'credit',
              header: 'Credit ID',
              render: (r) => (
                <span className="care-tabular font-semibold text-[#0F172A]">{r.creditNumber}</span>
              ),
            },
            {
              key: 'customer',
              header: 'Customer',
              render: (r) => (
                <div>
                  <p className="font-medium text-[#0F172A]">{r.customerName}</p>
                  <p className="care-tabular text-xs text-[#475569]">{r.customerNumber}</p>
                </div>
              ),
            },
            {
              key: 'ticket',
              header: 'Ticket Ref',
              render: (r) => <span className="care-tabular text-[#475569]">{r.ticketNumber}</span>,
            },
            {
              key: 'amount',
              header: 'Amount',
              render: (r) => (
                <span className="care-tabular font-semibold text-[#0F172A]">
                  ₹{r.amount.toFixed(2)}
                </span>
              ),
            },
            {
              key: 'reason',
              header: 'Reason',
              className: 'min-w-[200px] px-5 py-3 text-[#475569]',
              render: (r) => r.reason,
            },
            {
              key: 'requestedBy',
              header: 'Requested By',
              render: (r) => <span className="text-[#475569]">{r.requestedBy}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <CareStatusBadge status={r.status} />,
            },
            {
              key: 'action',
              header: 'Preview',
              render: (r) => (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  icon={<Eye className="h-3.5 w-3.5" aria-hidden />}
                  className="care-btn-ghost"
                  onClick={() => setSelectedCredit(r)}
                >
                  Review
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <CareDetailDrawer
        open={Boolean(selectedCredit)}
        title={selectedCredit?.creditNumber ?? ''}
        subtitle={
          selectedCredit
            ? `${selectedCredit.customerName} · Ticket ${selectedCredit.ticketNumber}`
            : undefined
        }
        onClose={() => setSelectedCredit(null)}
        footer={
          <div className="flex flex-wrap items-center justify-end gap-2">
            {isSupervisor && selectedCredit?.status === 'PENDING_APPROVAL' && (
              <>
                <Button type="button" variant="danger" disabled>
                  Reject (Later Review)
                </Button>
                <Button type="button" className="care-btn-primary" disabled>
                  Approve (Later Review)
                </Button>
              </>
            )}
            <Button type="button" variant="secondary" onClick={() => setSelectedCredit(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedCredit && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center justify-between gap-3">
              <CareStatusBadge status={selectedCredit.status} />
              <span className="care-tabular text-xl font-bold text-[#0F172A]">
                ₹{selectedCredit.amount.toFixed(2)}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div>
                <dt className="text-xs font-medium text-[#475569]">Customer</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedCredit.customerName}
                </dd>
                <dd className="care-tabular text-xs text-[#475569]">
                  {selectedCredit.customerNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Related ticket</dt>
                <dd className="care-tabular mt-0.5 font-medium text-[#0F172A]">
                  {selectedCredit.ticketNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Requested by</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">{selectedCredit.requestedBy}</dd>
                <dd className="care-tabular text-xs text-[#475569]">
                  {selectedCredit.requestedAt}
                </dd>
              </div>
              {selectedCredit.reviewedBy && (
                <div>
                  <dt className="text-xs font-medium text-[#475569]">Reviewed by</dt>
                  <dd className="mt-0.5 font-medium text-[#0F172A]">
                    {selectedCredit.reviewedBy}
                  </dd>
                  <dd className="care-tabular text-xs text-[#475569]">
                    {selectedCredit.reviewedAt}
                  </dd>
                </div>
              )}
            </dl>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Reason for credit
              </h3>
              <p className="mt-1.5 leading-relaxed text-[#0F172A]">{selectedCredit.reason}</p>
            </div>

            {selectedCredit.reviewNote && (
              <div className="rounded-xl border border-slate-200 p-4">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                  Supervisor review note (sample)
                </h3>
                <p className="mt-1.5 text-[#475569]">{selectedCredit.reviewNote}</p>
              </div>
            )}

            <div className="flex items-start gap-2.5 rounded-xl border border-dashed border-indigo-200 bg-[#EEF2FF]/60 p-4 text-xs text-[#475569]">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-[#4338CA]" aria-hidden />
              <p>
                Only <strong className="text-[#0F172A]">SUPERVISOR</strong> accounts will be able to
                approve or reject requests once the backend workflow is connected. Account balance
                adjustments remain intentionally disabled.
              </p>
            </div>
          </div>
        )}
      </CareDetailDrawer>
    </CareShell>
  );
}
