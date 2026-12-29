import {
  SUBSCRIPTION_DATE_FILTER_KEYS,
  SupervisorFilters,
  SupervisorsResponse,
  SupervisorDetailsResponse,
  SupervisorActionResponse,
  SupervisorResendVerificationResponse,
  SupervisorApproveEmailVerificationResponse,
  SupervisorUpdatePayload,
  SupervisorUpdateResponse,
  HideProfileResponse,
} from "../types/supervisor";
import { buildSupervisorUpdateFormData } from "../utils/supervisorProfileForm";
import { apiGet, apiPatch, apiPost } from "./apiUtils";
import { showToast } from "../utils/toast";

export const supervisorApi = {
  async getSupervisors(filters: SupervisorFilters = {}): Promise<SupervisorsResponse> {
    try {
      const queryParams = new URLSearchParams();

      if (filters.page) queryParams.append("page", filters.page.toString());
      if (filters.limit) queryParams.append("limit", filters.limit.toString());
      if (filters.keyword) queryParams.append("keyword", filters.keyword);
      // Only send verificationStatus when a specific one is selected; omitting it returns all statuses
      if (filters.verificationStatus) queryParams.append("verificationStatus", filters.verificationStatus);
      if (filters.supervisorType) queryParams.append("supervisorType", filters.supervisorType);
      if (filters.excludeSupervisorType) {
        queryParams.append("excludeSupervisorType", filters.excludeSupervisorType);
      }
      if (filters.group) queryParams.append("group", filters.group);
      if (filters.subscriptionType) queryParams.append("subscriptionType", filters.subscriptionType);
      if (filters.emailVerified) queryParams.append("emailVerified", filters.emailVerified);
      if (filters.source) queryParams.append("source", filters.source);
      SUBSCRIPTION_DATE_FILTER_KEYS.forEach((key) => {
        const value = filters[key];
        if (value) queryParams.append(key, value);
      });
      if (filters.sortBy) queryParams.append("sortBy", filters.sortBy);
      if (filters.sortOrder) queryParams.append("sortOrder", filters.sortOrder);

      const endpoint = `/api/supervision/admin/supervisors?${queryParams.toString()}`;
      return apiGet<SupervisorsResponse>(endpoint);
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Unknown error";
      showToast.error("Supervisor Error", errorMessage);
      throw error;
    }
  },

  async getSupervisorById(id: string): Promise<SupervisorDetailsResponse> {
    return apiGet<SupervisorDetailsResponse>(`/api/supervision/admin/supervisors/${id}`);
  },

  async approveSupervisor(id: string, verificationNotes?: string): Promise<SupervisorActionResponse> {
    const body = verificationNotes ? { verificationNotes } : {};
    return apiPatch<SupervisorActionResponse>(
      `/api/supervision/admin/supervisors/${id}/approve`,
      body
    );
  },

  async rejectSupervisor(id: string, verificationNotes: string): Promise<SupervisorActionResponse> {
    return apiPatch<SupervisorActionResponse>(
      `/api/supervision/admin/supervisors/${id}/reject`,
      { verificationNotes }
    );
  },

  async editSupervisorVerificationNotes(id: string, verificationNotes: string): Promise<SupervisorActionResponse> {
    return apiPatch<SupervisorActionResponse>(
      `/api/supervision/admin/supervisors/${id}/edit-verification-notes`,
      { verificationNotes }
    );
  },

  /**
   * Resend the email verification link to a supervisor who hasn't confirmed their email.
   * `id` is the supervision user id (the same id used by the list/detail endpoints).
   * Backend returns 400 if the user's email is already verified.
   */
  async resendVerificationEmail(id: string): Promise<SupervisorResendVerificationResponse> {
    return apiPost<SupervisorResendVerificationResponse>(
      `/api/supervision/admin/users/${id}/send-email-verification-reminder`,
    );
  },

  /**
   * Approve a supervisor's pending email verification on their behalf,
   * bypassing the standard verification link.
   * `id` is the supervision user id (the same id used by the list/detail endpoints).
   * Backend returns 400 if the user's email is already verified.
   */
  async approveEmailVerification(id: string): Promise<SupervisorApproveEmailVerificationResponse> {
    return apiPatch<SupervisorApproveEmailVerificationResponse>(
      `/api/supervision/admin/users/${id}/approve-email-verification`,
    );
  },

  async updateSupervisor(id: string, payload: SupervisorUpdatePayload): Promise<SupervisorUpdateResponse> {
    const formData = buildSupervisorUpdateFormData(payload);
    return apiPatch<SupervisorUpdateResponse>(
      `/api/supervision/admin/supervisors/${id}`,
      formData,
    );
  },

  /**
   * Hide or show a supervisor's public profile.
   * `id` is the supervision user id. Note the endpoint has no `/supervisors/` segment.
   */
  async setHideProfile(id: string, hideProfile: boolean): Promise<HideProfileResponse> {
    return apiPatch<HideProfileResponse>(
      `/api/supervision/admin/${id}/hide-profile`,
      { hideProfile },
    );
  },
};
