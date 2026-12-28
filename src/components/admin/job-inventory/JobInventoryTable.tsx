"use client";

import React, { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, ChevronUp } from "lucide-react";
import Badge from "@/components/ui/badge/Badge";
import ToggleSwitch from "@/components/ui/ToggleSwitch";
import CityRows from "./CityRows";
import type { JobInventoryStateRow, JobInventoryWatchedState } from "@/types/job-inventory";

const UNKNOWN = "UNKNOWN";

type SortKey = "name" | "total" | "fullTime" | "partTime" | "other";
type SortDir = "asc" | "desc";

interface Props {
  states: JobInventoryStateRow[];
  threshold: number;
  /** Watchlist size per state. */
  watchedStates: JobInventoryWatchedState[];
  /** The global "watch all cities" setting. */
  watchAllCities: boolean;
}

const COLUMNS: { key: SortKey; label: string; align: "left" | "right" }[] = [
  { key: "name", label: "State", align: "left" },
  { key: "total", label: "Total", align: "right" },
  { key: "fullTime", label: "Full-time", align: "right" },
  { key: "partTime", label: "Part-time", align: "right" },
  { key: "other", label: "Other", align: "right" },
];

const numberCell = "whitespace-nowrap px-6 py-3 text-right text-sm tabular-nums";

export default function JobInventoryTable({ states, threshold, watchedStates, watchAllCities }: Props) {
  const [search, setSearch] = useState("");
  const [belowOnly, setBelowOnly] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: SortDir }>({ key: "name", dir: "asc" });
  const [expanded, setExpanded] = useState<Set<string>>(new Set());

  const watchedCountByState = useMemo(
    () => new Map(watchedStates.map((w) => [w.stateAbbr, w.count])),
    [watchedStates]
  );

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase();
    const filtered = states.filter((s) => {
      if (belowOnly && !s.isBelow) return false;
      if (!term) return true;
      return s.name.toLowerCase().includes(term) || s.abbr.toLowerCase() === term;
    });

    const dir = sort.dir === "asc" ? 1 : -1;
    return [...filtered].sort((a, b) => {
      // The "Unknown" bucket always stays at the bottom.
      if (a.abbr === UNKNOWN) return 1;
      if (b.abbr === UNKNOWN) return -1;
      if (sort.key === "name") return dir * a.name.localeCompare(b.name);
      return dir * (a[sort.key] - b[sort.key]) || a.name.localeCompare(b.name);
    });
  }, [states, search, belowOnly, sort]);

  const toggleSort = (key: SortKey) =>
    setSort((current) =>
      current.key === key
        ? { key, dir: current.dir === "asc" ? "desc" : "asc" }
        : { key, dir: key === "name" ? "asc" : "desc" }
    );

  const toggleExpanded = (abbr: string) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (next.has(abbr)) next.delete(abbr);
      else next.add(abbr);
      return next;
    });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search state…"
          aria-label="Search state"
          className="h-10 w-full max-w-xs rounded-lg border border-gray-300 px-3 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary dark:border-gray-700 dark:bg-gray-900 dark:text-white"
        />
        <ToggleSwitch
          id="job-inventory-below-only"
          checked={belowOnly}
          onChange={setBelowOnly}
          label={`Below ${threshold.toLocaleString()} only`}
          className="gap-3"
        />
      </div>

      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
            <thead className="bg-gray-50 dark:bg-gray-800/50">
              <tr>
                {COLUMNS.map((col) => {
                  const active = sort.key === col.key;
                  return (
                    <th
                      key={col.key}
                      scope="col"
                      aria-sort={active ? (sort.dir === "asc" ? "ascending" : "descending") : "none"}
                      className={`px-6 py-3 text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400 ${
                        col.align === "right" ? "text-right" : "text-left"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleSort(col.key)}
                        className={`inline-flex items-center gap-1 uppercase tracking-wider hover:text-gray-800 dark:hover:text-gray-200 ${
                          active ? "text-gray-900 dark:text-white" : ""
                        }`}
                      >
                        {col.label}
                        {active &&
                          (sort.dir === "asc" ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />)}
                      </button>
                    </th>
                  );
                })}
                <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {rows.map((s) => {
                const isOpen = expanded.has(s.abbr);
                const isUnknown = s.abbr === UNKNOWN;
                const watched = watchedCountByState.get(s.abbr) ?? 0;
                return (
                  <React.Fragment key={s.abbr}>
                    <tr className={s.isBelow ? "bg-red-50/60 dark:bg-red-900/10" : "hover:bg-gray-50 dark:hover:bg-gray-800/50"}>
                      <td className="whitespace-nowrap px-6 py-3 text-sm">
                        <button
                          type="button"
                          onClick={() => toggleExpanded(s.abbr)}
                          aria-expanded={isOpen}
                          className="inline-flex items-center gap-2 text-left font-medium text-gray-900 hover:text-primary dark:text-gray-100"
                        >
                          {isOpen ? (
                            <ChevronDown className="h-4 w-4 text-gray-400" />
                          ) : (
                            <ChevronRight className="h-4 w-4 text-gray-400" />
                          )}
                          {s.name}
                          {!isUnknown && <span className="text-xs font-normal text-gray-400">{s.abbr}</span>}
                        </button>
                        <span className="ml-6 block text-xs text-gray-500 dark:text-gray-400">
                          {s.cityCount.toLocaleString()} {s.cityCount === 1 ? "city" : "cities"} with jobs
                          {isUnknown
                            ? ""
                            : watchAllCities
                              ? " · all cities watched"
                              : watched > 0
                                ? ` · ${watched.toLocaleString()} watched`
                                : ""}
                        </span>
                      </td>
                      <td
                        className={`${numberCell} font-semibold ${
                          s.isBelow ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-gray-100"
                        }`}
                      >
                        {s.total.toLocaleString()}
                      </td>
                      <td className={`${numberCell} text-gray-700 dark:text-gray-300`}>{s.fullTime.toLocaleString()}</td>
                      <td className={`${numberCell} text-gray-700 dark:text-gray-300`}>{s.partTime.toLocaleString()}</td>
                      <td className={`${numberCell} text-gray-700 dark:text-gray-300`}>{s.other.toLocaleString()}</td>
                      <td className="whitespace-nowrap px-6 py-3">
                        {isUnknown ? (
                          <span className="text-xs text-gray-500 dark:text-gray-400" title="Jobs whose state could not be matched to a US state. Not included in alerts.">
                            Not tracked
                          </span>
                        ) : (
                          <Badge size="sm" color={s.isBelow ? "error" : "success"}>
                            {s.isBelow ? `Below ${threshold.toLocaleString()}` : "OK"}
                          </Badge>
                        )}
                      </td>
                    </tr>
                    {isOpen && (
                      <tr>
                        <td colSpan={6} className="bg-gray-50/70 p-0 dark:bg-gray-800/30">
                          <CityRows stateAbbr={s.abbr} stateName={s.name} canWatch={!isUnknown} />
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-sm text-gray-500 dark:text-gray-400">
                    {belowOnly && !search
                      ? `No state is below ${threshold.toLocaleString()} active jobs.`
                      : "No state matches the current filters."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
