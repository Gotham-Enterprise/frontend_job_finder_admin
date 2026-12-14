"use client";

import React, { useEffect, useRef, useState } from "react";
import { CalendarClock, ExternalLink, Upload } from "lucide-react";
import Button from "@/components/ui/button/Button";
import Pagination from "@/components/tables/Pagination";
import { useBillingCodesPermissions } from "@/hooks/useBillingCodesPermissions";
import {
  useActiveBillingReleases,
  useBillingReleases,
  useInvalidateOnReleaseFinish,
  useLatestBillingReleases,
} from "@/services/hooks/useBillingCodes";
import type { BillingCodeRelease, BillingCodeSourceType } from "@/services/types/billingCodes";
import ImportModal from "./ImportModal";
import ReleasesTable, { ProgressBar, StatusBadge } from "./ReleasesTable";
import { SOURCE_GUIDES, formatDate, formatDateTime, type SourceGuide } from "./sources";

const SourceCard: React.FC<{
  guide: SourceGuide;
  latest?: BillingCodeRelease;
  active?: BillingCodeRelease;
  canImport: boolean;
  onImport: () => void;
}> = ({ guide, latest, active, canImport, onImport }) => (
  <div className="flex flex-col rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
    <div className="flex items-start justify-between gap-3">
      <div>
        <h3 className="text-base font-semibold text-gray-900 dark:text-white">{guide.label}</h3>
        <p className="text-xs text-gray-500 dark:text-gray-400">{guide.short}</p>
      </div>
      {guide.paused ? (
        <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-medium text-amber-800 dark:bg-amber-900/30 dark:text-amber-300">
          Paused
        </span>
      ) : active ? (
        <StatusBadge status={active.status} />
      ) : latest ? (
        <StatusBadge status="COMPLETED" />
      ) : null}
    </div>

    <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
      <dt className="text-gray-500 dark:text-gray-400">Current release</dt>
      <dd className="font-medium text-gray-900 dark:text-gray-100">
        {latest ? latest.releaseLabel : "Not imported yet"}
      </dd>
      <dt className="text-gray-500 dark:text-gray-400">Effective from</dt>
      <dd className="text-gray-700 dark:text-gray-300">{formatDate(latest?.effectiveFrom)}</dd>
      <dt className="text-gray-500 dark:text-gray-400">Imported</dt>
      <dd className="text-gray-700 dark:text-gray-300">
        {latest
          ? `${formatDateTime(latest.finishedAt)}${latest.triggeredByUser ? ` by ${latest.triggeredByUser.username || latest.triggeredByUser.email}` : ""}`
          : "—"}
      </dd>
      <dt className="text-gray-500 dark:text-gray-400">Rows</dt>
      <dd className="text-gray-700 dark:text-gray-300">{latest ? latest.totalRows.toLocaleString() : "—"}</dd>
    </dl>

    {active && (
      <div className="mt-4 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 dark:border-blue-500/30 dark:bg-blue-500/10">
        <p className="text-xs font-medium text-blue-900 dark:text-blue-200">Importing {active.releaseLabel}…</p>
        <div className="mt-1">
          <ProgressBar release={active} />
        </div>
      </div>
    )}

    <div className="mt-4 space-y-2 rounded-xl bg-gray-50 p-3 text-xs text-gray-600 dark:bg-gray-900/40 dark:text-gray-400">
      <p>
        <span className="font-medium text-gray-800 dark:text-gray-200">Download:</span>{" "}
        <a
          href={guide.downloadUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-blue-600 hover:underline dark:text-blue-400"
        >
          {guide.downloadLabel}
          <ExternalLink className="h-3 w-3" />
        </a>
      </p>
      <p>
        <span className="font-medium text-gray-800 dark:text-gray-200">Files:</span> {guide.files}
      </p>
      <p className="flex items-center gap-1">
        <CalendarClock className="h-3.5 w-3.5" />
        {guide.schedule}
      </p>
      <ul className="list-disc space-y-1 pl-4">
        {guide.instructions.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>

    <div className="mt-auto pt-4">
      {guide.paused ? (
        <>
          <Button disabled className="w-full">
            <Upload className="h-4 w-4" />
            Import paused
          </Button>
          <p className="mt-2 text-xs text-amber-700 dark:text-amber-400">{guide.paused}</p>
        </>
      ) : (
        <>
          <Button onClick={onImport} disabled={!canImport || Boolean(active)} className="w-full">
            <Upload className="h-4 w-4" />
            {active ? "Import in progress…" : latest ? "Import new release" : "Import first release"}
          </Button>
          {!canImport && (
            <p className="mt-2 text-xs text-gray-400">You need the Billing Codes add or edit permission to import.</p>
          )}
        </>
      )}
    </div>
  </div>
);

const BillingCodeDataSources: React.FC = () => {
  const { canCreate, canUpdate } = useBillingCodesPermissions();
  const canImport = canCreate || canUpdate;
  const [importSource, setImportSource] = useState<SourceGuide | null>(null);
  const [page, setPage] = useState(1);
  const [sourceFilter, setSourceFilter] = useState<BillingCodeSourceType | "">("");

  const { data: active = [] } = useActiveBillingReleases();
  const { data: latest = {} } = useLatestBillingReleases();
  const { data: history, isLoading } = useBillingReleases({ page, limit: 10, sourceType: sourceFilter || undefined });
  const invalidateAll = useInvalidateOnReleaseFinish();

  // When a run leaves the active set, the latest-release cards, the history and
  // the public-facing code lists all changed.
  const previousActive = useRef<Set<string>>(new Set());
  useEffect(() => {
    const ids = new Set(active.map((r) => r.id));
    const finished = [...previousActive.current].some((id) => !ids.has(id));
    previousActive.current = ids;
    if (finished) invalidateAll();
  }, [active, invalidateAll]);

  const activeBySource = Object.fromEntries(active.map((r) => [r.sourceType, r])) as Partial<
    Record<string, BillingCodeRelease>
  >;
  const releases = history?.data || [];
  const totalPages = history?.metaData?.totalPages || 1;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold text-gray-900 dark:text-white">Billing Codes — Data Sources</h1>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
          Upload the CMS files as downloaded. Every upload previews first; codes missing from a newer release are marked
          ended, never deleted.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        {SOURCE_GUIDES.map((guide) => (
          <SourceCard
            key={guide.value}
            guide={guide}
            latest={latest[guide.value]}
            active={activeBySource[guide.value]}
            canImport={canImport}
            onImport={() => setImportSource(guide)}
          />
        ))}
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Import history</h2>
          <label className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            Source
            <select
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value as BillingCodeSourceType | "");
                setPage(1);
              }}
              className="rounded-md border border-gray-200 bg-white px-3 py-1.5 text-sm text-gray-700 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-300"
            >
              <option value="">All sources</option>
              {SOURCE_GUIDES.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {isLoading ? (
          <div className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">Loading imports…</div>
        ) : (
          <ReleasesTable releases={releases} />
        )}
        {totalPages > 1 && <Pagination currentPage={page} totalPages={totalPages} onPageChange={setPage} />}
      </div>

      {/* Mounted only while open and keyed by source, so every open starts with no files, label or preview. */}
      {importSource && (
        <ImportModal key={importSource.value} source={importSource} onClose={() => setImportSource(null)} />
      )}
    </div>
  );
};

export default BillingCodeDataSources;
