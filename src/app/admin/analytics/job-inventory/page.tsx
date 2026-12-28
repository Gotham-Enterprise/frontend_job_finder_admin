"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Bell, BellOff, Loader2, RefreshCw } from "lucide-react";
import Button from "@/components/ui/button/Button";
import SummaryCards from "@/components/admin/job-inventory/SummaryCards";
import JobInventoryTable from "@/components/admin/job-inventory/JobInventoryTable";
import AlertSettingsDrawer from "@/components/admin/job-inventory/AlertSettingsDrawer";
import {
  jobInventoryQueryKeys,
  useJobInventory,
  useJobInventoryAlertSettings,
  useRefreshJobInventory,
} from "@/services/hooks/useJobInventory";
import { showToast } from "@/services/utils/toast";

// The recount scans every active job; stop waiting after this long.
const REFRESH_TIMEOUT_MS = 5 * 60 * 1000;

export default function JobInventoryPage() {
  const queryClient = useQueryClient();
  const [settingsOpen, setSettingsOpen] = useState(false);
  // Set while waiting for a manual recount: the counts are new once computedAt moves on.
  const [refreshing, setRefreshing] = useState<{ from: string | null; startedAt: number } | null>(null);

  const { data: inventory, isPending, error } = useJobInventory(refreshing ? 3000 : false);
  const { data: settings } = useJobInventoryAlertSettings();
  const refresh = useRefreshJobInventory();

  useEffect(() => {
    if (!refreshing || !inventory) return;
    if (inventory.computedAt && inventory.computedAt !== refreshing.from) {
      setRefreshing(null);
      queryClient.invalidateQueries({ queryKey: jobInventoryQueryKeys.allCities() });
      showToast.success("Counts updated", "The job inventory shows the latest active jobs.");
    } else if (Date.now() - refreshing.startedAt > REFRESH_TIMEOUT_MS) {
      setRefreshing(null);
      showToast.warning("Still counting", "The recount is taking longer than usual. Reload the page in a few minutes.");
    }
  }, [inventory, refreshing, queryClient]);

  const handleRefresh = () => {
    const from = inventory?.computedAt ?? null;
    refresh.mutate(undefined, { onSuccess: () => setRefreshing({ from, startedAt: Date.now() }) });
  };

  const busy = refresh.isPending || !!refreshing;
  const watchedWhat = settings?.watchAllCities ? "a state or any city" : "a state or watched city";
  const neverComputed = !!inventory && !inventory.computedAt;

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Job Inventory</h1>
          <p className="mt-2 text-sm text-gray-600 dark:text-gray-400">
            Active jobs per state and city, split by full-time and part-time.
            {inventory?.computedAt && <> Counted {format(new Date(inventory.computedAt), "MMM d, yyyy 'at' h:mm a")}; refreshed daily.</>}
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={handleRefresh}
            disabled={busy}
            startIcon={busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
          >
            {busy ? "Counting…" : "Refresh"}
          </Button>
          <Button
            type="button"
            onClick={() => setSettingsOpen(true)}
            startIcon={settings?.isEnabled ? <Bell className="h-4 w-4" /> : <BellOff className="h-4 w-4" />}
          >
            Alert Settings
          </Button>
        </div>
      </div>

      {settings && (
        <p className="mb-6 text-sm text-gray-600 dark:text-gray-400">
          {settings.isEnabled ? (
            <>
              Email alerts are <span className="font-medium text-green-700 dark:text-green-400">on</span>:{" "}
              {settings.recipients.length === 0
                ? "no recipients yet, so nothing can be sent."
                : `${settings.recipients.length} recipient${settings.recipients.length === 1 ? "" : "s"} emailed when ${watchedWhat} drops below ${settings.threshold.toLocaleString()} active jobs.`}
            </>
          ) : (
            <>
              Email alerts are <span className="font-medium text-gray-900 dark:text-white">off</span>. Turn them on in Alert
              Settings to email when {watchedWhat} drops below {settings.threshold.toLocaleString()} active jobs.
            </>
          )}
        </p>
      )}

      {isPending ? (
        <div className="flex items-center justify-center gap-2 py-16 text-gray-500 dark:text-gray-400">
          <Loader2 className="h-5 w-5 animate-spin" /> Loading job inventory…
        </div>
      ) : error || !inventory ? (
        <div className="rounded-lg border border-red-200 bg-red-50 p-6 text-red-800 dark:border-red-800 dark:bg-red-900/20 dark:text-red-300">
          Failed to load the job inventory.
        </div>
      ) : neverComputed ? (
        <div className="rounded-lg border border-yellow-200 bg-yellow-50 p-6 text-yellow-800 dark:border-yellow-800 dark:bg-yellow-900/20 dark:text-yellow-300">
          {busy
            ? "Counting active jobs. This page updates by itself when the count is ready."
            : "Active jobs have not been counted yet. The count runs daily at 7:00 AM Eastern; use Refresh to count now."}
        </div>
      ) : (
        <div className="space-y-6">
          <SummaryCards inventory={inventory} />
          <JobInventoryTable
            states={inventory.states}
            threshold={inventory.threshold}
            watchedStates={settings?.watchedStates ?? []}
            watchAllCities={settings?.watchAllCities ?? false}
          />
        </div>
      )}

      <AlertSettingsDrawer open={settingsOpen} onClose={() => setSettingsOpen(false)} />
    </div>
  );
}
