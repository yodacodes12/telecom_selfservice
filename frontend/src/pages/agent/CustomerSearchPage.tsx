import { ArrowRight, RotateCcw, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CarePreviewBanner, CareShell, CareStatusBadge } from '../../components/care/CareUI';
import { SAMPLE_CUSTOMERS, SAMPLE_TICKETS } from '../../components/care/sampleData';
import { Button, Card, DataTable, PageHeader, TextField } from '../../components/ui';

export function CustomerSearchPage() {
  const [query, setQuery] = useState('');

  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SAMPLE_CUSTOMERS;
    return SAMPLE_CUSTOMERS.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.customerNumber.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        c.connections.some((conn) => conn.msisdn.toLowerCase().includes(q)),
    );
  }, [query]);

  return (
    <CareShell>
      <PageHeader
        title="Customer Search"
        description="Locate a customer profile to open their consolidated 360° care view."
      />

      <CarePreviewBanner>
        Searching local sample customer records only. Real search will consume the shared Customer
        module APIs in a later review without duplicating customer data models.
      </CarePreviewBanner>

      <Card className="mb-6">
        <form
          className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end"
          onSubmit={(e) => e.preventDefault()}
        >
          <TextField
            label="Search by name, customer number, email or mobile number"
            placeholder="e.g., Aarav, CUST-100001, or +91 90000 00001"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="[&_input]:care-input [&_label]:text-[#0F172A]"
          />
          <Button
            type="submit"
            icon={<Search className="h-4 w-4" aria-hidden />}
            className="care-btn-primary"
          >
            Filter
          </Button>
          <Button
            type="button"
            variant="secondary"
            icon={<RotateCcw className="h-4 w-4" aria-hidden />}
            onClick={() => setQuery('')}
          >
            Reset
          </Button>
        </form>
      </Card>

      <Card
        title="Customer results"
        description={
          <span className="care-tabular">
            Showing {filteredCustomers.length} of {SAMPLE_CUSTOMERS.length} sample customers
          </span>
        }
      >
        <DataTable
          rows={filteredCustomers}
          rowKey={(r) => r.id}
          caption="Sample customer search results"
          emptyMessage="No sample customers matched your search"
          columns={[
            {
              key: 'number',
              header: 'Customer No.',
              render: (r) => (
                <span className="care-tabular font-semibold text-[#0F172A]">
                  {r.customerNumber}
                </span>
              ),
            },
            {
              key: 'name',
              header: 'Customer',
              render: (r) => (
                <div>
                  <p className="font-medium text-[#0F172A]">{r.name}</p>
                  <p className="text-xs text-[#475569]">{r.email}</p>
                </div>
              ),
            },
            {
              key: 'phone',
              header: 'Primary Line',
              render: (r) => <span className="care-tabular text-[#475569]">{r.phone}</span>,
            },
            {
              key: 'plan',
              header: 'Current Plan',
              render: (r) => (
                <div>
                  <p className="text-[#0F172A]">{r.currentPlan}</p>
                  <p className="text-xs text-[#475569]">{r.accountType}</p>
                </div>
              ),
            },
            {
              key: 'tickets',
              header: 'Open Tickets',
              render: (r) => {
                const count = SAMPLE_TICKETS.filter(
                  (t) =>
                    t.customerId === r.id &&
                    (t.status === 'OPEN' || t.status === 'IN_PROGRESS'),
                ).length;
                return (
                  <span className="care-tabular font-semibold text-[#0F172A]">{count}</span>
                );
              },
            },
            {
              key: 'status',
              header: 'Status',
              render: (r) => <CareStatusBadge status={r.status} />,
            },
            {
              key: 'action',
              header: '360° View',
              render: (r) => (
                <Link
                  to={`/agent/customers/details?id=${r.id}`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-[#4338CA] hover:text-[#3730A3]"
                >
                  Open
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden />
                </Link>
              ),
            },
          ]}
        />
      </Card>
    </CareShell>
  );
}
