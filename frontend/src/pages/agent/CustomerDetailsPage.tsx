import { ArrowLeft, Layers, Phone, UserRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CareCategoryTag,
  CarePreviewBanner,
  CareShell,
  CareStatusBadge,
} from '../../components/care/CareUI';
import { SERVICE_REQUEST_TYPE_LABELS } from '../../components/care/sampleData';
import { useCareData } from '../../components/care/useCareData';
import { Card, DataTable, EmptyState, PageHeader } from '../../components/ui';

export function CustomerDetailsPage() {
  const { customers, serviceRequests, tickets } = useCareData();
  const [searchParams] = useSearchParams();
  const requestedId = searchParams.get('id');
  const customer = customers.find((c) => c.id === requestedId) ?? customers.at(0);

  if (!customer) {
    return (
      <CareShell>
        <PageHeader title="Customer 360°" description="Profile, connections, plan and care history." />
        <Card>
          <EmptyState
            title="No customer data yet"
            description="Customer records will appear here once the Customer module is connected. Press Sample to see a preview."
            action={
              <Link to="/agent/customers" className="text-sm font-medium text-[#4338CA] hover:underline">
                Back to Search
              </Link>
            }
          />
        </Card>
      </CareShell>
    );
  }

  const customerTickets = tickets.filter((t) => t.customerId === customer.id);
  const customerRequests = serviceRequests.filter((r) => r.customerId === customer.id);

  return (
    <CareShell>
      <PageHeader
        title={`Customer 360° · ${customer.name}`}
        description={`${customer.customerNumber} · Consolidated preview of profile, connections, plan, and care history.`}
        actions={
          <Link
            to="/agent/customers"
            className="inline-flex h-10 items-center gap-2 rounded-lg bg-white px-4 text-sm font-medium text-[#0F172A] ring-1 ring-inset ring-slate-300 transition-colors hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden />
            Back to Search
          </Link>
        }
      />

      <CarePreviewBanner>
        Displaying sample Customer 360° preview data. Live profile, usage, and interaction timeline
        data will integrate with the shared Customer module APIs in a future review.
      </CarePreviewBanner>

      <div className="grid gap-6 md:grid-cols-3">
        <Card title="Profile summary">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#EEF2FF] text-[#4338CA]">
              <UserRound className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-[#0F172A]">{customer.name}</p>
              <p className="care-tabular text-xs text-[#475569]">{customer.customerNumber}</p>
            </div>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Email</dt>
              <dd className="truncate font-medium text-[#0F172A]">{customer.email}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Phone</dt>
              <dd className="care-tabular font-medium text-[#0F172A]">{customer.phone}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Location</dt>
              <dd className="font-medium text-[#0F172A]">
                {customer.city}, {customer.state}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">KYC Status</dt>
              <dd>
                <span
                  className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${
                    customer.kycVerified
                      ? 'bg-emerald-50 text-emerald-800 ring-emerald-200'
                      : 'bg-amber-50 text-amber-800 ring-amber-200'
                  }`}
                >
                  {customer.kycVerified ? 'Verified' : 'Pending'}
                </span>
              </dd>
            </div>
          </dl>
        </Card>

        <Card title="Mobile connections">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-sky-50 text-[#0284C7]">
              <Phone className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="care-tabular font-semibold text-[#0F172A]">
                {customer.connections.length} line{customer.connections.length === 1 ? '' : 's'}
              </p>
              <p className="care-tabular text-xs text-[#475569]">
                Account {customer.accountNumber}
              </p>
            </div>
          </div>
          <ul className="space-y-3 text-sm">
            {customer.connections.map((conn) => (
              <li
                key={conn.msisdn}
                className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-[#F8FAFC] px-3 py-2"
              >
                <div>
                  <p className="care-tabular font-medium text-[#0F172A]">{conn.msisdn}</p>
                  <p className="text-xs text-[#475569]">
                    {conn.nickname} · {conn.type.toLowerCase()}
                  </p>
                </div>
                <CareStatusBadge status={conn.status} />
              </li>
            ))}
          </ul>
        </Card>

        <Card title="Current plan preview">
          <div className="mb-4 flex items-center gap-3">
            <span className="grid h-10 w-10 place-items-center rounded-lg bg-[#EEF2FF] text-[#4338CA]">
              <Layers className="h-5 w-5" aria-hidden />
            </span>
            <div>
              <p className="font-semibold text-[#0F172A]">{customer.currentPlan}</p>
              <p className="care-tabular text-xs text-[#475569]">{customer.planPrice}</p>
            </div>
          </div>
          <dl className="space-y-2.5 text-sm">
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Account type</dt>
              <dd className="font-medium text-[#0F172A]">{customer.accountType}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Usage snapshot</dt>
              <dd className="care-tabular font-medium text-[#0284C7]">
                {customer.dataUsagePreview}
              </dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-[#475569]">Account status</dt>
              <dd>
                <CareStatusBadge status={customer.status} />
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card
          title="Complaint history"
          description="Sample complaints linked to this customer."
        >
          <DataTable
            rows={customerTickets}
            rowKey={(r) => r.id}
            emptyMessage="No sample complaints for this customer"
            columns={[
              {
                key: 'ticket',
                header: 'Ticket ID',
                render: (r) => (
                  <span className="care-tabular font-semibold text-[#0F172A]">
                    {r.ticketNumber}
                  </span>
                ),
              },
              {
                key: 'category',
                header: 'Category',
                render: (r) => <CareCategoryTag category={r.category} />,
              },
              {
                key: 'subject',
                header: 'Subject',
                className: 'min-w-[160px] px-5 py-3 text-[#475569]',
                render: (r) => r.subject,
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <CareStatusBadge status={r.status} />,
              },
            ]}
          />
        </Card>

        <Card
          title="Service request history"
          description="Sample service requests linked to this customer."
        >
          <DataTable
            rows={customerRequests}
            rowKey={(r) => r.id}
            emptyMessage="No sample service requests for this customer"
            columns={[
              {
                key: 'request',
                header: 'Request ID',
                render: (r) => (
                  <span className="care-tabular font-semibold text-[#0F172A]">
                    {r.requestNumber}
                  </span>
                ),
              },
              {
                key: 'type',
                header: 'Type',
                render: (r) => (
                  <span className="text-[#475569]">{SERVICE_REQUEST_TYPE_LABELS[r.type]}</span>
                ),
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
            ]}
          />
        </Card>
      </div>
    </CareShell>
  );
}
