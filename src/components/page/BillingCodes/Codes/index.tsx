"use client";

import React, { useEffect, useState } from "react";
import { Settings, Star, EyeOff } from "lucide-react";
import Button from "@/components/ui/button/Button";
import Pagination from "@/components/tables/Pagination";
import ErrorState from "@/components/common/ErrorState";
import { useBillingCodesPermissions } from "@/hooks/useBillingCodesPermissions";
import { useAdminBillingCodes, useBillingSettings } from "@/services/hooks/useBillingCodes";
import type { AdminBillingCode, AdminBillingCodeFilters, BillingCodeSystem } from "@/services/types/billingCodes";
import CodeDrawer from "./CodeDrawer";
import SettingsDrawer from "./SettingsDrawer";

const SYSTEM_TABS: { value: BillingCodeSystem | ""; label: string }[] = [
  { value: "", label: "All" },
  { value: "ICD10CM", label: "ICD-10-CM" },
  { value: "HCPCS", label: "HCPCS" },
  { value: "CPT", label: "CPT" },
];

const selectClass =
  "rounded-md border border-gray-200 bg-white px-3 py-2 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300";
const headerCell = "px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400";

const BillingCodesList: React.FC = () => {
  const { canUpdate: canEdit } = useBillingCodesPermissions();
  const [filters, setFilters] = useState<AdminBillingCodeFilters>({ system: "", q: "", status: "", page: 1, limit: 25 });
  const [searchInput, setSearchInput] = useState("");
  const [selected, setSelected] = useState<AdminBillingCode | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setFilters((f) => ({ ...f, q: searchInput.trim(), page: 1 })), 300);
    return () => clearTimeout(t);
  }, [searchInput]);

  const { data, isLoading, isFetching, error, refetch } = useAdminBillingCodes(filters);
  const { data: settings } = useBillingSettings();
  const codes = data?.data || [];
  const meta = data?.metaData;
  const set = (patch: Partial<AdminBillingCodeFilters>) => setFilters((f) => ({ ...f, ...patch, page: 1 }));

  if (error) {
    return <ErrorState message={`Error loading billing codes: ${(error as Error).message}`} onRetry={() => refetch()} />;
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Billing Codes</h1>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            {meta ? `${meta.totalCount.toLocaleString()} codes` : "Loading…"}
            {isFetching && !isLoading && <span className="ml-2 text-xs text-blue-600">Updating…</span>}
            {settings && (
              <span className="ml-2 text-xs text-gray-400">
                · CPT mode: {settings.cptMode === "HIDDEN" ? "hidden" : settings.cptMode === "IN_HOUSE" ? "in-house wording" : "AMA"}
              </span>
            )}
          </p>
        </div>
        <Button variant="outline" onClick={() => setSettingsOpen(true)}>
          <Settings className="h-4 w-4" />
          Public library settings
        </Button>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="flex flex-col gap-3 border-b border-gray-200 px-6 py-4 dark:border-gray-800 lg:flex-row lg:items-center lg:justify-between">
          <div className="inline-flex rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
            {SYSTEM_TABS.map((t) => (
              <button
                key={t.value || "all"}
                type="button"
                onClick={() => set({ system: t.value })}
                className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                  filters.system === t.value ? "bg-white text-gray-900 shadow-sm dark:bg-gray-700 dark:text-white" : "text-gray-600 hover:text-gray-900 dark:text-gray-400"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search code or description"
              className={`${selectClass} w-64`}
            />
            <select value={filters.status || ""} onChange={(e) => set({ status: e.target.value as AdminBillingCodeFilters["status"] })} className={selectClass}>
              <option value="">Active and ended</option>
              <option value="active">Active only</option>
              <option value="ended">Ended only</option>
            </select>
            <select
              value={filters.text || ""}
              onChange={(e) => set({ text: e.target.value as AdminBillingCodeFilters["text"] })}
              className={selectClass}
              aria-label="Description text"
            >
              <option value="">With or without text</option>
              <option value="with">With text</option>
              <option value="without">Without text</option>
            </select>
            <label className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={Boolean(filters.curated)} onChange={(e) => set({ curated: e.target.checked || undefined })} />
              Curated only
            </label>
            <label className="inline-flex items-center gap-1.5 text-sm text-gray-700 dark:text-gray-300">
              <input type="checkbox" checked={Boolean(filters.hidden)} onChange={(e) => set({ hidden: e.target.checked || undefined })} />
              Hidden only
            </label>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 dark:bg-gray-900/50">
              <tr>
                <th className={headerCell}>Code</th>
                <th className={headerCell}>Title</th>
                <th className={headerCell}>Chapter / section</th>
                <th className={headerCell}>Status</th>
                <th className={headerCell}>Flags</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {isLoading ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-500">Loading codes…</td>
                </tr>
              ) : codes.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-10 text-center text-sm text-gray-500">
                    No codes match. Import a source under Data Sources if the library is empty.
                  </td>
                </tr>
              ) : (
                codes.map((c) => (
                  <tr key={c.id} onClick={() => setSelected(c)} className="cursor-pointer transition-colors hover:bg-gray-50 dark:hover:bg-gray-900/30">
                    <td className="whitespace-nowrap px-6 py-3 text-sm">
                      <span className="font-mono font-semibold text-gray-900 dark:text-white">{c.code}</span>
                      <span className="ml-2 text-xs text-gray-500">{c.system}</span>
                    </td>
                    <td className="max-w-md px-6 py-3 text-sm text-gray-700 dark:text-gray-300">
                      <div className="truncate" title={c.description}>{c.shortTitle || c.description || <span className="italic text-gray-400">{c.system === "CPT" ? "no text (CPT wording not added yet)" : "no text"}</span>}</div>
                      {c.category && <div className="text-xs text-gray-500">{c.category}</div>}
                    </td>
                    <td className="max-w-xs truncate px-6 py-3 text-xs text-gray-500" title={c.section}>
                      {c.chapter ? `${c.chapter.key} · ` : ""}{c.sectionKey || c.section}
                    </td>
                    <td className="px-6 py-3 text-xs">
                      {c.status === "ended" ? (
                        <span className="rounded-full bg-amber-100 px-2 py-1 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">Ended{c.replacementCode ? ` → ${c.replacementCode}` : ""}</span>
                      ) : (
                        <span className="rounded-full bg-green-100 px-2 py-1 text-green-800 dark:bg-green-900/30 dark:text-green-300">Active</span>
                      )}
                    </td>
                    <td className="px-6 py-3 text-xs text-gray-500">
                      <span className="inline-flex items-center gap-2">
                        {c.featured && <Star className="h-3.5 w-3.5 text-amber-500" aria-label="Curated" />}
                        {c.hidden && <EyeOff className="h-3.5 w-3.5 text-gray-400" aria-label="Hidden" />}
                        {c.rvu && <span title="Medicare priced">${c.medicareNational ? c.medicareNational[2].toFixed(0) : "—"}</span>}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {meta && meta.totalPages > 1 && (
          <div className="border-t border-gray-200 px-6 py-3 dark:border-gray-800">
            <Pagination currentPage={filters.page || 1} totalPages={meta.totalPages} onPageChange={(p) => setFilters((f) => ({ ...f, page: p }))} />
          </div>
        )}
      </div>

      <CodeDrawer code={selected} cptMode={settings?.cptMode} canEdit={canEdit} onClose={() => setSelected(null)} />
      <SettingsDrawer open={settingsOpen} canEdit={canEdit} onClose={() => setSettingsOpen(false)} />
    </div>
  );
};

export default BillingCodesList;
