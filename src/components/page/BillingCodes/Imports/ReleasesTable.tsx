"use client";

import React, { useState } from "react";
import { AlertTriangle, CheckCircle, Clock, RefreshCw, XCircle } from "lucide-react";
import type { BillingCodeRelease } from "@/services/types/billingCodes";
import { formatDateTime, getSourceLabel } from "./sources";

const statusStyles: Record<BillingCodeRelease["status"], { cls: string; icon: React.ElementType }> = {
  PENDING: { cls: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300", icon: Clock },
  RUNNING: { cls: "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400", icon: RefreshCw },
  COMPLETED: { cls: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400", icon: CheckCircle },
  FAILED: { cls: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400", icon: XCircle },
};

export const StatusBadge: React.FC<{ status: BillingCodeRelease["status"] }> = ({ status }) => {
  const { cls, icon: Icon } = statusStyles[status] || statusStyles.PENDING;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium ${cls}`}>
      <Icon className={`h-3 w-3 ${status === "RUNNING" ? "animate-spin" : ""}`} />
      {status.charAt(0) + status.slice(1).toLowerCase()}
    </span>
  );
};

export const ProgressBar: React.FC<{ release: BillingCodeRelease }> = ({ release }) => {
  const total = release.totalRows || 0;
  const pct = total > 0 ? Math.min(100, Math.round((release.processedRows / total) * 100)) : 0;
  return (
    <div className="w-40">
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-gray-200 dark:bg-gray-700">
        <div className="h-full bg-blue-500 transition-all" style={{ width: `${total > 0 ? pct : 5}%` }} />
      </div>
      <div className="mt-1 text-xs text-gray-500 dark:text-gray-400">
        {total > 0 ? `${release.processedRows.toLocaleString()} / ${total.toLocaleString()} rows` : "Reading files…"}
      </div>
    </div>
  );
};

const headerCell = "px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500 dark:text-gray-400";

const ReleasesTable: React.FC<{ releases: BillingCodeRelease[] }> = ({ releases }) => {
  const [openId, setOpenId] = useState<string | null>(null);

  if (!releases.length) {
    return (
      <div className="py-12 text-center text-sm text-gray-500 dark:text-gray-400">
        No imports yet. Every upload is recorded here with its counts.
      </div>
    );
  }

  return (
    <div className="overflow-hidden overflow-x-auto rounded-lg border border-gray-200 dark:border-gray-800">
      <table className="w-full">
        <thead className="bg-gray-50 dark:bg-gray-900/50">
          <tr>
            <th className={headerCell}>When</th>
            <th className={headerCell}>Source</th>
            <th className={headerCell}>Release</th>
            <th className={headerCell}>Status</th>
            <th className={headerCell}>Results</th>
            <th className={headerCell}>By</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200 bg-white dark:divide-gray-800 dark:bg-transparent">
          {releases.map((r) => {
            const active = r.status === "PENDING" || r.status === "RUNNING";
            const hasErrors = r.errors?.length > 0 || Boolean(r.errorMessage);
            return (
              <React.Fragment key={r.id}>
                <tr className="transition-colors hover:bg-gray-50 dark:hover:bg-gray-900/30">
                  <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-600 dark:text-gray-400">{formatDateTime(r.createdAt)}</td>
                  <td className="px-6 py-4 text-sm font-medium text-gray-900 dark:text-white">{getSourceLabel(r.sourceType)}</td>
                  <td className="px-6 py-4 text-sm text-gray-700 dark:text-gray-300">
                    <div>{r.releaseLabel}</div>
                    <div className="max-w-xs truncate text-xs text-gray-500" title={r.fileNames.join(", ")}>
                      {r.fileNames.join(", ")}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={r.status} />
                    {active && <div className="mt-2"><ProgressBar release={r} /></div>}
                    {r.status === "FAILED" && r.errorMessage && (
                      <p className="mt-1 max-w-xs truncate text-xs text-red-600 dark:text-red-400" title={r.errorMessage}>
                        {r.errorMessage}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm">
                    {r.status === "COMPLETED" ? (
                      <>
                        <span className="text-green-600 dark:text-green-400">{r.createdCount.toLocaleString()} new</span>
                        {" · "}
                        <span className="text-blue-600 dark:text-blue-400">{r.updatedCount.toLocaleString()} updated</span>
                        {r.endedCount > 0 && (
                          <>
                            {" · "}
                            <span className="text-amber-600 dark:text-amber-400">{r.endedCount.toLocaleString()} ended</span>
                          </>
                        )}
                        {hasErrors && (
                          <button
                            type="button"
                            onClick={() => setOpenId(openId === r.id ? null : r.id)}
                            className="ml-2 inline-flex items-center gap-1 text-xs text-amber-700 underline-offset-2 hover:underline dark:text-amber-400"
                          >
                            <AlertTriangle className="h-3 w-3" />
                            {r.errors.length} note{r.errors.length === 1 ? "" : "s"}
                          </button>
                        )}
                      </>
                    ) : r.status === "FAILED" && r.errors.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => setOpenId(openId === r.id ? null : r.id)}
                        className="inline-flex items-center gap-1 text-xs text-red-700 underline-offset-2 hover:underline dark:text-red-400"
                      >
                        <AlertTriangle className="h-3 w-3" />
                        Show errors
                      </button>
                    ) : (
                      <span className="text-gray-400">—</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {r.triggeredByUser ? r.triggeredByUser.username || r.triggeredByUser.email : "System"}
                  </td>
                </tr>
                {openId === r.id && (
                  <tr className="bg-gray-50 dark:bg-gray-900/40">
                    <td colSpan={6} className="px-6 py-3">
                      <ul className="list-disc space-y-1 pl-5 text-xs text-gray-700 dark:text-gray-300">
                        {r.errorMessage && <li className="text-red-700 dark:text-red-400">{r.errorMessage}</li>}
                        {r.errors.map((e, i) => (
                          <li key={i}>{e}</li>
                        ))}
                      </ul>
                      {r.summary && (
                        <p className="mt-2 text-xs text-gray-500">
                          {Object.entries(r.summary)
                            .map(([k, v]) => `${k}: ${typeof v === "number" ? v.toLocaleString() : String(v)}`)
                            .join(" · ")}
                        </p>
                      )}
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};

export default ReleasesTable;
