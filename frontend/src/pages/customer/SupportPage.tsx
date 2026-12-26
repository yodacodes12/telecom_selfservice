import { CheckCircle2, Eye, Send } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import {
  CareCategoryTag,
  CareDetailDrawer,
  CarePreviewBanner,
  CareShell,
  CareStatusBadge,
  CareTextArea,
} from '../../components/care/CareUI';
import { COMPLAINT_CATEGORY_LABELS } from '../../components/care/sampleData';
import { useCareData } from '../../components/care/useCareData';
import { Button, Card, DataTable, PageHeader, SelectField, TextField } from '../../components/ui';
import { useNotify } from '../../hooks/useNotify';
import { useSampleMode } from '../../hooks/useSampleMode';
import type { ComplaintCategory, SampleTicket } from '../../types/support';

interface FormErrors {
  subject?: string;
  description?: string;
}

export function SupportPage() {
  const { tickets } = useCareData();
  // Until tickets come from the API, the sample set stands in for this customer's tickets.
  const myTickets = tickets.filter((t) => t.customerNumber === 'CUST-100001');
  const notify = useNotify();
  const [category, setCategory] = useState<ComplaintCategory>('NETWORK');
  const sampleOn = useSampleMode();
  const [connection, setConnection] = useState(sampleOn ? '+91 90000 00001' : 'none');
  const [subject, setSubject] = useState('');
  const [description, setDescription] = useState('');
  const [errors, setErrors] = useState<FormErrors>({});
  const [submittedNotice, setSubmittedNotice] = useState<string | null>(null);
  const [selectedTicket, setSelectedTicket] = useState<SampleTicket | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const nextErrors: FormErrors = {};
    const trimmedSubject = subject.trim();
    const trimmedDescription = description.trim();

    if (trimmedSubject.length < 5) {
      nextErrors.subject = 'Please enter a brief subject (at least 5 characters).';
    }
    if (trimmedDescription.length < 15) {
      nextErrors.description = 'Please describe the issue in at least 15 characters.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    setSubmittedNotice(
      `Form validated for "${trimmedSubject}" (${COMPLAINT_CATEGORY_LABELS[category]}). Backend ticket creation will be connected in a later review.`,
    );
    notify('info', 'Complaint form validated (preview only)', 'No ticket was saved to the server.');
    setSubject('');
    setDescription('');
  };

  return (
    <CareShell>
      <PageHeader
        title="Support & Complaints"
        description="Submit a new complaint, choose the affected category, and track updates on your previous tickets."
      />

      <CarePreviewBanner>
        This is the basic customer support interface for the Zeroth Review. Form submission validates
        inputs on the client side only and does not create or persist real tickets yet.
      </CarePreviewBanner>

      <div className="grid gap-6 lg:grid-cols-5">
        <Card
          className="lg:col-span-2"
          title="Raise a complaint"
          description="Tell us what went wrong so our care team can help."
        >
          <form className="space-y-4" onSubmit={handleSubmit} noValidate>
            <SelectField
              label="Complaint category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ComplaintCategory)}
              className="[&_select]:care-input [&_label]:text-[#0F172A]"
            >
              {Object.entries(COMPLAINT_CATEGORY_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </SelectField>

            <SelectField
              label="Mobile connection"
              value={connection}
              onChange={(e) => setConnection(e.target.value)}
              className="[&_select]:care-input [&_label]:text-[#0F172A]"
            >
              {sampleOn && (
                <option value="+91 90000 00001">+91 90000 00001 · Personal (Prepaid)</option>
              )}
              <option value="none">General / Account-level issue</option>
            </SelectField>

            <TextField
              label="Subject"
              placeholder="e.g., Slow mobile data in the evening"
              value={subject}
              onChange={(e) => {
                setSubject(e.target.value);
                if (errors.subject) setErrors((prev) => ({ ...prev, subject: undefined }));
              }}
              error={errors.subject}
              className="[&_input]:care-input [&_label]:text-[#0F172A]"
            />

            <CareTextArea
              label="Description"
              placeholder="Include when the issue started and any relevant details."
              value={description}
              onChange={(e) => {
                setDescription(e.target.value);
                if (errors.description) setErrors((prev) => ({ ...prev, description: undefined }));
              }}
              error={errors.description}
              hint="Minimum 15 characters. Attachment uploads will be added in a later review."
              rows={4}
            />

            {submittedNotice && (
              <div
                role="status"
                className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-xs text-emerald-800"
              >
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" aria-hidden />
                <p>{submittedNotice}</p>
              </div>
            )}

            <Button
              type="submit"
              icon={<Send className="h-4 w-4" aria-hidden />}
              className="care-btn-primary w-full"
            >
              Submit Complaint (Preview)
            </Button>
          </form>
        </Card>

        <Card
          className="lg:col-span-3"
          title="My complaint history"
          description="Sample tickets showing status tracking and resolution details."
        >
          <DataTable
            rows={myTickets}
            rowKey={(r) => r.id}
            caption="Sample customer complaint history"
            emptyMessage="No sample complaints available"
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
                className: 'min-w-[180px] px-5 py-3 text-[#475569]',
                render: (r) => r.subject,
              },
              {
                key: 'status',
                header: 'Status',
                render: (r) => <CareStatusBadge status={r.status} />,
              },
              {
                key: 'updated',
                header: 'Updated',
                render: (r) => <span className="care-tabular text-xs text-[#475569]">{r.updatedAt}</span>,
              },
              {
                key: 'action',
                header: 'Details',
                render: (r) => (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    icon={<Eye className="h-3.5 w-3.5" aria-hidden />}
                    className="care-btn-ghost"
                    onClick={() => setSelectedTicket(r)}
                  >
                    View
                  </Button>
                ),
              },
            ]}
          />
        </Card>
      </div>

      <CareDetailDrawer
        open={Boolean(selectedTicket)}
        title={selectedTicket?.ticketNumber ?? ''}
        subtitle={selectedTicket?.subject}
        onClose={() => setSelectedTicket(null)}
        footer={
          <div className="flex justify-end">
            <Button type="button" variant="secondary" onClick={() => setSelectedTicket(null)}>
              Close
            </Button>
          </div>
        }
      >
        {selectedTicket && (
          <div className="space-y-5 text-sm">
            <div className="flex flex-wrap items-center gap-2">
              <CareStatusBadge status={selectedTicket.status} />
              <CareCategoryTag category={selectedTicket.category} />
            </div>
            <dl className="grid grid-cols-2 gap-4 rounded-xl border border-slate-200 bg-[#F8FAFC] p-4">
              <div>
                <dt className="text-xs font-medium text-[#475569]">Mobile line</dt>
                <dd className="care-tabular mt-0.5 font-medium text-[#0F172A]">
                  {selectedTicket.msisdn}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-[#475569]">Last updated</dt>
                <dd className="care-tabular mt-0.5 font-medium text-[#0F172A]">
                  {selectedTicket.updatedAt}
                </dd>
              </div>
            </dl>
            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Submitted description
              </h3>
              <p className="mt-1.5 leading-relaxed text-[#0F172A]">{selectedTicket.description}</p>
            </div>
            <div className="rounded-xl border border-slate-200 p-4">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-[#475569]">
                Resolution update
              </h3>
              <p className="mt-1.5 text-[#475569]">
                {selectedTicket.resolutionSummary ??
                  'Our customer care team is reviewing this complaint (sample status preview).'}
              </p>
            </div>
          </div>
        )}
      </CareDetailDrawer>
    </CareShell>
  );
}
