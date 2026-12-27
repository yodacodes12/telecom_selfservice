import { useSampleMode } from '../../hooks/useSampleMode';
import type {
  SampleCustomerSummary,
  SampleGoodwillCredit,
  SampleServiceRequest,
  SampleTicket,
} from '../../types/support';
import {
  SAMPLE_CUSTOMERS,
  SAMPLE_GOODWILL_CREDITS,
  SAMPLE_SERVICE_REQUESTS,
  SAMPLE_TICKETS,
} from './sampleData';

export interface CareData {
  customers: SampleCustomerSummary[];
  tickets: SampleTicket[];
  serviceRequests: SampleServiceRequest[];
  goodwillCredits: SampleGoodwillCredit[];
}

const EMPTY: CareData = { customers: [], tickets: [], serviceRequests: [], goodwillCredits: [] };
const SAMPLE: CareData = {
  customers: SAMPLE_CUSTOMERS,
  tickets: SAMPLE_TICKETS,
  serviceRequests: SAMPLE_SERVICE_REQUESTS,
  goodwillCredits: SAMPLE_GOODWILL_CREDITS,
};

/**
 * Module 5 data for the care pages. There is no backend for it yet, so it is
 * empty unless the "Sample" button is on, in which case it is the sample set.
 */
export function useCareData(): CareData {
  return useSampleMode() ? SAMPLE : EMPTY;
}
