"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, RefreshCw, Search } from "lucide-react";
import Button from "@/components/ui/button/Button";
import ErrorState from "@/components/common/ErrorState";
import { usePatientReferralUsers } from "@/services/hooks/usePatientReferrals";
import { ActivityFilter, PatientReferralUserFilters, UserSort, WorkspaceKind } from "@/services/types/patientReferrals";
import { formatDate, formatDateTime, formatNumber, formatRelative, KIND_LABELS } from "./format";

const DEFAULT_FILTERS: PatientReferralUserFilters = { page: 1, limit: 20, sortBy: "lastActiveAt", sortOrder: "desc" };

const SELECT_CLASS =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 dark:border-gray-600 dark:bg-gray-800 dark:text-white";

const ACTIVITY_OPTIONS: { value: "" | ActivityFilter; label: string }[] = [
  { value: "", label: "Any activity" },
  { value: "today", label: "Active today" },
  { value: "7d", label: "Active in 7 days" },
  { value: "30d", label: "Active in 30 days" },
  { value: "inactive30", label: "Inactive 30+ days" },
];

function SortHeader({
  label,
  sort,
  filters,
  onSort,
  align = "left",
}: {
  label: string;
  sort: UserSort;
  filters: PatientReferralUserFilters;
  onSort: (sort: UserSort) => void;
  align?: "left" | "right";
}) {
  const active = filters.sortBy === sort;
  const Icon = filters.sortOrder === "asc" ? ArrowUp : ArrowDown;
  return (
    <th className={`whitespace-nowrap px-4 py-3 font-medium ${align === "right" ? "text-right" : "text-left"}`}>
      <button
        type="button"
        onClick={() => onSort(sort)}
        className={`inline-flex items-center gap-1 uppercase tracking-wide hover:text-gray-900 dark:hover:text-white ${active ? "text-gray-900 dark:text-white" : ""}`}
      >
        {label}
        {active && <Icon className="h-3.5 w-3.5" />}
      </button>
    </th>
  );
}

