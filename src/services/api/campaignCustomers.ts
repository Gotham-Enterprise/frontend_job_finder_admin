import { apiGet } from "./apiUtils";

export type CustomerType = "SELF_SERVE" | "SALES";

export interface CampaignCustomer {
  id: string;
  type: CustomerType;
  typeLabel: string;
  plan: string | null;
  name: string;
  email: string;
  companyName: string;
  status: string;
  statusLabel: string;
  registeredAt: string;
  activatedAt: string | null;
  paidAt: string | null;
  lastActivityAt: string | null;
  renewsAt: string | null;
  cancelAt: string | null;
  termMonths: number;
  emailsSent: number;
  smsSent: number;
}

export interface CustomersSummary {
  registrations: { total: number; selfServe: number; customPackage: number; lastSevenDays: number; lastThirtyDays: number };
  paid: { total: number; selfServe: number; customPackage: number };
  byStatus: Record<string, number>;
}

export interface SentDay {
  date: string;
  emails: number;
  sms: number;
}

const BASE = "/api/admin/campaign-customers";
const qs = (params: Record<string, string | number | undefined>) => {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => value !== undefined && value !== "" && search.set(key, String(value)));
  const text = search.toString();
  return text ? `?${text}` : "";
};

export const getCampaignCustomers = async (params: { type?: string; status?: string; search?: string; page?: number; limit?: number }) =>
  (await apiGet<{ data: { customers: CampaignCustomer[]; total: number; page: number; pageSize: number } }>(`${BASE}${qs(params)}`)).data;
export const getCustomersSummary = async () => (await apiGet<{ data: { summary: CustomersSummary; statuses: Record<string, string> } }>(`${BASE}/summary`)).data;
export const getSentByDay = async (days: number) =>
  (await apiGet<{ data: { days: SentDay[]; totals: { emails: number; sms: number }; timezone: string } }>(`${BASE}/sent-by-day${qs({ days })}`)).data;
