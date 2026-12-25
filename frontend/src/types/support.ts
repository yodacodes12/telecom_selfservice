export type ComplaintCategory =
  | 'NETWORK'
  | 'BILLING'
  | 'RECHARGE'
  | 'DATA_USAGE'
  | 'SIM'
  | 'OTHER';

export type TicketPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type CareStatus =
  | 'OPEN'
  | 'IN_PROGRESS'
  | 'ON_HOLD'
  | 'RESOLVED'
  | 'CLOSED'
  | 'CANCELLED';

export type ServiceRequestKind =
  | 'SIM_REPLACEMENT'
  | 'NUMBER_PORT'
  | 'ADDRESS_CHANGE'
  | 'INTERNATIONAL_ROAMING'
  | 'OTHER';

export type CreditApprovalStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';

export interface SampleTicket {
  id: string;
  ticketNumber: string;
  customerId: string;
  customerNumber: string;
  customerName: string;
  msisdn: string;
  category: ComplaintCategory;
  subject: string;
  description: string;
  priority: TicketPriority;
  status: CareStatus;
  assignee: string;
  createdAt: string;
  updatedAt: string;
  resolutionSummary?: string;
}

export interface SampleServiceRequest {
  id: string;
  requestNumber: string;
  customerId: string;
  customerNumber: string;
  customerName: string;
  msisdn: string;
  type: ServiceRequestKind;
  description: string;
  status: CareStatus;
  assignee: string;
  createdAt: string;
  updatedAt: string;
}

export interface SampleCustomerSummary {
  id: string;
  customerNumber: string;
  name: string;
  email: string;
  phone: string;
  city: string;
  state: string;
  kycVerified: boolean;
  status: 'ACTIVE' | 'SUSPENDED';
  accountNumber: string;
  accountType: 'PREPAID' | 'POSTPAID';
  currentPlan: string;
  planPrice: string;
  dataUsagePreview: string;
  connections: {
    msisdn: string;
    nickname: string;
    type: 'PREPAID' | 'POSTPAID';
    status: 'ACTIVE' | 'SUSPENDED';
  }[];
}

export interface SampleGoodwillCredit {
  id: string;
  creditNumber: string;
  customerNumber: string;
  customerName: string;
  ticketNumber: string;
  amount: number;
  reason: string;
  status: CreditApprovalStatus;
  requestedBy: string;
  requestedAt: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewNote?: string;
}
