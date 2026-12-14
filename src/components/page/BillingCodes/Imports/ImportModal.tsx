"use client";

import React, { useCallback, useMemo, useState } from "react";
import { useDropzone } from "react-dropzone";
import { AlertTriangle, CheckCircle2, FileArchive, Upload, UploadCloud, X } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { Modal } from "@/components/ui/modal";
import { usePreviewBillingImport, useStartBillingImport } from "@/services/hooks/useBillingCodes";
import type { BillingCodeImportPreview } from "@/services/types/billingCodes";
import { UPLOAD_RULES, formatBytes, type SourceGuide } from "./sources";

interface ImportModalProps {
  source: SourceGuide | null;
  onClose: () => void;
}

const Stat: React.FC<{ label: string; value: number | string; tone?: string }> = ({ label, value, tone }) => (
  <div className="rounded-xl border border-gray-200 bg-white px-4 py-3 dark:border-gray-800 dark:bg-white/[0.03]">
    <p className="text-xs font-medium uppercase tracking-wide text-gray-500 dark:text-gray-400">{label}</p>
    <p className={`text-lg font-semibold ${tone || "text-gray-900 dark:text-gray-100"}`}>
      {typeof value === "number" ? value.toLocaleString() : value}
    </p>
  </div>
);

/** Guess the release label from CMS file names so the admin rarely has to type it. */
function guessLabel(source: SourceGuide, files: File[]): string {
  const names = files.map((f) => f.name.toLowerCase());
  if (source.value === "ICD10CM") {
    const m = names.map((n) => n.match(/(?:april-1-)?(\d{4})/)).find(Boolean);
    const april = names.some((n) => n.includes("april"));
    return m ? `FY${m[1]}${april ? "-April" : ""}` : "";
  }
  if (source.value === "HCPCS") {
    const months: Record<string, string> = { january: "01", april: "04", july: "07", october: "10" };
    for (const n of names) {
      const m = n.match(/(january|april|july|october)-(\d{4})/);
      if (m) return `${m[2]}-${months[m[1]]}`;
      const m2 = n.match(/hcpc(\d{4})_(jan|apr|jul|oct)/);
      if (m2) return `${m2[1]}-${{ jan: "01", apr: "04", jul: "07", oct: "10" }[m2[2]]}`;
    }
    return "";
  }
  const m = names.map((n) => n.match(/(\d{4})/)).find(Boolean);
  return m ? m[1] : "";
}

