import {
  OfficeSpaceLandlordFilters,
  OfficeSpaceLandlordListResponse,
  OfficeSpaceLandlordSummary,
  OfficeSpaceLandlordToggleResponse,
} from "../types/officeSpace";
import { apiGet, apiPatch } from "./apiUtils";

export const officeSpaceLandlordsApi = {
  async getSummary(): Promise<{
    success: boolean;
    data: OfficeSpaceLandlordSummary;
  }> {
    return apiGet(`/api/admin/landlords/summary`);
  },

  async listLandlords(
    filters: OfficeSpaceLandlordFilters = {}
  ): Promise<OfficeSpaceLandlordListResponse> {
    const queryParams = new URLSearchParams();
    if (filters.page) queryParams.append("page", filters.page.toString());
    if (filters.limit) queryParams.append("limit", filters.limit.toString());
    if (filters.search) queryParams.append("search", filters.search);

    const query = queryParams.toString();
    return apiGet<OfficeSpaceLandlordListResponse>(
      `/api/admin/landlords${query ? `?${query}` : ""}`
    );
  },

  async toggleInternal(
    id: string,
    isInternal: boolean
  ): Promise<OfficeSpaceLandlordToggleResponse> {
    return apiPatch<OfficeSpaceLandlordToggleResponse>(
      `/api/admin/landlords/${id}`,
      { isInternal }
    );
  },
};