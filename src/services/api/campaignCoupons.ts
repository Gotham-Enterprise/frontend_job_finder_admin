import { apiGet, apiPost, apiPut } from "./apiUtils";

// Discount codes for Campaigns packages only (not the Job Board). The percentage comes off every payment of the
// package, the first one and each renewal.

export interface CampaignCoupon {
  id: string;
  code: string;
  percentOff: number;
  description: string | null;
  isActive: boolean;
  /** True: only staff can put it on a quote; an employer typing it at checkout is told it is not valid. */
  isOnlyAdminCanApply: boolean;
  maxRedemptions: number | null;
  redeemedCount: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface CouponInput {
  code: string;
  percentOff: number;
  isOnlyAdminCanApply?: boolean;
  description?: string;
  maxRedemptions?: number | null;
  expiresAt?: string | null;
}

const BASE = "/api/admin/campaign-coupons";

export const getCampaignCoupons = async (): Promise<CampaignCoupon[]> => (await apiGet<{ data: { coupons: CampaignCoupon[] } }>(BASE)).data.coupons;
export const createCampaignCoupon = async (input: CouponInput): Promise<CampaignCoupon> => (await apiPost<{ data: { coupon: CampaignCoupon } }>(BASE, input)).data.coupon;
export const updateCampaignCoupon = async (id: string, input: Partial<Pick<CampaignCoupon, "isActive" | "isOnlyAdminCanApply" | "description" | "maxRedemptions" | "expiresAt">>): Promise<CampaignCoupon> =>
  (await apiPut<{ data: { coupon: CampaignCoupon } }>(`${BASE}/${id}`, input)).data.coupon;
