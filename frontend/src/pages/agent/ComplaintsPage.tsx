import { Eye, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CareCategoryTag,
  CareDetailDrawer,
  CarePreviewBanner,
  CarePriorityBadge,
  CareShell,
  CareStatusBadge,
} from '../../components/care/CareUI';
import { COMPLAINT_CATEGORY_LABELS } from '../../components/care/sampleData';
import { useCareData } from '../../components/care/useCareData';
import { Button, Card, DataTable, PageHeader, SelectField, TextField } from '../../components/ui';
import type { CareStatus, ComplaintCategory, SampleTicket } from '../../types/support';

export function ComplaintsPage() {
  const { tickets } = useCareData();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | CareStatus>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ComplaintCategory>('ALL');
  const [selectedTicket, setSelectedTicket] = useState<SampleTicket | null>(null);

  const filteredTickets = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((ticket) => {
      if (statusFilter !== 'ALL' && ticket.status !== statusFilter) return false;
      if (categoryFilter !== 'ALL' && ticket.category !== categoryFilter) return false;
      if (!q) return true;
      return (
        ticket.ticketNumber.toLowerCase().includes(q) ||
        ticket.subject.toLowerCase().includes(q) ||
        ticket.customerName.toLowerCase().includes(q) ||
        ticket.msisdn.toLowerCase().includes(q)
      );
    });
  }, [tickets, search, statusFilter, categoryFilter]);

  const clearFilters = () => {
    setSearch('');
    setStatusFilter('ALL');
    setCategoryFilter('ALL');
  };

  return (
    <CareShell>
      <PageHeader
        title="Complaints Management"
        description="Browse customer complaints, filter by status or category, and inspect ticket details."
      />

      <CarePreviewBanner>
        Search and filters operate on local sample data only. Live queue queries, ticket assignment,
        SLA escalation, and status persistence will be connected in later reviews.
      </CarePreviewBanner>

      <Card className="mb-6">
        <div className="grid gap-4 md:grid-cols-[1fr_190px_210px_auto] md:items-end">
          <TextField
            label="Search tickets"
            placeholder="Ticket ID, subject, customer or mobile number"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="[&_input]:care-input [&_label]:text-[#0F172A]"
          />
          <SelectField
            label="Status"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'ALL' | CareStatus)}
            className="[&_select]:care-input [&_label]:text-[#0F172A]"
          >
            <option value="ALL">All statuses</option>
            <option value="OPEN">Open</option>
            <option value="IN_PROGRESS">In Progress</option>
            <option value="ON_HOLD">On Hold</option>
            <option value="RESOLVED">Resolved</option>
          </SelectField>
          <SelectField
            label="Category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as 'ALL' | ComplaintCategory)}
            className="[&_select]:care-input [&_label]:text-[#0F172A]"
          >
            <option value="ALL">All categories</option>
            {Object.entries(COMPLAINT_CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </SelectField>
          <Button
            type="button"
            variant="secondary"
            icon={<RotateCcw className="h-4 w-4" aria-hidden />}
            onClick={clearFilters}
          >
            Reset
          </Button>
        </div>
      </Card>

      <Card
        title="Complaint queue"
        description={
          <span className="care-tabular inline-flex items-center gap-1.5">
            <Search className="h-3.5 w-3.5" aria-hidden />
            Showing {filteredTickets.length} of {tickets.length} tickets
          </span>
        }
      >
        <DataTable
          rows={filteredTickets}
          rowKey={(r) => r.id}
          caption="Sample complaints queue"
          emptyMessage="No tickets match your filters"
          columns={[
            {
              key: 'ticket',
              header: 'Ticket ID',
              render: (r) => (
                <span className="care-tabular font-semibold text-[#0F172A]">{r.ticketNumber}</span>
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
              className: 'min-w-[200px] px-5 py-3 text-[#475569]',
              render: (r) => r.subject,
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
              key: 'priority',
              header: 'Priority',
              render: (r) => <CarePriorityBadge priority={r.priority} />,
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <CareStatusBadge status={r.status} />,
            },
            {
              key: 'assignee',
              header: 'Assignee',
              render: (r) => <span className="text-[#475569]">{r.assignee}</span>,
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
                  onClick={() => setSelectedTicket(r)}
                >
                  Details
                </Button>
              ),
            },
          ]}
        />
      </Card>

      <CareDetailDrawer
        open={Boolean(selectedTicket)}
        title={selectedTicket?.ticketNumber ?? ''}
        subtitle={selectedTicket?.subject}
        onClose={() => setSelectedTicket(null)}
        footer={
          selectedTicket && (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                to={`/agent/customers/details?id=${selectedTicket.customerId}`}
                className="text-sm font-medium text-[#4338CA] hover:text-[#3730A3]"
              >
                Open Customer 360° →
              </Link>
              <Button type="button" variant="secondary" onClick={() => setSelectedTicket(null)}>
                Close Preview
              </Button>
            </div>
          )
        }
      >
        {selectedTicket && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <CareStatusBadge status={selectedTicket.status} />
              <CarePriorityBadge priority={selectedTicket.priority} />
              <CareCategoryTag category={selectedTicket.category} />
            </div>

            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div>
                <dt className="text-xs font-medium text-[#475569]">Customer</dt>
                <dd className="mt-0.5 font-semibold text-[#0F172A]">
                  {selectedTicket.customerName}
                </dd>
                <dd className="care-tabular text-xs text-[#475569]">
                  {selectedTicket.customerNumber}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Mobile line</dt>
                <dd className="care-tabular mt-0.5 font-medium text-[#0F172A]">
                  {selectedTicket.msisdn}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Assigned agent</dt>
                <dd className="mt-0.5 font-medium text-[#0F172A]">{selectedTicket.assignee}</dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Created / Updated</dt>
                <dd className="care-tabular mt-0.5 text-xs font-medium text-[#0F172A]">
                  {selectedTicket.createdAt} · {selectedTicket.updatedAt}
                </dd>
              </div>
            </dl>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Issue description
              </h3>
              <p className="mt-1.5 leading-relaxed text-[#0F172A]">{selectedTicket.description}</p>
            </div>

            <div className="rounded-xl border border-dashed border-indigo-200 bg-[#EEF2FF]/60 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#3730A3]">
                Resolution / planned agent actions
              </h3>
              <p className="mt-1.5 text-[#475569]">
                {selectedTicket.resolutionSummary ??
                  'Status updates, agent assignment, internal remarks, and SLA tracking controls will be connected in future reviews.'}
              </p>
            </div>
          </div>
        )}
      </CareDetailDrawer>
    </CareShell>
  );
}
