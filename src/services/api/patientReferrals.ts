import {
  PatientReferralOverview,
  PatientReferralUserDetail,
  PatientReferralUserFilters,
  PatientReferralUsersResponse,
  TimelineResponse,
} from "../types/patientReferrals";
import { apiGet } from "./apiUtils";

const BASE = "/api/admin/patient-referrals";

export const patientReferralsApi = {
  async getOverview(): Promise<PatientReferralOverview> {
    return (await apiGet<{ success: boolean; data: PatientReferralOverview }>(`${BASE}/overview`)).data;
  },

  async getUsers(filters: PatientReferralUserFilters = {}): Promise<PatientReferralUsersResponse> {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== undefined && value !== "") params.append(key, String(value));
    }
    const query = params.toString();
    return apiGet<PatientReferralUsersResponse>(`${BASE}/users${query ? `?${query}` : ""}`);
  },

  async getUser(id: string): Promise<PatientReferralUserDetail> {
    return (await apiGet<{ success: boolean; data: PatientReferralUserDetail }>(`${BASE}/users/${encodeURIComponent(id)}`)).data;
  },

  async getTimeline(id: string, page = 1, limit = 30): Promise<TimelineResponse> {
    return apiGet<TimelineResponse>(`${BASE}/users/${encodeURIComponent(id)}/timeline?page=${page}&limit=${limit}`);
  },
};
