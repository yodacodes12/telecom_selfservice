import { Search } from 'lucide-react';
import {
  Button,
  Card,
  EmptyState,
  PageHeader,
  PhaseNotice,
  SelectField,
  TextField,
} from '../../components/ui';

export function CustomerSearchPage() {
  return (
    <>
      <PageHeader
        title="Customer Search"
        description="Find a customer by mobile number, customer number, name or email."
      />
      <PhaseNotice phase={4}>
        Search across customers and connections with masked PII will be enabled.
      </PhaseNotice>
      <Card>
        <form
          className="grid gap-4 sm:grid-cols-[180px_1fr_auto] sm:items-end"
          onSubmit={(e) => e.preventDefault()}
        >
          <SelectField label="Search by" defaultValue="msisdn" disabled>
            <option value="msisdn">Mobile number</option>
            <option value="customer">Customer number</option>
            <option value="name">Name</option>
          </SelectField>
          <TextField label="Search term" placeholder="+91 90000 00001" disabled />
          <Button type="submit" icon={<Search className="h-4 w-4" />} disabled>
            Search
          </Button>
        </form>
      </Card>
      <Card className="mt-6" title="Results">
        <EmptyState
          title="Search results will appear here"
          description="Results show customer, connections, current plan and open tickets."
        />
      </Card>
    </>
  );
}
