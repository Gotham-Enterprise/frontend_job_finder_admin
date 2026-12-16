"use client";

import React, { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, RefreshCw, Search } from "lucide-react";
import Button from "@/components/ui/button/Button";
import ErrorState from "@/components/common/ErrorState";
import { apiGet, apiPatch } from "@/services/api/apiUtils";
import { showToast } from "@/services/utils/toast";

type Tab = "tenants" | "landlords";
type VerifiedFilter = "" | "true" | "false";

interface RegistrationRow {
  userId: string;
  name: string;
  email: string;
  extra: string;
  status: string;
  verified: boolean;
  createdAt: string;
}

const PAGE_SIZE = 20;

const fetchRows = async (
  tab: Tab,
  search: string,
  verified: VerifiedFilter,
  page: number
): Promise<{ rows: RegistrationRow[]; totalPages: number; total: number }> => {
  const params = new URLSearchParams({ page: String(page), limit: String(PAGE_SIZE) });
  if (search) params.append("search", search);
  if (verified) params.append("emailVerified", verified);

  const res: any = await apiGet(
    `/api/admin/${tab === "tenants" ? "tenants" : "landlords"}?${params.toString()}`
  );

  const rows: RegistrationRow[] = (res.data ?? []).map((item: any) =>
    tab === "tenants"
      ? {
          userId: item.id,
          name: [item.firstName, item.lastName].filter(Boolean).join(" "),
          email: item.email,
          extra: `${item._count?.savedOfficeSpaces ?? 0} saved listings`,
          status: item.status,
          verified: Boolean(item.emailVerifiedAt),
          createdAt: item.user?.createdAt ?? item.createdAt,
        }
      : {
          userId: item.user?.id ?? item.userId,
          name:
            item.businessName ||
            [item.user?.firstName, item.user?.lastName].filter(Boolean).join(" "),
          email: item.user?.email ?? "",
          extra: `${item._count?.listings ?? 0} postings`,
          status: item.user?.status ?? "",
          verified: Boolean(item.user?.emailVerifiedAt),
          createdAt: item.user?.createdAt ?? item.createdAt,
        }
  );

  return {
    rows,
    totalPages: res.metaData?.totalPages ?? 1,
    total: res.metaData?.total ?? rows.length,
  };
};

const Registrations: React.FC = () => {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState<Tab>("tenants");
  const [verified, setVerified] = useState<VerifiedFilter>("false");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<Set<string>>(new Set());

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ["officeSpaceRegistrations", tab, search, verified, page],
    queryFn: () => fetchRows(tab, search, verified, page),
    staleTime: 0,
  });

  const approve = useMutation({
    mutationFn: (ids: string[]) =>
      ids.length === 1
        ? apiPatch(`/api/admin/users/${ids[0]}/approve-email-verification`)
        : apiPatch(`/api/admin/users/bulk-approve-email-verification`, { ids }),
    onSuccess: () => {
      showToast.success("Approved", "The account(s) are now verified.");
      setSelected(new Set());
      queryClient.invalidateQueries({ queryKey: ["officeSpaceRegistrations"] });
    },
    onError: (e: any) =>
      showToast.error(
        "Approval failed",
        e?.response?.data?.message || e?.message || "Could not approve."
      ),
  });

  const rows = data?.rows ?? [];
  const unverifiedOnPage = rows.filter((r) => !r.verified);

  const switchTab = (next: Tab) => {
    setTab(next);
    setPage(1);
    setSelected(new Set());
  };

  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  if (error) {
    return (
      <ErrorState
        message={`Error loading registrations: ${(error as Error).message}`}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex flex-wrap items-center gap-3 border-b border-gray-200 px-6 py-4 dark:border-gray-800">
        <div>
          <h2 className="text-base font-semibold text-gray-900 dark:text-gray-100">
            Registrations
          </h2>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {data?.total?.toLocaleString() ?? 0} accounts
          </p>
        </div>

        <div className="ml-4 flex gap-1 rounded-lg bg-gray-100 p-1 dark:bg-gray-800">
          {(["tenants", "landlords"] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => switchTab(t)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium ${
                tab === t
                  ? "bg-white text-primary shadow-sm dark:bg-gray-900"
                  : "text-gray-600 dark:text-gray-400"
              }`}
            >
              {t === "tenants" ? "Tenants" : "Property Owners"}
            </button>
          ))}
        </div>

        <div className="ml-auto flex flex-wrap items-center gap-2">
          <select
            value={verified}
            onChange={(e) => {
              setVerified(e.target.value as VerifiedFilter);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          >
            <option value="">All accounts</option>
            <option value="false">Not verified</option>
            <option value="true">Verified</option>
          </select>

          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
            <input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  setSearch(searchInput);
                  setPage(1);
                }
              }}
              placeholder="Search name or email"
              className="w-60 rounded-lg border border-gray-300 py-2 pl-9 pr-3 text-sm dark:border-gray-600 dark:bg-gray-800 dark:text-white"
            />
          </div>

          <Button variant="ghost" size="icon" onClick={() => refetch()} aria-label="Refresh">
            <RefreshCw className="h-4 w-4" />
          </Button>

          <Button
            disabled={selected.size === 0 || approve.isPending}
            onClick={() => approve.mutate(Array.from(selected))}
          >
            Approve selected ({selected.size})
          </Button>
        </div>
      </div>

      {isLoading ? (
        <div className="flex justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-primary" />
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-gray-500 dark:border-gray-800 dark:text-gray-400">
                <th className="w-10 px-4 py-3">
                  <input
                    type="checkbox"
                    aria-label="Select all unverified on page"
                    checked={
                      unverifiedOnPage.length > 0 &&
                      unverifiedOnPage.every((r) => selected.has(r.userId))
                    }
                    onChange={(e) =>
                      setSelected(
                        e.target.checked
                          ? new Set(unverifiedOnPage.map((r) => r.userId))
                          : new Set()
                      )
                    }
                  />
                </th>
                <th className="px-4 py-3 font-medium">Name</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Details</th>
                <th className="px-4 py-3 font-medium">Registered</th>
                <th className="px-4 py-3 font-medium">Verification</th>
                <th className="px-4 py-3 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
              {rows.map((r) => (
                <tr key={r.userId} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                  <td className="px-4 py-3">
                    {!r.verified && (
                      <input
                        type="checkbox"
                        aria-label={`Select ${r.email}`}
                        checked={selected.has(r.userId)}
                        onChange={() => toggle(r.userId)}
                      />
                    )}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900 dark:text-gray-100">
                    {r.name || "—"}
                  </td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{r.email}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">{r.extra}</td>
                  <td className="px-4 py-3 text-gray-600 dark:text-gray-400">
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString() : "—"}
                  </td>
                  <td className="px-4 py-3">
                    {r.verified ? (
                      <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                        <CheckCircle2 className="h-4 w-4" /> Verified
                      </span>
                    ) : (
                      <span className="rounded bg-amber-50 px-2 py-0.5 text-xs font-medium text-amber-700 dark:bg-amber-500/10 dark:text-amber-400">
                        Not verified
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {!r.verified && (
                      <Button
                        size="sm"
                        disabled={approve.isPending}
                        onClick={() => approve.mutate([r.userId])}
                      >
                        Approve
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
              {rows.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    No accounts found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {data && data.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 px-6 py-4 dark:border-gray-800">
          <p className="text-sm text-gray-500">
            Page {page} of {data.totalPages}
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={page >= data.totalPages}
              onClick={() => setPage(page + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default Registrations;
