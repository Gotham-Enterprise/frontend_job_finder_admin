"use client";

import React, { useRef, useState } from "react";
import { Loader2, Users } from "lucide-react";
import { useCampaignCustomers, useCustomersSummary, useSentByDay } from "@/services/hooks/useCampaignCustomers";

const PAGE_SIZE = 25;
const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300",
  PAID: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300",
  CANCELLING: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300",
  CANCELLED: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  PAYMENT_FAILED: "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300",
  CHECKOUT_PENDING: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300",
  NOT_PAID: "bg-indigo-100 text-indigo-800 dark:bg-indigo-900/30 dark:text-indigo-300",
};
const field = "rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-primary dark:border-gray-700 dark:bg-gray-800 dark:text-white";
const date = (value: string | null) => (value ? new Date(value).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "–");
const num = (value: number) => value.toLocaleString("en-US");

export default function CampaignCustomers() {
  const [type, setType] = useState("");
  const [status, setStatus] = useState("");
  const [search, setSearch] = useState("");
  const [searchInput, setSearchInput] = useState("");
  const [page, setPage] = useState(1);
  const range = 30; // the "Sent" card covers the last 30 days
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { data: summary } = useCustomersSummary();
  const { data, isLoading, isFetching } = useCampaignCustomers({ type, status, search, page, limit: PAGE_SIZE });
  const { data: sent } = useSentByDay(range);
  const stats = summary?.summary;
  const labels = summary?.statuses ?? {};
  const pages = Math.max(Math.ceil((data?.total ?? 0) / PAGE_SIZE), 1);

  const onSearch = (value: string) => {
    setSearchInput(value);
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      setSearch(value.trim());
      setPage(1);
    }, 300);
  };

  const cards = stats
    ? [
        { label: "Registrations", value: num(stats.registrations.total), note: `${num(stats.registrations.selfServe)} self-serve · ${num(stats.registrations.customPackage)} custom package` },
        { label: "Last 7 / 30 Days", value: `${stats.registrations.lastSevenDays} / ${stats.registrations.lastThirtyDays}`, note: "New registrations" },
        { label: "Paid Subscriptions", value: num(stats.paid.total), note: `${num(stats.paid.selfServe)} self-serve · ${num(stats.paid.customPackage)} custom package` },
        { label: "Active Now", value: num(stats.byStatus.ACTIVE ?? 0), note: `${num((stats.byStatus.CANCELLING ?? 0) + (stats.byStatus.PAYMENT_FAILED ?? 0))} cancelling or failing` },
        { label: `Sent, Last ${range} Days`, value: sent ? `${num(sent.totals.emails)} / ${num(sent.totals.sms)}` : "–", note: "Emails / SMS" },
      ]
    : [];

  return (
    <div className="w-full max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="border-b border-gray-200 p-6 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <Users className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Campaign Customers</h1>
        </div>
        <p className="mt-2 text-gray-600 dark:text-gray-400">Everyone on a self-serve plan or a custom package, where they are, and how many messages were sent.</p>
      </div>

      <div className="space-y-6 p-6">
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
          {cards.map((card) => (
            <div key={card.label} className="rounded-xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-gray-900">
              <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{card.label}</p>
              <p className="mt-1 text-2xl font-bold text-gray-900 dark:text-white">{card.value}</p>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{card.note}</p>
            </div>
          ))}
        </div>

        {/* Customers */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3">
            <input value={searchInput} onChange={(e) => onSearch(e.target.value)} placeholder="Search name, email or company" className={`${field} w-64`} />
            <select value={type} onChange={(e) => { setType(e.target.value); setPage(1); }} className={field}>
              <option value="">All Types</option>
              <option value="SELF_SERVE">Self-Serve</option>
              <option value="SALES">Custom Package</option>
            </select>
            <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={field}>
              <option value="">All Statuses</option>
              {Object.entries(labels).map(([key, label]) => (
                <option key={key} value={key}>{label}</option>
              ))}
            </select>
            {isFetching && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
          </div>
          <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
            <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-800">
              <thead className="bg-gray-50 dark:bg-gray-900">
                <tr>
                  {["Customer", "Type", "Status", "Registered", "Date of Paid Subscription", "Date of Activity", "Last Activity", "Renews", "Emails Sent", "SMS Sent"].map((h) => (
                    <th key={h} className="whitespace-nowrap px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-500">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {isLoading && <tr><td colSpan={10} className="px-4 py-8 text-center text-sm text-gray-500">Loading…</td></tr>}
                {!isLoading && data?.customers.length === 0 && <tr><td colSpan={10} className="px-4 py-8 text-center text-sm text-gray-500">No customers match.</td></tr>}
                {data?.customers.map((c) => (
                  <tr key={c.id}>
                    <td className="px-4 py-3 text-sm">
                      <div className="font-medium text-gray-900 dark:text-white">{c.name}</div>
                      <div className="text-xs text-gray-500">{c.email}</div>
                      <div className="text-xs text-gray-500">{c.companyName}</div>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                      {c.typeLabel}
                      {c.plan && <div className="text-xs text-gray-500">{c.plan}</div>}
                    </td>
                    <td className="whitespace-nowrap px-4 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${STATUS_STYLES[c.status] ?? STATUS_STYLES.NOT_PAID}`}>{c.statusLabel}</span>
                    </td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{date(c.registeredAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{date(c.paidAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{date(c.activatedAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{date(c.lastActivityAt)}</td>
                    <td className="whitespace-nowrap px-4 py-3 text-sm text-gray-700 dark:text-gray-300">
                      {c.cancelAt && c.status === "CANCELLING" ? <span className="text-amber-700">Ends {date(c.cancelAt)}</span> : date(c.renewsAt)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{num(c.emailsSent)}</td>
                    <td className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300">{num(c.smsSent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex items-center justify-between text-sm text-gray-600 dark:text-gray-400">
            <span>{num(data?.total ?? 0)} customer{data?.total === 1 ? "" : "s"}</span>
            <div className="flex items-center gap-2">
              <button className={field} disabled={page <= 1} onClick={() => setPage(page - 1)}>Previous</button>
              <span>Page {page} of {pages}</span>
              <button className={field} disabled={page >= pages} onClick={() => setPage(page + 1)}>Next</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
