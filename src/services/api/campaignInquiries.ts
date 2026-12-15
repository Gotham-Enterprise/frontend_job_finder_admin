import { apiGet, apiPatch, apiPost } from "./apiUtils";

export const INQUIRY_STATUSES = ["NEW", "IN_REVIEW", "CONTACTED", "CONVERTED", "CLOSED"] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number];
export type InquiryCampaignType = "text" | "email" | "email-text";

// One inquiry from the public "Start hiring with Gotham" form.
/** The call the person booked after sending the inquiry (null when nobody has booked one). */
export interface InquiryCall {
  startAt: string;
  endAt: string;
  timezone: string;
  status: "SCHEDULED" | "RESCHEDULED" | "CANCELLED_BY_USER" | "CANCELLED_BY_ADMIN" | "COMPLETED" | "NO_SHOW";
  zoomLink: string | null;
  referenceNumber: string;
  host: { name: string; title: string } | null;
}

export interface CampaignInquiry {
  id: string;
  referenceCode: string;
  campaignType: InquiryCampaignType | null;
  organizationType: string;
  firstName: string;
  lastName: string;
  companyName: string;
  email: string;
  phoneNumber: string;
  companySize: string | null;
  // Older inquiries (before the form was simplified) may still carry these.
  website: string | null;
  howDidYouHear: string | null;
  primaryGoal: string | null;
  estimatedAudienceSize: string | null;
  /** What the lead expects to spend each month (a range, saved as shown). */
  estimatedMonthlyBudget?: string | null;
  /** MONTHLY | QUARTERLY | SEMI_ANNUAL | ANNUAL */
  packageDuration?: string | null;
  notes: string | null;
  status: InquiryStatus;
  assignedTo: string | null;
  internalNotes: string | null;
  reviewedAt: string | null;
  teamNotifiedAt: string | null;
  acknowledgedAt: string | null;
  notifyError: string | null;
  /** WEBSITE: the quote form. IN_APP: an existing customer asking from inside their account. */
  source?: "WEBSITE" | "IN_APP";
  /** The customer's company, for IN_APP requests. */
  companyId?: string | null;
  /** The booked call, with when and with whom. */
  call?: InquiryCall | null;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignInquiryList {
  inquiries: CampaignInquiry[];
  total: number;
  page: number;
  pages: number;
}

export interface CampaignInquiryStats {
  total: number;
  byStatus: Record<InquiryStatus, number>;
  lastSevenDays: number;
  lastThirtyDays: number;
  /** When the newest inquiry arrived. */
  latestInquiryAt: string | null;
  /** Custom Packages from an inquiry that have been paid. */
  purchased: number;
  /** Self-serve plans that have been paid. */
  purchasedSelfServe: number;
  /** Purchased Custom Packages as a percentage of all inquiries. */
  conversionRate: number;
}

export interface CampaignInquiryFilters {
  page?: number;
  limit?: number;
  search?: string;
  status?: InquiryStatus;
  campaignType?: InquiryCampaignType;
}

const BASE = "/api/campaign-inquiries";

export const getCampaignInquiries = async (filters: CampaignInquiryFilters = {}): Promise<CampaignInquiryList> => {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value !== undefined && value !== "") query.set(key, String(value));
  });
  const res = await apiGet<{ data: CampaignInquiryList }>(`${BASE}${query.size ? `?${query}` : ""}`);
  return res.data;
};

export const getCampaignInquiryStats = async (): Promise<CampaignInquiryStats> => {
  const res = await apiGet<{ data: CampaignInquiryStats }>(`${BASE}/stats`);
  return res.data;
};

export const updateCampaignInquiry = async (
  id: string,
  changes: { status?: InquiryStatus; assignedTo?: string | null; internalNotes?: string | null },
): Promise<CampaignInquiry> => {
  const res = await apiPatch<{ data: { inquiry: CampaignInquiry } }>(`${BASE}/${id}`, changes);
  return res.data.inquiry;
};

/** Add one-off credits to the customer's account from their request (once per request; closes it and emails them). */
export const grantInquiryCredits = async (
  id: string,
  input: { emailCredits: number; smsCredits: number; note?: string },
): Promise<CampaignInquiry> => {
  const res = await apiPost<{ data: { inquiry: CampaignInquiry } }>(`${BASE}/${id}/grant-credits`, input);
  return res.data.inquiry;
};

/** A one-off credit top-up sold with a one-time Stripe payment link. */
export interface CreditTopup {
  id: string;
  status: "PENDING" | "PAID" | "CANCELLED";
  emailCredits: number;
  smsCredits: number;
  priceInCents: number;
  note: string | null;
  paymentUrl: string | null;
  sentAt: string | null;
  paidAt: string | null;
  /** True only outside production against Stripe test mode. */
  canSimulate: boolean;
}

export const getCreditTopup = async (id: string): Promise<CreditTopup | null> =>
  (await apiGet<{ data: { topup: CreditTopup | null } }>(`${BASE}/${id}/credit-topup`)).data.topup;

export const sendCreditTopup = async (
  id: string,
  input: { emailCredits: number; smsCredits: number; priceInDollars: number; note?: string },
): Promise<CreditTopup> => (await apiPost<{ data: { topup: CreditTopup } }>(`${BASE}/${id}/credit-topup`, input)).data.topup;

export const resendCreditTopup = async (id: string): Promise<CreditTopup> =>
  (await apiPost<{ data: { topup: CreditTopup } }>(`${BASE}/${id}/credit-topup/resend`)).data.topup;

export const cancelCreditTopup = async (id: string): Promise<void> => {
  await apiPost(`${BASE}/${id}/credit-topup/cancel`);
};

export const simulateCreditTopupPaid = async (id: string): Promise<CreditTopup> =>
  (await apiPost<{ data: { topup: CreditTopup } }>(`${BASE}/${id}/credit-topup/simulate-paid`)).data.topup;
