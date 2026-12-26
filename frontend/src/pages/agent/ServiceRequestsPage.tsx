import { Eye } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CareDetailDrawer,
  CarePreviewBanner,
  CareShell,
  CareStatusBadge,
} from '../../components/care/CareUI';
import { SERVICE_REQUEST_TYPE_LABELS } from '../../components/care/sampleData';
import { useCareData } from '../../components/care/useCareData';
import { Button, Card, DataTable, PageHeader } from '../../components/ui';
import type { SampleServiceRequest } from '../../types/support';

export function ServiceRequestsPage() {
  const { serviceRequests } = useCareData();
  const [selectedRequest, setSelectedRequest] = useState<SampleServiceRequest | null>(null);

  return (
    <CareShell>
      <PageHeader
        title="Service Requests"
        description="Track SIM replacements, number portability queries, address changes, and roaming requests."
      />

      <CarePreviewBanner>
        Showing sample service requests for layout review. Request creation, assignment workflows,
        and provisioning hand-offs are planned for later reviews.
      </CarePreviewBanner>

      <Card
        title="Sample service requests"
        description="Click Details on any row to inspect the request preview."
      >
        <DataTable
          rows={serviceRequests}
          rowKey={(r) => r.id}
          caption="Sample service requests"
          columns={[
            {
              key: 'request',
              header: 'Request ID',
              render: (r) => (
                <span className="care-tabular font-semibold text-[#0F172A]">{r.requestNumber}</span>
              ),
            },
            {
              key: 'type',
              header: 'Request Type',
              render: (r) => (
                <span className="inline-flex items-center rounded-md bg-[#F8FAFC] px-2 py-0.5 text-xs font-medium text-[#475569] ring-1 ring-inset ring-slate-200">
                  {SERVICE_REQUEST_TYPE_LABELS[r.type]}
                </span>
              ),
            },
            {
              key: 'customer',
              header: 'Customer',
              render: (r) => (
                <div>
                  <p className="font-medium text-[#0F172A]">{r.customerName}</p>
                  <p className="care-tabular text-xs text-[#475569]">{r.msisdn}</p>
                </div>
              ),
            },
            {
              key: 'assignee',
              header: 'Assignee',
              render: (r) => <span className="text-[#475569]">{r.assignee}</span>,
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <CareStatusBadge status={r.status} />,
            },
            {
              key: 'updated',
              header: 'Updated',
              render: (r) => (
                <span className="care-tabular text-xs text-[#475569]">{r.updatedAt}</span>
              ),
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
                  onClick={() => setSelectedRequest(r)}
                >
                  Details
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <CareDetailDrawer
        open={Boolean(selectedRequest)}
        title={selectedRequest?.requestNumber ?? ''}
        subtitle={
          selectedRequest ? SERVICE_REQUEST_TYPE_LABELS[selectedRequest.type] : undefined
        }
        onClose={() => setSelectedRequest(null)}
        footer={
          selectedRequest && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to={`/agent/customers/details?id=${selectedRequest.customerId}`}
                className="text-sm font-medium text-[#4338CA] hover:text-[#3730A3]"
              >
                Open Customer 360° →
              </Link>
              <Button type="button" variant="secondary" onClick={() => setSelectedRequest(null)}>
                Close Preview
              </Button>
            </div>
          )
        }
      >
        {selectedRequest && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <CareStatusBadge status={selectedRequest.status} />
              <span className="inline-flex items-center rounded-md bg-[#F8FAFC] px-2.5 py-0.5 text-xs font-medium text-[#475569] ring-1 ring-inset ring-slate-200">
                {SERVICE_REQUEST_TYPE_LABELS[selectedRequest.type]}
              </span>
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div>
                <dt className="text-xs font-medium text-[#475569]">Customer</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedRequest.customerName}
                </dd>
                <dd className="care-tabular text-xs text-[#475569]">
                  {selectedRequest.customerNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Mobile line</dt>
                <dd className="care-tabular mt-0.5 font-medium text-[#0F172A]">
                  {selectedRequest.msisdn}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Assigned agent</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">{selectedRequest.assignee}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Created</dt>
                <dd className="care-tabular mt-0.5 font-medium text-[#0F172A]">
                  {selectedRequest.createdAt}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Request details
              </h3>
              <p className="mt-1.5 leading-relaxed text-[#0F172A]">{selectedRequest.description}</p>
            </div>

            <div className="rounded-xl border border-dashed border-indigo-200 bg-[#EEF2FF]/60 p-4 text-xs text-[#475569]">
              Assignment controls, status transitions, and provisioning hand-offs are intentionally
              deferred until backend implementation reviews.
            </div>
          </div>
        )}
      </CareDetailDrawer>
    </CareShell>
  );
}
