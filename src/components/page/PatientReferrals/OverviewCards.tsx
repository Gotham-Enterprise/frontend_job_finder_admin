"use client";

import React, { useMemo } from "react";
import dynamic from "next/dynamic";
import { ApexOptions } from "apexcharts";
import ErrorState from "@/components/common/ErrorState";
import { usePatientReferralOverview } from "@/services/hooks/usePatientReferrals";
import { formatDate, formatNumber, STATUS_LABELS } from "./format";

const ReactApexChart = dynamic(() => import("react-apexcharts"), { ssr: false });

function Stat({ label, value, hint }: { label: string; value: number | string; hint?: string }) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
      <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      <p className="mt-2 text-2xl font-semibold text-gray-900 dark:text-white">
        {typeof value === "number" ? formatNumber(value) : value}
      </p>
      {hint && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{hint}</p>}
    </div>
  );
}

const OverviewCards: React.FC = () => {
  const { data, isLoading, error, refetch } = usePatientReferralOverview();

  const chart = useMemo(() => {
    const days = data?.referrals.perDay ?? [];
    const options: ApexOptions = {
      chart: { type: "bar", toolbar: { show: false }, fontFamily: "inherit" },
      colors: ["#006D36"],
      plotOptions: { bar: { borderRadius: 3, columnWidth: "60%" } },
      dataLabels: { enabled: false },
      xaxis: {
        categories: days.map((day) => formatDate(day.date).slice(0, 5)),
        labels: { rotate: -45, style: { fontSize: "10px" } },
        tickAmount: 10,
      },
      yaxis: { labels: { formatter: (value) => String(Math.round(value)) }, min: 0, forceNiceScale: true },
      tooltip: { x: { formatter: (_value, { dataPointIndex }) => formatDate(days[dataPointIndex]?.date) } },
      grid: { strokeDashArray: 4 },
    };
    return { options, series: [{ name: "Referrals", data: days.map((day) => day.count) }] };
  }, [data]);

  if (error) {
    return <ErrorState message={`Error loading the overview: ${(error as Error).message}`} onRetry={() => refetch()} />;
  }

  if (isLoading || !data) {
    return (
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="h-28 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />
        ))}
      </div>
    );
  }

  const { users, referrals } = data;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Stat label="Joined Patient Referrals" value={users.joined} hint={`${users.clinicians} clinicians, ${users.organizations} employers`} />
        <Stat label="Active today" value={users.activeToday} hint={`${users.active7} in 7 days, ${users.active30} in 30 days`} />
        <Stat label="New joins" value={users.newJoins30} hint={`${users.newJoins7} in the last 7 days`} />
        <Stat label="Listed in Discover" value={users.listedInDiscover} />
        <Stat label="Referrals sent" value={referrals.total} hint={`${referrals.last30Days} in the last 30 days`} />
        <Stat label="Patients registered" value={data.patients} hint={`${formatNumber(data.referredPatients)} more added from accepted referrals`} />
        <Stat label="Connections" value={data.connections.accepted} hint={`${data.connections.pending} pending`} />
        <Stat label="Invites sent" value={data.invites.sent} hint={`${data.invites.accepted} joined, ${formatNumber(data.messages)} messages sent`} />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl border border-gray-200 bg-white p-5 lg:col-span-2 dark:border-gray-800 dark:bg-white/[0.03]">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Referrals per day (last 30 days)</h3>
          <ReactApexChart options={chart.options} series={chart.series} type="bar" height={240} />
        </div>
        <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
          <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Referrals by status</h3>
          <ul className="mt-4 space-y-3">
            {Object.entries(referrals.byStatus).map(([status, count]) => {
              const share = referrals.total ? Math.round((count / referrals.total) * 100) : 0;
              return (
                <li key={status}>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600 dark:text-gray-300">{STATUS_LABELS[status] ?? status}</span>
                    <span className="font-medium text-gray-900 dark:text-white">
                      {formatNumber(count)} <span className="text-xs text-gray-400">({share}%)</span>
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-gray-100 dark:bg-gray-800">
                    <div className="h-1.5 rounded-full bg-brand-500" style={{ width: `${share}%` }} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default OverviewCards;
