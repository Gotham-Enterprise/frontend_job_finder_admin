"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import Button from "@/components/ui/button/Button";
import ErrorState from "@/components/common/ErrorState";
import { usePatientReferralTimeline, usePatientReferralUser } from "@/services/hooks/usePatientReferrals";
import { ReferralStatusCounts, TimelineEvent } from "@/services/types/patientReferrals";
import { formatDate, formatDateTime, formatNumber, formatRelative, KIND_LABELS, STATUS_LABELS } from "./format";

const CARD = "rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]";

function Row({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-2 text-sm">
      <dt className="text-gray-500 dark:text-gray-400">{label}</dt>
      <dd className="text-right font-medium text-gray-900 dark:text-white">{value ?? "Not set"}</dd>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className={CARD}>
      <h2 className="mb-2 text-sm font-semibold text-gray-900 dark:text-white">{title}</h2>
      <dl className="divide-y divide-gray-100 dark:divide-gray-800">{children}</dl>
    </section>
  );
}

function StatusBreakdown({ counts }: { counts: ReferralStatusCounts & { total: number } }) {
  const parts = (Object.keys(STATUS_LABELS) as (keyof ReferralStatusCounts)[])
    .filter((status) => counts[status] > 0)
    .map((status) => `${counts[status]} ${STATUS_LABELS[status].toLowerCase()}`);
  return (
    <span>
      {formatNumber(counts.total)}
      {parts.length > 0 && <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">{parts.join(", ")}</span>}
    </span>
  );
}

// What each timeline entry says. Referral numbers are shown; patient details never are.
function describe(event: TimelineEvent): string {
  const status = event.status ? STATUS_LABELS[event.status] ?? event.status : null;
  switch (event.type) {
    case "joined":
      return "Joined Patient Referrals";
    case "referral_sent":
      return `Sent referral ${event.reference}${status ? ` (now ${status.toLowerCase()})` : ""}`;
    case "referral_received":
      return `Received referral ${event.reference}`;
    case "referral_responded":
      return `${status ?? "Responded to"} referral ${event.reference}`;
    case "patient_registered":
      return "Registered a patient";
    case "patient_referred_in":
      return `Got a patient by accepting referral ${event.reference ?? ""}`.trim();
    case "referral_profile_created":
      return "Set up their referral profile";
    case "connection_requested":
      return `Sent a connection request${event.status === "pending" ? " (pending)" : ""}`;
    case "connection_accepted":
      return "Connected with a clinician";
    case "invite_sent":
      return `Invited someone to Gotham${event.status === "accepted" ? " (they joined)" : ""}`;
    case "messages_sent":
      return `Sent ${event.count} message${event.count === 1 ? "" : "s"}`;
    case "login":
      return "Logged in to Gotham";
    default:
      return event.type;
  }
}

const DOT_COLORS: Partial<Record<TimelineEvent["type"], string>> = {
  joined: "bg-brand-500",
  referral_sent: "bg-blue-500",
  referral_received: "bg-indigo-500",
  referral_responded: "bg-indigo-500",
  login: "bg-gray-300 dark:bg-gray-600",
};

function Timeline({ id }: { id: string }) {
  const [page, setPage] = useState(1);
  const { data, isLoading, error, refetch } = usePatientReferralTimeline(id, page);
  const meta = data?.metaData;

  return (
    <section className={CARD}>
      <div className="mb-4 flex items-baseline justify-between">
        <h2 className="text-sm font-semibold text-gray-900 dark:text-white">Activity</h2>
        {meta && <span className="text-xs text-gray-500 dark:text-gray-400">{formatNumber(meta.totalCount)} events</span>}
      </div>
      {error ? (
        <ErrorState message={`Error loading activity: ${(error as Error).message}`} onRetry={() => refetch()} variant="inline" />
      ) : isLoading ? (
        <div className="space-y-3">
          {Array.from({ length: 6 }, (_, index) => (
            <div key={index} className="h-8 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
          ))}
        </div>
      ) : (data?.data ?? []).length === 0 ? (
        <p className="py-8 text-center text-sm text-gray-500 dark:text-gray-400">No activity yet.</p>
      ) : (
        <ol className="space-y-3">
          {(data?.data ?? []).map((event, index) => (
            <li key={`${event.type}-${event.at}-${index}`} className="flex gap-3">
              <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${DOT_COLORS[event.type] ?? "bg-emerald-500"}`} />
              <div className="min-w-0 flex-1">
                <p className="text-sm text-gray-900 dark:text-white">{describe(event)}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">{formatDateTime(event.at)}</p>
              </div>
            </li>
          ))}
        </ol>
      )}
      {meta && meta.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-between border-t border-gray-100 pt-3 text-xs text-gray-500 dark:border-gray-800 dark:text-gray-400">
          <span>
            Page {meta.page} of {meta.totalPages}
          </span>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!meta.hasPreviousPage} onClick={() => setPage((value) => value - 1)}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <Button variant="outline" size="sm" disabled={!meta.hasNextPage} onClick={() => setPage((value) => value + 1)}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

// Presence can be left "online" when a browser closes without saying goodbye, so a stale one counts as offline.
const ONLINE_WINDOW_MS = 5 * 60 * 1000;
const isOnline = (presence: { status: string; lastSeenAt: string | null } | null) =>
  presence?.status === "online" && Boolean(presence.lastSeenAt) && Date.now() - new Date(presence.lastSeenAt as string).getTime() < ONLINE_WINDOW_MS;

const UserDetail: React.FC<{ id: string }> = ({ id }) => {
  const { data: user, isLoading, error, refetch } = usePatientReferralUser(id);

  if (error) {
    return <ErrorState message={`Error loading this account: ${(error as Error).message}`} onRetry={() => refetch()} />;
  }
  if (isLoading || !user) {
    return <div className="h-64 animate-pulse rounded-2xl bg-gray-100 dark:bg-gray-800" />;
  }

  const { account, profile, network, activity, counts } = user;
  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/patient-referrals"
          className="inline-flex items-center gap-1 text-sm text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" /> Patient Referrals
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold text-gray-900 dark:text-gray-100">{account.name}</h1>
          <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-500 dark:bg-brand-500/[0.12] dark:text-brand-400">
            {KIND_LABELS[user.kind]}
          </span>
          {account.status !== "active" && (
            <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-medium uppercase text-red-600 dark:bg-red-500/10 dark:text-red-400">
              {account.status}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-gray-500 dark:text-gray-400">{account.email}</p>
      </div>

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          { label: "Joined Patient Referrals", value: formatDate(activity.joinedAt), hint: formatDateTime(activity.joinedAt, "") },
          { label: "Last activity", value: formatRelative(activity.lastActiveAt), hint: formatDateTime(activity.lastActiveAt, "") },
          { label: "Last login", value: formatRelative(activity.lastLoginAt), hint: `${formatNumber(activity.loginCount)} login${activity.loginCount === 1 ? "" : "s"} in total` },
          {
            label: "Status now",
            value: isOnline(activity.presence) ? "Online" : "Offline",
            hint: activity.presence?.lastSeenAt ? `Last seen ${formatDateTime(activity.presence.lastSeenAt)}` : "",
          },
        ].map((stat) => (
          <div key={stat.label} className={CARD}>
            <p className="text-sm text-gray-500 dark:text-gray-400">{stat.label}</p>
            <p className="mt-2 text-xl font-semibold text-gray-900 dark:text-white">{stat.value}</p>
            {stat.hint && <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{stat.hint}</p>}
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-1">
          <Section title="Usage">
            <Row label="Referrals sent" value={<StatusBreakdown counts={counts.referralsSent} />} />
            <Row label="Referrals received" value={<StatusBreakdown counts={counts.referralsReceived} />} />
            <Row label="Patients registered" value={formatNumber(counts.patients)} />
            <Row label="Patients from accepted referrals" value={formatNumber(counts.referredPatients)} />
            <Row label="Referral drafts" value={formatNumber(counts.drafts)} />
            <Row label="Messages sent" value={formatNumber(counts.messagesSent)} />
            <Row label="Conversations" value={formatNumber(counts.conversations)} />
            <Row
              label="Connections"
              value={
                <span>
                  {formatNumber(counts.connections.accepted)}
                  <span className="block text-xs font-normal text-gray-500 dark:text-gray-400">
                    {counts.connections.pendingIncoming} incoming, {counts.connections.pendingOutgoing} outgoing pending
                  </span>
                </span>
              }
            />
            <Row label="Private contacts" value={formatNumber(counts.privateContacts)} />
            <Row label="Invites sent" value={`${formatNumber(counts.invites.sent)} (${counts.invites.accepted} joined)`} />
          </Section>

          <Section title="Profile">
            <Row label="Occupation" value={profile.occupation || null} />
            <Row label="Specialty" value={profile.specialty} />
            <Row label="Organization" value={profile.organization} />
            <Row label="Location" value={profile.address} />
            <Row label="NPI" value={profile.npi} />
            <Row label="Phone" value={account.phone} />
            <Row label="Account created" value={formatDate(account.createdAt)} />
          </Section>

          <Section title="Network">
            <Row label="Listed in Discover" value={network.listedInDiscover ? "Yes" : "No"} />
            <Row
              label="Accepting referrals"
              value={network.acceptingReferrals === null ? "No referral profile" : network.acceptingReferrals ? "Yes" : "No"}
            />
            <Row label="Listed under" value={network.recipientType} />
            <Row label="Next available" value={network.nextAvailable ? formatDate(network.nextAvailable) : null} />
            <Row label="Accepted insurance" value={network.insuranceNetworks.length ? network.insuranceNetworks.join(", ") : null} />
          </Section>
        </div>

        <div className="lg:col-span-2">
          <Timeline id={id} />
        </div>
      </div>
    </div>
  );
};

export default UserDetail;
