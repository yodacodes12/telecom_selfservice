import { Card, PageHeader, PhaseNotice } from '../../components/ui';

const RULES = [
  { attr: 'Customer age', op: 'between', value: '18 – 25' },
  { attr: 'KYC verified', op: 'equals', value: 'true' },
  { attr: 'Connection type', op: 'in', value: 'PREPAID' },
];

export function EligibilityRulesPage() {
  return (
    <>
      <PageHeader
        title="Eligibility Rules"
        description="Define who can see and purchase each plan or add-on."
      />
      <PhaseNotice phase={5}>
        A rule builder with validation and a “test against customer” preview will be enabled.
      </PhaseNotice>
      <Card title="Student Lite (PRE-99-DRAFT)" description="Rules are combined with AND">
        <ul className="space-y-2">
          {RULES.map((r) => (
            <li
              key={r.attr}
              className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm"
            >
              <span className="font-medium text-slate-800">{r.attr}</span>
              <span className="rounded bg-white px-2 py-0.5 font-mono text-xs text-brand-700 ring-1 ring-slate-200">
                {r.op}
              </span>
              <span className="text-slate-700">{r.value}</span>
            </li>
          ))}
        </ul>
      </Card>
    </>
  );
}
