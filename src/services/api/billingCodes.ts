import { apiGet, apiPatch, apiPost } from "./apiUtils";
import type {
  AdminBillingCode,
  AdminBillingCodeFilters,
  BillingCodeCurationInput,
  BillingCodeImportInput,
  BillingCodeImportPreview,
  BillingCodeRelease,
  BillingCodeSettings,
  BillingCodeSettingsInput,
  BillingCodeSourceType,
  PaginationMetaData,
} from "../types/billingCodes";

const BASE = "/api/admin/billing-codes";

export const billingCodesApi = {
  /** dryRun=true parses and previews without writing; otherwise 202 with the release row. */
  async importPreview(input: BillingCodeImportInput): Promise<BillingCodeImportPreview> {
    const res = await apiPost<{ success: boolean; data: BillingCodeImportPreview }>(
      `${BASE}/imports?dryRun=true`,
      toFormData(input)
    );
    return res.data;
  },

  async startImport(input: BillingCodeImportInput): Promise<BillingCodeRelease> {
    const res = await apiPost<{ success: boolean; data: BillingCodeRelease }>(`${BASE}/imports`, toFormData(input));
    return res.data;
  },

  async getReleases(params: {
    sourceType?: BillingCodeSourceType;
    status?: string;
    page?: number;
    limit?: number;
  }): Promise<{ data: BillingCodeRelease[]; metaData: PaginationMetaData }> {
    const q = new URLSearchParams();
    if (params.sourceType) q.append("sourceType", params.sourceType);
    if (params.status) q.append("status", params.status);
    if (params.page) q.append("page", String(params.page));
    if (params.limit) q.append("limit", String(params.limit));
    const qs = q.toString();
    return apiGet(`${BASE}/imports${qs ? `?${qs}` : ""}`);
  },

  async getRelease(id: string): Promise<BillingCodeRelease> {
    const res = await apiGet<{ success: boolean; data: BillingCodeRelease }>(`${BASE}/imports/${id}`);
    return res.data;
  },

  /** Pending or running releases, the backend's own source of truth for "an import is in progress". */
  async getActiveReleases(sourceType?: BillingCodeSourceType): Promise<BillingCodeRelease[]> {
    const res = await apiGet<{ success: boolean; data: BillingCodeRelease[] }>(
      `${BASE}/imports/active${sourceType ? `?sourceType=${sourceType}` : ""}`
    );
    return res.data;
  },

  /** Latest completed release per source type. */
  async getLatestReleases(): Promise<Partial<Record<string, BillingCodeRelease>>> {
    const res = await apiGet<{ success: boolean; data: Partial<Record<string, BillingCodeRelease>> }>(
      `${BASE}/imports/latest`
    );
    return res.data;
  },

  async getCodes(filters: AdminBillingCodeFilters): Promise<{ data: AdminBillingCode[]; metaData: PaginationMetaData }> {
    const q = new URLSearchParams();
    if (filters.system) q.append("system", filters.system);
    if (filters.q) q.append("q", filters.q);
    if (filters.status) q.append("status", filters.status);
    if (filters.hidden) q.append("hidden", "true");
    if (filters.curated) q.append("curated", "true");
    if (filters.text) q.append("text", filters.text);
    q.append("page", String(filters.page || 1));
    q.append("limit", String(filters.limit || 25));
    return apiGet(`${BASE}/codes?${q.toString()}`);
  },

  async updateCode(dbId: string, input: BillingCodeCurationInput): Promise<AdminBillingCode> {
    const res = await apiPatch<{ success: boolean; data: AdminBillingCode }>(`${BASE}/codes/${dbId}`, input);
    return res.data;
  },

  async getSettings(): Promise<BillingCodeSettings> {
    const res = await apiGet<{ success: boolean; data: BillingCodeSettings }>(`${BASE}/settings`);
    return res.data;
  },

  async updateSettings(input: BillingCodeSettingsInput): Promise<BillingCodeSettings> {
    const res = await apiPatch<{ success: boolean; data: BillingCodeSettings }>(`${BASE}/settings`, input);
    return res.data;
  },
};

function toFormData(input: BillingCodeImportInput): FormData {
  const fd = new FormData();
  fd.append("sourceType", input.sourceType);
  fd.append("releaseLabel", input.releaseLabel);
  if (input.effectiveFrom) fd.append("effectiveFrom", input.effectiveFrom);
  for (const file of input.files) fd.append("files", file, file.name);
  return fd;
}
