export type BillingCodeSourceType = "ICD10CM" | "HCPCS" | "PFS";
export type BillingCodeSystem = "CPT" | "HCPCS" | "ICD10CM";
export type BillingCodeReleaseStatus = "PENDING" | "RUNNING" | "COMPLETED" | "FAILED";
export type CptMode = "HIDDEN" | "IN_HOUSE" | "AMA";

export interface PaginationMetaData {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
  hasNextPage?: boolean;
  hasPreviousPage?: boolean;
}

export interface BillingCodeRelease {
  id: string;
  sourceType: BillingCodeSourceType | "AMA";
  releaseLabel: string;
  effectiveFrom: string | null;
  status: BillingCodeReleaseStatus;
  fileNames: string[];
  fileSha256: string | null;
  fileBytes: number;
  totalRows: number;
  processedRows: number;
  createdCount: number;
  updatedCount: number;
  endedCount: number;
  skippedCount: number;
  errors: string[];
  errorMessage: string | null;
  summary: Record<string, unknown> | null;
  triggeredByUser: { id: string; email: string; username: string } | null;
  startedAt: string | null;
  finishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface BillingCodeImportPreview {
  sourceType: BillingCodeSourceType;
  files: string[];
  rows: number;
  stats: Record<string, number>;
  warnings: string[];
  /** null for the fee schedule, which has no code-level diff */
  diff: { newCodes: number; existingCodes: number; willEnd: number } | null;
  sample: Array<Record<string, string | number | null>>;
}

export interface BillingCodeImportInput {
  sourceType: BillingCodeSourceType;
  releaseLabel: string;
  effectiveFrom?: string;
  files: File[];
  dryRun?: boolean;
}

export interface BillingCodeBrief {
  id: string;
  code: string;
  system: BillingCodeSystem;
  title: string;
}

export interface AdminBillingCode {
  /** `${system}:${code}` */
  id: string;
  /** Database id, used for PATCH */
  dbId: string;
  code: string;
  system: BillingCodeSystem;
  typeLabel: string;
  isModifier: boolean;
  isBillable: boolean;
  isHeader: boolean;
  hidden: boolean;
  shortTitle: string;
  description: string;
  descriptionSource: string;
  descriptions: Array<{ source: string; kind: string; text: string }>;
  chapter: { key: string; title: string } | null;
  section: string;
  sectionKey: string | null;
  parentCode: string | null;
  category: string | null;
  specialties: string[];
  professions: string[];
  timeMinutes: string | null;
  tags: string[];
  notes: string[];
  relatedCodes: string[];
  featured: boolean;
  status: "active" | "ended";
  endedAt: string | null;
  replacementCode: string | null;
  rateSource: string;
  rateStatus: string | null;
  rvu?: { work: number; peNonFacility: number; mp: number; total: number };
  medicareNational?: [number, number, number];
  icdNotes?: Record<string, string[]>;
  related?: BillingCodeBrief[];
  children?: BillingCodeBrief[];
}

export interface AdminBillingCodeFilters {
  system?: BillingCodeSystem | "";
  q?: string;
  status?: "active" | "ended" | "";
  hidden?: boolean;
  curated?: boolean;
  /** with = has any description; without = bare code numbers (e.g. CPT from the fee schedule) */
  text?: "with" | "without" | "";
  page?: number;
  limit?: number;
}

export interface BillingCodeCurationInput {
  hidden?: boolean;
  shortTitle?: string | null;
  category?: string | null;
  specialties?: string[];
  professions?: string[];
  timeMinutes?: string | null;
  tags?: string[];
  notes?: string[];
  relatedCodes?: string[];
  featured?: boolean;
  /** CPT only: our own plain-language wording, shown when cptMode is IN_HOUSE */
  inHouseDescription?: string | null;
}

export interface BillingCodeSettings {
  id: string;
  cptMode: CptMode;
  visibleSystems: BillingCodeSystem[];
  disclaimer: string | null;
  updatedAt: string;
}

export interface BillingCodeSettingsInput {
  cptMode?: CptMode;
  visibleSystems?: BillingCodeSystem[];
  disclaimer?: string | null;
}