const ImportModal: React.FC<ImportModalProps> = ({ source, onClose }) => {
  const [files, setFiles] = useState<File[]>([]);
  const [fileError, setFileError] = useState<string | null>(null);
  const [releaseLabel, setReleaseLabel] = useState("");
  const [effectiveFrom, setEffectiveFrom] = useState("");
  const [preview, setPreview] = useState<BillingCodeImportPreview | null>(null);
  const previewMutation = usePreviewBillingImport();
  const startMutation = useStartBillingImport();
  const isBusy = previewMutation.isPending || startMutation.isPending;

  const onDrop = useCallback(
    (accepted: File[]) => {
      setFileError(null);
      setPreview(null);
      const next = [...files, ...accepted].slice(0, UPLOAD_RULES.maxFiles);
      const tooBig = next.find((f) => f.size > UPLOAD_RULES.maxBytesPerFile);
      if (tooBig) {
        setFileError(
          `"${tooBig.name}" is ${formatBytes(tooBig.size)}. Each file must be ${formatBytes(UPLOAD_RULES.maxBytesPerFile)} or smaller.`
        );
        return;
      }
      setFiles(next);
      if (source && !releaseLabel) setReleaseLabel(guessLabel(source, next));
    },
    [files, releaseLabel, source]
  );

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    disabled: isBusy,
    multiple: true,
    maxFiles: UPLOAD_RULES.maxFiles,
    accept: {
      "application/zip": [".zip"],
      "application/x-zip-compressed": [".zip"],
      "text/csv": [".csv"],
      "text/plain": [".txt"],
      "application/xml": [".xml"],
      "text/xml": [".xml"],
    },
    onDropRejected: (rejections) =>
      setFileError(rejections[0]?.errors[0]?.message || "That file type is not accepted."),
  });

  const removeFile = (name: string) => {
    setFiles((prev) => prev.filter((f) => f.name !== name));
    setPreview(null);
  };

  const canSubmit = Boolean(source && files.length && releaseLabel.trim());
  const input = useMemo(
    () =>
      source
        ? {
            sourceType: source.value,
            releaseLabel: releaseLabel.trim(),
            effectiveFrom: effectiveFrom || undefined,
            files,
          }
        : null,
    [source, releaseLabel, effectiveFrom, files]
  );

  const runPreview = async () => {
    if (!input) return;
    const res = await previewMutation.mutateAsync(input);
    setPreview(res);
  };

  const runImport = async () => {
    if (!input) return;
    await startMutation.mutateAsync(input);
    onClose();
  };

  if (!source) return null;

  return (
    <Modal isOpen onClose={onClose} isFullscreen={false} className="mx-auto max-w-3xl rounded-2xl shadow-xl">
      <div className="flex max-h-[85vh] flex-col overflow-hidden rounded-2xl">
        <div className="shrink-0 px-6 pb-4 pr-16 pt-6 sm:px-8 sm:pt-8">
          <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Import {source.label}</h2>
          <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">
            Files: {source.files}. Nothing is written until you press Apply.
          </p>
        </div>

        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 pb-6 sm:px-8">
          <div
            {...getRootProps()}
            className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-8 text-center transition-colors ${
              isBusy
                ? "cursor-not-allowed border-gray-200 bg-gray-50 dark:border-gray-800"
                : isDragActive
                  ? "border-blue-500 bg-blue-50 dark:border-blue-500 dark:bg-blue-500/10"
                  : "border-gray-300 bg-gray-50 hover:border-blue-400 dark:border-gray-700 dark:bg-white/[0.03]"
            }`}
          >
            <input {...getInputProps()} />
            <UploadCloud className="mb-2 h-8 w-8 text-gray-400" />
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">
              {isDragActive ? "Drop the files here" : "Drag the CMS download here, or browse"}
            </p>
            <p className="mt-2 text-xs text-gray-400 dark:text-gray-500">
              {UPLOAD_RULES.extensions.join(", ")} · up to {UPLOAD_RULES.maxFiles} files ·{" "}
              {formatBytes(UPLOAD_RULES.maxBytesPerFile)} each · upload ZIPs without unzipping
            </p>
          </div>

          {fileError && (
            <p className="flex items-start gap-2 text-sm text-red-600 dark:text-red-400">
              <X className="mt-0.5 h-4 w-4 shrink-0" />
              {fileError}
            </p>
          )}

          {files.length > 0 && (
            <ul className="space-y-2">
              {files.map((f) => (
                <li
                  key={f.name}
                  className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-2 dark:border-gray-800 dark:bg-white/[0.03]"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <FileArchive className="h-5 w-5 shrink-0 text-gray-400" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium text-gray-800 dark:text-gray-200">
                        {f.name}
                      </span>
                      <span className="text-xs text-gray-500">{formatBytes(f.size)}</span>
                    </span>
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => removeFile(f.name)}
                    disabled={isBusy}
                    aria-label={`Remove ${f.name}`}
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block text-sm">
              <span className="font-medium text-gray-700 dark:text-gray-300">Release label</span>
              <input
                value={releaseLabel}
                onChange={(e) => setReleaseLabel(e.target.value)}
                placeholder={source.labelExample}
                disabled={isBusy}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              <span className="mt-1 block text-xs text-gray-500">{source.labelHint}</span>
            </label>
            <label className="block text-sm">
              <span className="font-medium text-gray-700 dark:text-gray-300">Effective from (optional)</span>
              <input
                type="date"
                value={effectiveFrom}
                onChange={(e) => setEffectiveFrom(e.target.value)}
                disabled={isBusy}
                className="mt-1 w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100"
              />
              <span className="mt-1 block text-xs text-gray-500">
                Date CMS says the release applies from. Used as the end date of codes that disappear.
              </span>
            </label>
          </div>

          {preview && (
            <div className="space-y-4 rounded-2xl border border-blue-200 bg-blue-50/60 p-4 dark:border-blue-500/30 dark:bg-blue-500/10">
              <p className="flex items-center gap-2 text-sm font-medium text-blue-900 dark:text-blue-200">
                <CheckCircle2 className="h-4 w-4" />
                Preview only. Found {preview.files.join(", ")}.
              </p>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <Stat label="Rows" value={preview.rows} />
                {preview.diff ? (
                  <>
                    <Stat label="New codes" value={preview.diff.newCodes} tone="text-green-600 dark:text-green-400" />
                    <Stat label="Existing" value={preview.diff.existingCodes} tone="text-blue-600 dark:text-blue-400" />
                    <Stat
                      label="Will be ended"
                      value={preview.diff.willEnd}
                      tone={preview.diff.willEnd > 0 ? "text-amber-600 dark:text-amber-400" : undefined}
                    />
                  </>
                ) : (
                  Object.entries(preview.stats)
                    .slice(0, 3)
                    .map(([k, v]) => <Stat key={k} label={k} value={v} />)
                )}
              </div>
              {preview.warnings.length > 0 && (
                <ul className="space-y-1">
                  {preview.warnings.map((w) => (
                    <li key={w} className="flex items-start gap-2 text-sm text-amber-800 dark:text-amber-300">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                      {w}
                    </li>
                  ))}
                </ul>
              )}
              {preview.sample.length > 0 && (
                <details className="text-sm">
                  <summary className="cursor-pointer text-gray-700 dark:text-gray-300">
                    Sample of {preview.sample.length} rows
                  </summary>
                  <div className="mt-2 max-h-56 overflow-auto rounded-lg border border-gray-200 bg-white dark:border-gray-800 dark:bg-gray-900">
                    <table className="w-full text-xs">
                      <tbody>
                        {preview.sample.map((row, i) => (
                          <tr key={i} className="border-b border-gray-100 last:border-0 dark:border-gray-800">
                            {Object.values(row).map((v, j) => (
                              <td key={j} className="px-3 py-1.5 text-gray-700 dark:text-gray-300">
                                {String(v ?? "")}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </details>
              )}
            </div>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center justify-end gap-2 border-t border-gray-200 bg-white px-6 py-4 dark:border-gray-800 dark:bg-gray-900 sm:px-8">
          <Button variant="outline" onClick={onClose} disabled={isBusy}>
            Cancel
          </Button>
          <Button variant="secondary" onClick={runPreview} disabled={!canSubmit || isBusy}>
            {previewMutation.isPending ? "Reading files…" : "Preview"}
          </Button>
          <span title={!preview ? "Run Preview first" : undefined}>
            <Button onClick={runImport} disabled={!canSubmit || !preview || isBusy}>
              <Upload className="h-4 w-4" />
              {startMutation.isPending ? "Starting…" : "Apply import"}
            </Button>
          </span>
        </div>
      </div>
    </Modal>
  );
};

export default ImportModal;
