import type { BillingCodeSourceType } from "@/services/types/billingCodes";

export interface SourceGuide {
  value: BillingCodeSourceType;
  label: string;
  short: string;
  downloadUrl: string;
  downloadLabel: string;
  files: string;
  schedule: string;
  labelExample: string;
  labelHint: string;
  instructions: string[];
}

/**
 * Per-source how-to shown on each Data Sources card. The CMS pages list dozens
 * of files per year, so the exact file names and cadence live here, next to the
 * Import button, not in a wiki.
 */
export const SOURCE_GUIDES: SourceGuide[] = [
  {
    value: "ICD10CM",
    label: "ICD-10-CM",
    short: "Diagnosis codes",
    downloadUrl: "https://www.cms.gov/medicare/coding-billing/icd-10-codes",
    downloadLabel: "CMS ICD-10 codes page",
    files: '"Code Descriptions in Tabular Order (ZIP)" and "Code Tables, Tabular and Index (ZIP)"',
    schedule: "New fiscal year on 1 October, update on 1 April",
    labelExample: "FY2027",
    labelHint: "FY2027 for the October release, FY2027-April for the April update",
    instructions: [
      "Open the current fiscal year section and download both ZIPs.",
      "Upload them together, without unzipping.",
      "One ZIP alone still imports, with a warning: descriptions only gives codes without chapters and notes; tables only misses 7th-character codes and short titles.",
    ],
  },
  {
    value: "HCPCS",
    label: "HCPCS Level II",
    short: "Supplies, services, Medicaid codes",
    downloadUrl: "https://www.cms.gov/medicare/coding-billing/healthcare-common-procedure-system/quarterly-update",
    downloadLabel: "CMS HCPCS quarterly update",
    files: 'Newest "Alpha-Numeric HCPCS File (ZIP)"',
    schedule: "January, April, July, October",
    labelExample: "2027-01",
    labelHint: "Year and month of the quarterly file, e.g. 2027-01, 2027-04",
    instructions: [
      "Download the quarterly ZIP and upload it as is.",
      "Codes missing from the new file are marked ended, never deleted.",
      "This file is Level II only. It never contains CPT, which is AMA copyright.",
    ],
  },
  {
    value: "PFS",
    label: "Medicare fee schedule",
    short: "RVUs and Medicare amounts",
    downloadUrl: "https://pfs.data.cms.gov",
    downloadLabel: "pfs.data.cms.gov data downloads",
    files: "Two CSVs for the same year: indicators and localities",
    schedule: "Yearly in January, occasional mid-year correction",
    labelExample: "2026",
    labelHint: "The fee schedule year, e.g. 2026",
    instructions: [
      "Upload both CSVs together, or one ZIP holding both.",
      "The import refuses two files from different years.",
      "CPT descriptor text is never read from this file; only code numbers, RVUs and the conversion factor.",
    ],
  },
];

export const getSourceGuide = (value: string) => SOURCE_GUIDES.find((s) => s.value === value);
export const getSourceLabel = (value: string) => getSourceGuide(value)?.label || value;

export const UPLOAD_RULES = {
  extensions: [".zip", ".csv", ".txt", ".xml"],
  maxFiles: 4,
  maxBytesPerFile: 80 * 1024 * 1024,
};

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export const formatDateTime = (value: string | null | undefined) =>
  value
    ? new Date(value).toLocaleString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "—";

export const formatDate = (value: string | null | undefined) =>
  value ? new Date(value).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }) : "—";
