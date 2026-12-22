// Dates in the Patient Referrals admin pages are MM-DD-YYYY, like the referral feature itself.

const pad = (value: number) => String(value).padStart(2, "0");

function toDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const dateOnly = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = dateOnly ? new Date(Number(dateOnly[1]), Number(dateOnly[2]) - 1, Number(dateOnly[3])) : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** "12-18-2026", or "Never" */
export function formatDate(value: string | null | undefined, empty = "Never"): string {
  const date = toDate(value);
  return date ? `${pad(date.getMonth() + 1)}-${pad(date.getDate())}-${date.getFullYear()}` : empty;
}

/** "12-18-2026, 10:45 AM", or "Never" */
export function formatDateTime(value: string | null | undefined, empty = "Never"): string {
  const date = toDate(value);
  if (!date) return empty;
  return `${formatDate(value)}, ${date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}`;
}

/** "Just now", "5 minutes ago", "3 days ago", or the date for anything older than 30 days. */
export function formatRelative(value: string | null | undefined, empty = "Never"): string {
  const date = toDate(value);
  if (!date) return empty;
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days <= 30) return `${days} day${days === 1 ? "" : "s"} ago`;
  return formatDate(value);
}

export const formatNumber = (value: number) => value.toLocaleString("en-US");

export const STATUS_LABELS: Record<string, string> = {
  pending: "Pending",
  viewed: "Viewed",
  accepted: "Accepted",
  declined: "Declined",
  cancelled: "Cancelled",
};

export const KIND_LABELS: Record<string, string> = {
  clinician: "Clinician",
  organization: "Employer",
};
