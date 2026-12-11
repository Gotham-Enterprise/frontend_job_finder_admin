"use client";

import React, { useState } from "react";
import { Loader2, Plus, TicketPercent } from "lucide-react";
import { useCampaignCoupons, useCreateCampaignCoupon, useSetCampaignCouponAdminOnly, useToggleCampaignCoupon } from "@/services/hooks/useCampaignCoupons";
import ExpiryPicker from "./ExpiryPicker";

const input = "w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-900 outline-none focus:border-primary dark:border-gray-700 dark:bg-gray-800 dark:text-white";
const label = "mb-1 block text-xs font-medium uppercase tracking-wide text-gray-500";
const primary = "inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50";
const secondary = "inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-sm font-medium text-gray-700 hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-50 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-200";

const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" }) : "No expiry");

// Discount codes for Campaigns packages only. A sales rep applies one to a Custom Package quote, and a self-serve customer
// types one at checkout. The percentage comes off every payment, the first and each renewal.
export default function CampaignCoupons() {
  const { data, isLoading, isError, refetch } = useCampaignCoupons();
  const create = useCreateCampaignCoupon();
  const toggle = useToggleCampaignCoupon();
  const setAdminOnly = useSetCampaignCouponAdminOnly();
  const [code, setCode] = useState("");
  const [percent, setPercent] = useState("");
  const [description, setDescription] = useState("");
  const [limit, setLimit] = useState("");
  const [expires, setExpires] = useState("");
  const [adminOnly, setAdminOnlyChoice] = useState(true);

  const valid = /^[A-Za-z0-9][A-Za-z0-9_-]{2,31}$/.test(code.trim()) && Number.isInteger(Number(percent)) && Number(percent) >= 1 && Number(percent) <= 100;

  const submit = () =>
    create.mutate(
      {
        code: code.trim(),
        percentOff: Number(percent),
        description: description.trim() || undefined,
        isOnlyAdminCanApply: adminOnly,
        maxRedemptions: limit ? Number(limit) : null,
        expiresAt: expires ? new Date(`${expires}T23:59:59`).toISOString() : null,
      },
      {
        onSuccess: () => {
          setCode("");
          setPercent("");
          setDescription("");
          setLimit("");
          setExpires("");
          setAdminOnlyChoice(true);
        },
      },
    );

  return (
    <div className="w-full max-w-full overflow-hidden rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="border-b border-gray-200 p-6 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <TicketPercent className="h-6 w-6 text-primary" />
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Campaigns Coupons</h1>
        </div>
        <p className="mt-2 text-gray-600 dark:text-gray-400">
          Discount codes for Campaigns packages only. Apply one to a Custom Package quote, or give it to a customer to type at checkout. The percentage comes off every payment of the package, including renewals.
        </p>
      </div>

      <div className="space-y-6 p-6">
        <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5 dark:border-gray-800 dark:bg-gray-900">
          <h2 className="m-0 text-sm font-semibold text-gray-900 dark:text-white">New Coupon</h2>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block text-sm"><span className={label}>Code</span><input value={code} maxLength={32} onChange={(e) => setCode(e.target.value.toUpperCase())} placeholder="SPRING20" className={input} /></label>
            <label className="block text-sm"><span className={label}>Percent Off</span><input type="number" min={1} max={100} value={percent} onChange={(e) => setPercent(e.target.value)} placeholder="20" className={input} /></label>
            <label className="block text-sm"><span className={label}>Use Limit (Optional)</span><input type="number" min={1} value={limit} onChange={(e) => setLimit(e.target.value)} placeholder="Unlimited" className={input} /></label>
            <label className="block text-sm"><span className={label}>Expires (Optional)</span><ExpiryPicker value={expires} onChange={setExpires} className={input} /></label>
          </div>
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input type="checkbox" checked={adminOnly} onChange={(e) => setAdminOnlyChoice(e.target.checked)} className="mt-0.5 h-4 w-4 accent-[#006D36]" />
            <span className="text-gray-700 dark:text-gray-300">
              <b>Admin Only.</b> Only Gotham staff can put this code on a Custom Package quote. An employer who types it at self-serve checkout is told it is not valid. Leave it off to let employers type it themselves.
            </span>
          </label>
          <label className="block text-sm"><span className={label}>Note for the Team (Optional)</span><input value={description} maxLength={200} onChange={(e) => setDescription(e.target.value)} placeholder="Who it is for" className={input} /></label>
          <button className={primary} disabled={!valid || create.isPending} onClick={submit}>
            {create.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />} Create Coupon
          </button>
        </div>

        {isLoading && <div className="h-24 animate-pulse rounded bg-gray-100 dark:bg-gray-800" />}
        {isError && <p className="text-sm text-red-600">We could not load the coupons. <button className="underline" onClick={() => refetch()}>Try Again</button></p>}
        {data && data.length === 0 && <p className="text-sm text-gray-500">No coupons yet. Create the first one above.</p>}
        {data && data.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500 dark:border-gray-800">
                  {["Code", "Discount", "Admin Only", "Used", "Expires", "Status", ""].map((heading) => <th key={heading} className="px-3 py-2 font-medium">{heading}</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {data.map((coupon) => (
                  <tr key={coupon.id}>
                    <td className="px-3 py-3"><span className="font-mono font-semibold text-gray-900 dark:text-white">{coupon.code}</span>{coupon.description && <span className="block text-xs text-gray-500">{coupon.description}</span>}</td>
                    <td className="px-3 py-3">{coupon.percentOff}% off every payment</td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${coupon.isOnlyAdminCanApply ? "bg-green-700 text-white" : "bg-green-100 text-green-700"}`}>{coupon.isOnlyAdminCanApply ? "Yes" : "No"}</span></td>
                    <td className="px-3 py-3">
                      {coupon.redeemedCount}{coupon.maxRedemptions ? ` of ${coupon.maxRedemptions}` : ""}
                    </td>
                    <td className="px-3 py-3">{date(coupon.expiresAt)}</td>
                    <td className="px-3 py-3"><span className={`rounded-full px-2.5 py-1 text-xs font-medium ${coupon.isActive ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-600"}`}>{coupon.isActive ? "On" : "Off"}</span></td>
                    <td className="space-x-2 whitespace-nowrap px-3 py-3 text-right"><button className={secondary} disabled={setAdminOnly.isPending} onClick={() => setAdminOnly.mutate({ id: coupon.id, isOnlyAdminCanApply: !coupon.isOnlyAdminCanApply })}>{coupon.isOnlyAdminCanApply ? "Open to Employers" : "Make Admin Only"}</button><button className={secondary} disabled={toggle.isPending} onClick={() => toggle.mutate({ id: coupon.id, isActive: !coupon.isActive })}>{coupon.isActive ? "Turn Off" : "Turn On"}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
