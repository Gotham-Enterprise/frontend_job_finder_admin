import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { jobInventoryApi } from "../api/jobInventory";
import type { JobInventoryAlertSettingsInput } from "@/types/job-inventory";
import { showToast } from "../utils/toast";

export const jobInventoryQueryKeys = {
  all: ["job-inventory"] as const,
  inventory: () => [...jobInventoryQueryKeys.all, "inventory"] as const,
  cities: (state: string) => [...jobInventoryQueryKeys.all, "cities", state] as const,
  allCities: () => [...jobInventoryQueryKeys.all, "cities"] as const,
  settings: () => [...jobInventoryQueryKeys.all, "settings"] as const,
};

const messageOf = (error: unknown, fallback: string) =>
  error instanceof Error && error.message ? error.message : fallback;

/**
 * @param pollMs  poll interval while a recount is expected (first count not cached yet,
 *                or just after "Refresh"); false to stop polling.
 */
export const useJobInventory = (pollMs: number | false = false) =>
  useQuery({
    queryKey: jobInventoryQueryKeys.inventory(),
    queryFn: jobInventoryApi.getInventory,
    refetchInterval: (query) => (pollMs || (query.state.data?.isComputing ? 5000 : false)),
  });

export const useJobInventoryCities = (state: string, enabled: boolean) =>
  useQuery({
    queryKey: jobInventoryQueryKeys.cities(state),
    queryFn: () => jobInventoryApi.getCities(state),
    enabled,
  });

export const useRefreshJobInventory = () =>
  useMutation({
    mutationFn: jobInventoryApi.refresh,
    onError: (error) => showToast.error("Refresh failed", messageOf(error, "Could not start the recount.")),
  });

export const useJobInventoryAlertSettings = () =>
  useQuery({ queryKey: jobInventoryQueryKeys.settings(), queryFn: jobInventoryApi.getAlertSettings });

export const useUpdateJobInventoryAlertSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: JobInventoryAlertSettingsInput) => jobInventoryApi.updateAlertSettings(input),
    onSuccess: (settings) => {
      queryClient.setQueryData(jobInventoryQueryKeys.settings(), settings);
      // The "below" flags in the table follow the threshold.
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.inventory() });
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.allCities() });
      showToast.success("Settings saved", "A changed threshold applies to emails from the next daily check.");
    },
    onError: (error) => showToast.error("Could not save settings", messageOf(error, "Please try again.")),
  });
};

export const useAddJobInventoryRecipient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (email: string) => jobInventoryApi.addRecipient(email),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.settings() });
      showToast.success("Recipient added", "They will receive the low-inventory emails.");
    },
    onError: (error) => showToast.error("Could not add recipient", messageOf(error, "Please try again.")),
  });
};

export const useRemoveJobInventoryRecipient = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => jobInventoryApi.removeRecipient(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.settings() });
      showToast.success("Recipient removed", "They will no longer receive the emails.");
    },
    onError: (error) => showToast.error("Could not remove recipient", messageOf(error, "Please try again.")),
  });
};

export const useAddJobInventoryWatchedCity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ state, city }: { state: string; city: string }) => jobInventoryApi.addWatchedCity(state, city),
    onSuccess: (watched) => {
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.settings() });
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.cities(watched.stateAbbr) });
      showToast.success("City added to the watchlist", `${watched.city}, ${watched.stateAbbr} is now included in alerts.`);
    },
    onError: (error) => showToast.error("Could not watch the city", messageOf(error, "Please try again.")),
  });
};

export const useRemoveJobInventoryWatchedCity = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ state, city }: { state: string; city: string }) => jobInventoryApi.removeWatchedCity(state, city),
    onSuccess: (_data, { state }) => {
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.settings() });
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.cities(state) });
      showToast.success("City removed from the watchlist", "It no longer triggers alerts on its own.");
    },
    onError: (error) => showToast.error("Could not remove the city", messageOf(error, "Please try again.")),
  });
};

export const useWatchAllCitiesInState = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (state: string) => jobInventoryApi.watchAllInState(state),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.settings() });
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.cities(result.state) });
      showToast.success(
        `Watching every city in ${result.state}`,
        result.added > 0
          ? `${result.added.toLocaleString()} cities added, including ones with no active jobs.`
          : "Every city was already on the watchlist."
      );
    },
    onError: (error) => showToast.error("Could not watch the cities", messageOf(error, "Please try again.")),
  });
};

export const useUnwatchAllCitiesInState = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (state: string) => jobInventoryApi.unwatchAllInState(state),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.settings() });
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.cities(result.state) });
      showToast.success(
        `Stopped watching cities in ${result.state}`,
        `${result.removed.toLocaleString()} ${result.removed === 1 ? "city" : "cities"} removed from the watchlist.`
      );
    },
    onError: (error) => showToast.error("Could not remove the cities", messageOf(error, "Please try again.")),
  });
};

export const useSendJobInventoryTestEmail = () =>
  useMutation({
    mutationFn: jobInventoryApi.sendTestEmail,
    onSuccess: (result) =>
      showToast.success(
        "Test email sent",
        `Sent to ${result.sent} recipient${result.sent === 1 ? "" : "s"}. It lists ${result.belowCount} location${
          result.belowCount === 1 ? "" : "s"
        } currently below the threshold.`
      ),
    onError: (error) => showToast.error("Test email failed", messageOf(error, "Please try again.")),
  });