const UsersTable: React.FC = () => {
  const router = useRouter();
  const [filters, setFilters] = useState<PatientReferralUserFilters>(DEFAULT_FILTERS);
  const [searchInput, setSearchInput] = useState("");
  const { data, isLoading, isFetching, error, refetch } = usePatientReferralUsers(filters);

  const applyFilter = (patch: Partial<PatientReferralUserFilters>) => setFilters((prev) => ({ ...prev, page: 1, ...patch }));
  const onSort = (sortBy: UserSort) =>
    applyFilter({
      sortBy,
      sortOrder: filters.sortBy === sortBy && filters.sortOrder === "desc" ? "asc" : sortBy === "name" ? "asc" : "desc",
    });

  if (error) {
    return <ErrorState message={`Error loading users: ${(error as Error).message}`} onRetry={() => refetch()} />;
  }

  const users = data?.data ?? [];
  const meta = data?.metaData;

  return (
    <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 px-6 py-4 dark:border-gray-800">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">Users</h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">{formatNumber(meta?.totalCount ?? 0)} joined Patient Referrals</p>
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <form
            className="relative"
            onSubmit={(e) => {
              e.preventDefault();
              applyFilter({ search: searchInput.trim() || undefined });
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name or email"
              aria-label="Search name or email"
              className="w-60 rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </form>

          <select
            aria-label="Activity"
            className={SELECT_CLASS}
            value={filters.activity ?? ""}
            onChange={(e) => applyFilter({ activity: (e.target.value || undefined) as ActivityFilter | undefined })}
          >
            {ACTIVITY_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>

          <select
            aria-label="Account type"
            className={SELECT_CLASS}
            value={filters.kind ?? ""}
            onChange={(e) => applyFilter({ kind: (e.target.value || undefined) as WorkspaceKind | undefined })}
          >
            <option value="">All accounts</option>
            <option value="clinician">Clinicians</option>
            <option value="organization">Employers</option>
          </select>

          <select
            aria-label="Discover listing"
            className={SELECT_CLASS}
            value={filters.listed ?? ""}
            onChange={(e) => applyFilter({ listed: (e.target.value || undefined) as "true" | "false" | undefined })}
          >
            <option value="">Listed or not</option>
            <option value="true">Listed in Discover</option>
            <option value="false">Not listed</option>
          </select>

          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setSearchInput("");
              setFilters(DEFAULT_FILTERS);
            }}
          >
            Reset
          </Button>
          <Button variant="ghost" size="icon" onClick={() => refetch()} aria-label="Refresh">
            <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
          </Button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full min-w-[1100px] text-sm">
          <thead className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800 dark:text-gray-400">
            <tr>
              <SortHeader label="User" sort="name" filters={filters} onSort={onSort} />
              <th className="px-4 py-3 text-left font-medium">Type</th>
              <SortHeader label="Joined" sort="joinedAt" filters={filters} onSort={onSort} />
              <SortHeader label="Last activity" sort="lastActiveAt" filters={filters} onSort={onSort} />
              <th className="whitespace-nowrap px-4 py-3 text-left font-medium">Last login</th>
              <SortHeader label="Sent" sort="referralsSent" filters={filters} onSort={onSort} align="right" />
              <SortHeader label="Received" sort="referralsReceived" filters={filters} onSort={onSort} align="right" />
              <SortHeader label="Patients" sort="patients" filters={filters} onSort={onSort} align="right" />
              <th className="whitespace-nowrap px-4 py-3 text-right font-medium" title="Patients added by accepting a referral">
                Referred in
              </th>
              <th className="px-4 py-3 text-right font-medium">Messages</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
            {isLoading ? (
              <tr>
                <td colSpan={10} className="py-16 text-center">
                  <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-brand-500" />
                </td>
              </tr>
            ) : users.length === 0 ? (
              <tr>
                <td colSpan={10} className="py-16 text-center text-gray-500 dark:text-gray-400">
                  No users match these filters.
                </td>
              </tr>
            ) : (
              users.map((user) => (
                <tr
                  key={user.id}
                  onClick={() => router.push(`/admin/patient-referrals/${user.id}`)}
                  className="cursor-pointer hover:bg-gray-50 dark:hover:bg-white/[0.02]"
                >
                  <td className="px-4 py-3">
                    <p className="font-medium text-gray-900 dark:text-white">{user.name}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{user.email}</p>
                    {user.accountStatus !== "active" && (
                      <span className="mt-1 inline-block rounded bg-red-50 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-red-600 dark:bg-red-500/10 dark:text-red-400">
                        {user.accountStatus}
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <p className="text-gray-700 dark:text-gray-300">{KIND_LABELS[user.kind]}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{user.specialty || user.occupation || user.organization}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300">{formatDate(user.joinedAt)}</td>
                  <td className="whitespace-nowrap px-4 py-3" title={formatDateTime(user.lastActiveAt)}>
                    <p className="text-gray-700 dark:text-gray-300">{formatRelative(user.lastActiveAt)}</p>
                    <p className="text-xs text-gray-500 dark:text-gray-400">{formatDate(user.lastActiveAt, "")}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-gray-700 dark:text-gray-300" title={formatDateTime(user.lastLoginAt)}>
                    {formatRelative(user.lastLoginAt)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">{formatNumber(user.counts.referralsSent)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">{formatNumber(user.counts.referralsReceived)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">{formatNumber(user.counts.patients)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">{formatNumber(user.counts.referredPatients)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-gray-700 dark:text-gray-300">{formatNumber(user.counts.messagesSent)}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {meta && meta.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 px-6 py-3 text-sm text-gray-500 dark:border-gray-800 dark:text-gray-400">
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!meta.hasPreviousPage}
              onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) - 1 }))}
            >
              <ChevronLeft className="h-4 w-4" /> Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!meta.hasNextPage}
              onClick={() => setFilters((prev) => ({ ...prev, page: (prev.page ?? 1) + 1 }))}
            >
              Next <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default UsersTable;
