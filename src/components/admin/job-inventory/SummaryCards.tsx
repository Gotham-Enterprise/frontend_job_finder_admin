"use client";

import type { JobInventory } from "@/types/job-inventory";

const pct = (part: number, total: number) => (total > 0 ? `${((part / total) * 100).toFixed(1)}% of active jobs` : "—");

interface CardProps {
  label: string;
  value: string;
  note: string;
  tone?: "default" | "alert";
}

function Card({ label, value, note, tone = "default" }: CardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm dark:border-gray-800 dark:bg-gray-900">
      <h3 className="text-sm font-medium text-gray-500 dark:text-gray-400">{label}</h3>
      <p
        className={`mt-2 text-3xl font-semibold ${
          tone === "alert" ? "text-red-600 dark:text-red-400" : "text-gray-900 dark:text-white"
        }`}
      >
        {value}
      </p>
      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{note}</p>
    </div>
  );
}

export default function SummaryCards({ inventory }: { inventory: JobInventory }) {
  const { totals, belowCount, threshold } = inventory;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
      <Card
        label="Total Active Jobs"
        value={totals.total.toLocaleString()}
        note="Published, not archived, not expired"
      />
      <Card label="Full-time" value={totals.fullTime.toLocaleString()} note={pct(totals.fullTime, totals.total)} />
      <Card label="Part-time" value={totals.partTime.toLocaleString()} note={pct(totals.partTime, totals.total)} />
      <Card
        label="Other"
        value={totals.other.toLocaleString()}
        note="Contract, per-diem, or no work type"
      />
      <Card
        label={`States Below ${threshold.toLocaleString()}`}
        value={belowCount.toLocaleString()}
        note={belowCount > 0 ? `Fewer than ${threshold.toLocaleString()} active jobs` : "Every state is at or above the threshold"}
        tone={belowCount > 0 ? "alert" : "default"}
      />
    </div>
  );
}
