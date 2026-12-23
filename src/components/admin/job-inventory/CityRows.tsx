"use client";

import { useMemo, useState } from "react";
import { Bell, BellOff, BellRing, Loader2 } from "lucide-react";
import Badge from "@/components/ui/badge/Badge";
import {
  useAddJobInventoryWatchedCity,
  useJobInventoryCities,
  useRemoveJobInventoryWatchedCity,
  useUnwatchAllCitiesInState,
  useWatchAllCitiesInState,
} from "@/services/hooks/useJobInventory";

interface Props {
  stateAbbr: string;
  stateName: string;
  /** False for the "Unknown" bucket, which cannot be watched. */
  canWatch: boolean;
}

const numberCell = "whitespace-nowrap px-4 py-2 text-right text-sm tabular-nums";
const bulkButton =
  "inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-60";

export default function CityRows({ stateAbbr, stateName, canWatch }: Props) {
  const { data, isPending, error } = useJobInventoryCities(stateAbbr, true);
  const addWatched = useAddJobInventoryWatchedCity();
  const removeWatched = useRemoveJobInventoryWatchedCity();
  const watchAll = useWatchAllCitiesInState();
  const unwatchAll = useUnwatchAllCitiesInState();
  const [search, setSearch] = useState("");
  // cityKey of the row whose watch toggle is in flight.
  const [busyKey, setBusyKey] = useState<string | null>(null);

  const cities = useMemo(() => {
    const all = data?.cities ?? [];
    const term = search.trim().toLowerCase();
    return term ? all.filter((c) => c.city.toLowerCase().includes(term)) : all;
  }, [data, search]);

  if (isPending) {
    return (
      <div className="flex items-center gap-2 px-6 py-4 text-sm text-gray-500 dark:text-gray-400">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading cities in {stateName}…
      </div>
    );
  }

  if (error || !data) {
    return <div className="px-6 py-4 text-sm text-red-600 dark:text-red-400">Could not load the cities in {stateName}.</div>;
  }

  const total = data.cities.length;
  const withJobs = data.cities.filter((c) => c.total > 0).length;
  const globalWatch = data.watchAllCities && canWatch;
  const bulkBusy = watchAll.isPending || unwatchAll.isPending;

  const summary = globalWatch
    ? `Every city in ${stateName} is watched, including ones with no active jobs (global setting).`
    : data.watchedCount > 0
      ? `${data.watchedCount.toLocaleString()} ${data.watchedCount === 1 ? "city" : "cities"} in ${stateName} watched. Only watched cities trigger alert emails.`
      : `No city in ${stateName} is watched. Only watched cities trigger alert emails.`;

  return (
    <div className="px-6 py-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-gray-500 dark:text-gray-400">
          {withJobs.toLocaleString()} {withJobs === 1 ? "city" : "cities"} with active jobs. {summary}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          {canWatch && !globalWatch && (
            <>
              <button
                type="button"
                onClick={() => watchAll.mutate(stateAbbr)}
                disabled={bulkBusy}
                title={`Watch every city in ${stateName}, including cities with no active jobs`}
                className={`${bulkButton} border-primary text-primary hover:bg-primary/10`}
              >
                {watchAll.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellRing className="h-3.5 w-3.5" />}
                Watch all cities
              </button>
              {data.watchedCount > 0 && (
                <button
                  type="button"
                  onClick={() => unwatchAll.mutate(stateAbbr)}
                  disabled={bulkBusy}
                  className={`${bulkButton} border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800`}
                >
                  {unwatchAll.isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <BellOff className="h-3.5 w-3.5" />}
                  Unwatch all
                </button>
              )}
            </>
          )}
          {total > 10 && (
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search cities in ${stateAbbr}…`}
              aria-label={`Search cities in ${stateName}`}
              className="h-9 w-56 rounded-lg border border-gray-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900 dark:text-white"
            />
          )}
        </div>
      </div>

      {total === 0 ? (
        <p className="rounded-lg border border-dashed border-gray-300 px-4 py-6 text-center text-sm text-gray-500 dark:border-gray-700 dark:text-gray-400">
          No active jobs in {stateName}.{canWatch && " Use “Watch all cities” to watch its cities anyway."}
        </p>
      ) : (
        <div className="max-h-96 overflow-auto rounded-lg border border-gray-200 dark:border-gray-700">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="sticky top-0 bg-gray-50 text-xs font-medium uppercase tracking-wider text-gray-500 dark:bg-gray-800 dark:text-gray-400">
              <tr>
                <th scope="col" className="px-4 py-2 text-left">City</th>
                <th scope="col" className="px-4 py-2 text-right">Total</th>
                <th scope="col" className="px-4 py-2 text-right">Full-time</th>
                <th scope="col" className="px-4 py-2 text-right">Part-time</th>
                <th scope="col" className="px-4 py-2 text-right">Other</th>
                <th scope="col" className="px-4 py-2 text-left">Alert</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white dark:divide-gray-800 dark:bg-gray-900">
              {cities.map((c) => {
                const busy = busyKey === c.cityKey;
                // With the global setting on, only watchlist cities keep a toggle: the rest are watched anyway.
                const showToggle = canWatch && (!globalWatch || c.isExplicit);
                return (
                  <tr key={c.cityKey}>
                    <td className="whitespace-nowrap px-4 py-2 text-sm text-gray-900 dark:text-gray-100">{c.city}</td>
                    <td
                      className={`${numberCell} font-semibold ${
                        c.isBelow ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-gray-100"
                      }`}
                    >
                      {c.total.toLocaleString()}
                    </td>
                    <td className={`${numberCell} text-gray-700 dark:text-gray-300`}>{c.fullTime.toLocaleString()}</td>
                    <td className={`${numberCell} text-gray-700 dark:text-gray-300`}>{c.partTime.toLocaleString()}</td>
                    <td className={`${numberCell} text-gray-700 dark:text-gray-300`}>{c.other.toLocaleString()}</td>
                    <td className="whitespace-nowrap px-4 py-2">
                      <div className="flex items-center gap-2">
                        {showToggle && (
                          <button
                            type="button"
                            disabled={busy || bulkBusy}
                            onClick={() => {
                              const onSettled = () => setBusyKey(null);
                              setBusyKey(c.cityKey);
                              if (c.isExplicit) removeWatched.mutate({ state: stateAbbr, city: c.city }, { onSettled });
                              else addWatched.mutate({ state: stateAbbr, city: c.city }, { onSettled });
                            }}
                            aria-pressed={c.isExplicit}
                            title={c.isExplicit ? "Take this city off the watchlist" : "Alert when this city is below the threshold"}
                            className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors disabled:opacity-60 ${
                              c.isExplicit
                                ? "border-primary bg-primary/10 text-primary hover:bg-primary/20"
                                : "border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-600 dark:text-gray-300 dark:hover:bg-gray-800"
                            }`}
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : c.isExplicit ? (
                              <Bell className="h-3.5 w-3.5" />
                            ) : (
                              <BellOff className="h-3.5 w-3.5" />
                            )}
                            {c.isExplicit ? "Watching" : "Watch"}
                          </button>
                        )}
                        {c.isWatched && (
                          <Badge size="sm" color={c.isBelow ? "error" : "success"}>
                            {c.isBelow ? "Below" : "OK"}
                          </Badge>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
              {cities.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-4 py-6 text-center text-sm text-gray-500 dark:text-gray-400">
                    No city matches “{search}”.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
