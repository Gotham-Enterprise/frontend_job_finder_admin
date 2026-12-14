// What the team can do with an inquiry depends on who sent it and what they asked for, so only that is shown.
import type { CampaignInquiry } from "@/services/api/campaignInquiries";

// The wording the backend saves for a request made from inside a customer's account (campaign_inquiry_core.js).
const MORE_CREDITS = "I need more credits";
const RENEWAL = "My plan or renewal";

export const isCustomerRequest = (inquiry: CampaignInquiry) => inquiry.source === "IN_APP" && Boolean(inquiry.companyId);

/** Credits already added free for this request (recorded in its internal notes). */
export const wasGrantedFree = (inquiry: CampaignInquiry) =>
  inquiry.status === "CONVERTED" && /Added \d+ email \+ \d+ (?:text|SMS) credits/.test(inquiry.internalNotes ?? "");

/**
 * A new lead (website form) gets a quote. A customer asking for credits gets the one-off sale, a renewal gets a quote, and a
 * question gets neither until the team picks one. Anything already saved on the inquiry stays visible.
 */
export function actionsFor(inquiry: CampaignInquiry, saved: { quote: boolean; topup: boolean }, picked: "credits" | "quote" | null) {
  if (!isCustomerRequest(inquiry)) return { credits: false, quote: true };
  return {
    credits: inquiry.primaryGoal === MORE_CREDITS || saved.topup || wasGrantedFree(inquiry) || picked === "credits",
    quote: inquiry.primaryGoal === RENEWAL || saved.quote || picked === "quote",
  };
}

/** What kind of query this is, for the list: a new lead, or what an existing customer asked for. */
export function queryType(inquiry: CampaignInquiry) {
  if (!isCustomerRequest(inquiry)) return { label: "New Lead", style: "bg-blue-100 text-blue-800 dark:bg-blue-900/30 dark:text-blue-300" };
  if (inquiry.primaryGoal === MORE_CREDITS) return { label: "Buy Credits", style: "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300" };
  if (inquiry.primaryGoal === RENEWAL) return { label: "Renewal", style: "bg-amber-100 text-amber-800 dark:bg-amber-900/30 dark:text-amber-300" };
  return { label: "Question", style: "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300" };
}

/** The numbers the customer typed ("Credits wanted: 500 email and 200 SMS"), so the team does not retype them. */
export function creditsWanted(message: string | null) {
  const line = /^Credits wanted: (.*)$/m.exec(message ?? "")?.[1] ?? "";
  const amount = (unit: string) => new RegExp(`([\\d,]+) ${unit}\\b`).exec(line)?.[1].replace(/,/g, "") ?? "";
  return { email: amount("email"), sms: amount("SMS") };
}

/** The channel(s) a request is about: what was saved, or (older customer requests) what the credits line asks for. */
export function campaignTypeOf(row: { campaignType: "text" | "email" | "email-text" | null; message?: string | null; notes?: string | null }) {
  if (row.campaignType) return row.campaignType;
  const { email, sms } = creditsWanted(row.message ?? row.notes ?? null);
  return email && sms ? "email-text" : sms ? "text" : email ? "email" : null;
}
