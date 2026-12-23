import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { billingCodesApi } from "../api/billingCodes";
import type {
  AdminBillingCodeFilters,
  BillingCodeCurationInput,
  BillingCodeImportInput,
  BillingCodeRelease,
  BillingCodeSettingsInput,
  BillingCodeSourceType,
} from "../types/billingCodes";
import { showToast } from "../utils/toast";

export const billingCodesQueryKeys = {
  all: ["billing-codes"] as const,
  releases: (params?: unknown) => [...billingCodesQueryKeys.all, "releases", params] as const,
  release: (id: string) => [...billingCodesQueryKeys.all, "release", id] as const,
  active: () => [...billingCodesQueryKeys.all, "active"] as const,
  latest: () => [...billingCodesQueryKeys.all, "latest"] as const,
  codes: (filters?: unknown) => [...billingCodesQueryKeys.all, "codes", filters] as const,
  settings: () => [...billingCodesQueryKeys.all, "settings"] as const,
};

const isActive = (r: BillingCodeRelease) => r.status === "PENDING" || r.status === "RUNNING";

/** Polls every 3 s while anything runs, otherwise every 30 s (same cadence as the medical library imports). */
export const useActiveBillingReleases = () =>
  useQuery({
    queryKey: billingCodesQueryKeys.active(),
    queryFn: () => billingCodesApi.getActiveReleases(),
    refetchInterval: (query) => ((query.state.data?.length ?? 0) > 0 ? 3000 : 30000),
  });

export const useLatestBillingReleases = () =>
  useQuery({ queryKey: billingCodesQueryKeys.latest(), queryFn: billingCodesApi.getLatestReleases });

export const useBillingReleases = (params: { sourceType?: BillingCodeSourceType; page?: number; limit?: number }) =>
  useQuery({
    queryKey: billingCodesQueryKeys.releases(params),
    queryFn: () => billingCodesApi.getReleases(params),
    refetchInterval: (query) => (query.state.data?.data?.some(isActive) ? 3000 : 30000),
  });

export const useBillingRelease = (id: string | undefined) =>
  useQuery({
    queryKey: billingCodesQueryKeys.release(id || ""),
    queryFn: () => billingCodesApi.getRelease(id as string),
    enabled: Boolean(id),
  });

export const usePreviewBillingImport = () =>
  useMutation({
    mutationFn: (input: BillingCodeImportInput) => billingCodesApi.importPreview(input),
    onError: (error: Error) => showToast.error("Preview failed", error.message || "Could not read the upload"),
  });

export const useStartBillingImport = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BillingCodeImportInput) => billingCodesApi.startImport(input),
    onSuccess: (release) => {
      queryClient.invalidateQueries({ queryKey: billingCodesQueryKeys.active() });
      queryClient.invalidateQueries({ queryKey: billingCodesQueryKeys.releases() });
      showToast.success("Import started", `${release.sourceType} ${release.releaseLabel} is running. Progress shows below.`);
    },
    onError: (error: Error) => {
      showToast.error("Import not started", error.message || "The upload was refused");
      queryClient.invalidateQueries({ queryKey: billingCodesQueryKeys.active() });
    },
  });
};

export const useAdminBillingCodes = (filters: AdminBillingCodeFilters) =>
  useQuery({
    queryKey: billingCodesQueryKeys.codes(filters),
    queryFn: () => billingCodesApi.getCodes(filters),
    placeholderData: (prev) => prev,
  });

export const useUpdateBillingCode = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ dbId, input }: { dbId: string; input: BillingCodeCurationInput }) =>
      billingCodesApi.updateCode(dbId, input),
    onSuccess: (code) => {
      queryClient.invalidateQueries({ queryKey: billingCodesQueryKeys.codes() });
      showToast.success("Saved", `${code.system} ${code.code} updated.`);
    },
    onError: (error: Error) => showToast.error("Save failed", error.message),
  });
};

export const useBillingSettings = () =>
  useQuery({ queryKey: billingCodesQueryKeys.settings(), queryFn: billingCodesApi.getSettings });

export const useUpdateBillingSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: BillingCodeSettingsInput) => billingCodesApi.updateSettings(input),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingCodesQueryKeys.settings() });
      queryClient.invalidateQueries({ queryKey: billingCodesQueryKeys.codes() });
      showToast.success("Settings saved", "The public library reflects the change within an hour (cache).");
    },
    onError: (error: Error) => showToast.error("Save failed", error.message),
  });
};

/** When a running release finishes, every billing code query may be stale. */
export const useInvalidateOnReleaseFinish = () => {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: billingCodesQueryKeys.all });
};
