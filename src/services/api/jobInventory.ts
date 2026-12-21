import { apiDelete, apiGet, apiPatch, apiPost } from "./apiUtils";
import type {
  JobInventory,
  JobInventoryAlertRecipient,
  JobInventoryAlertSettings,
  JobInventoryAlertSettingsInput,
  JobInventoryCities,
  JobInventoryTestEmailResult,
  JobInventoryWatchAllResult,
  JobInventoryWatchedCity,
} from "@/types/job-inventory";

const BASE = "/api/admin/job-inventory";

type Envelope<T> = { success: boolean; data: T };

export const jobInventoryApi = {
  async getInventory(): Promise<JobInventory> {
    const res = await apiGet<Envelope<JobInventory>>(BASE);
    return res.data;
  },

  async getCities(state: string): Promise<JobInventoryCities> {
    const res = await apiGet<Envelope<JobInventoryCities>>(`${BASE}/cities?state=${encodeURIComponent(state)}`);
    return res.data;
  },

  /** Starts a recount in the background; the counts change a little later. */
  async refresh(): Promise<void> {
    await apiPost(`${BASE}/refresh`);
  },

  async getAlertSettings(): Promise<JobInventoryAlertSettings> {
    const res = await apiGet<Envelope<JobInventoryAlertSettings>>(`${BASE}/alert-settings`);
    return res.data;
  },

  async updateAlertSettings(input: JobInventoryAlertSettingsInput): Promise<JobInventoryAlertSettings> {
    const res = await apiPatch<Envelope<JobInventoryAlertSettings>>(`${BASE}/alert-settings`, input);
    return res.data;
  },

  async addRecipient(email: string): Promise<JobInventoryAlertRecipient> {
    const res = await apiPost<Envelope<JobInventoryAlertRecipient>>(`${BASE}/alert-settings/recipients`, { email });
    return res.data;
  },

  async removeRecipient(id: string): Promise<void> {
    await apiDelete(`${BASE}/alert-settings/recipients/${encodeURIComponent(id)}`);
  },

  async addWatchedCity(state: string, city: string): Promise<JobInventoryWatchedCity> {
    const res = await apiPost<Envelope<JobInventoryWatchedCity>>(`${BASE}/alert-settings/watched-cities`, {
      state,
      city,
    });
    return res.data;
  },

  async removeWatchedCity(state: string, city: string): Promise<void> {
    await apiDelete(
      `${BASE}/alert-settings/watched-cities?state=${encodeURIComponent(state)}&city=${encodeURIComponent(city)}`
    );
  },

  /** Watches every city of a state, including cities with no active jobs. */
  async watchAllInState(state: string): Promise<JobInventoryWatchAllResult> {
    const res = await apiPost<Envelope<JobInventoryWatchAllResult>>(`${BASE}/alert-settings/watched-cities/bulk`, {
      state,
    });
    return res.data;
  },

  async unwatchAllInState(state: string): Promise<{ state: string; removed: number }> {
    const res = await apiDelete<Envelope<{ state: string; removed: number }>>(
      `${BASE}/alert-settings/watched-cities?state=${encodeURIComponent(state)}`
    );
    return res.data;
  },

  async sendTestEmail(): Promise<JobInventoryTestEmailResult> {
    const res = await apiPost<Envelope<JobInventoryTestEmailResult>>(`${BASE}/alert-settings/test-email`, {});
    return res.data;
  },
};
