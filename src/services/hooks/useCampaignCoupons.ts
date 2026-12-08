import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { createCampaignCoupon, getCampaignCoupons, updateCampaignCoupon, type CouponInput } from "../api/campaignCoupons";
import { showToast } from "../utils/toast";

const KEY = ["campaign-coupons"] as const;

export const useCampaignCoupons = () => useQuery({ queryKey: KEY, queryFn: getCampaignCoupons });

export const useCreateCampaignCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CouponInput) => createCampaignCoupon(input),
    onSuccess: (coupon) => {
      queryClient.invalidateQueries({ queryKey: KEY });
      showToast.success("Coupon created", `${coupon.code} takes ${coupon.percentOff}% off every payment of a Campaigns package.`);
    },
    onError: (error: Error) => showToast.error("Could not create the coupon", error.message || "Please try again."),
  });
};

export const useSetCampaignCouponAdminOnly = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isOnlyAdminCanApply }: { id: string; isOnlyAdminCanApply: boolean }) => updateCampaignCoupon(id, { isOnlyAdminCanApply }),
    onSuccess: (coupon) => {
      queryClient.invalidateQueries({ queryKey: KEY });
      showToast.success(coupon.isOnlyAdminCanApply ? "Staff only" : "Open to employers", coupon.isOnlyAdminCanApply ? `${coupon.code} can only be put on a quote by Gotham staff.` : `${coupon.code} can be typed by an employer at checkout.`);
    },
    onError: (error: Error) => showToast.error("Could not do that", error.message || "Please try again."),
  });
};

export const useToggleCampaignCoupon = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) => updateCampaignCoupon(id, { isActive }),
    onSuccess: (coupon) => {
      queryClient.invalidateQueries({ queryKey: KEY });
      showToast.success(coupon.isActive ? "Coupon is on" : "Coupon is off", coupon.isActive ? `${coupon.code} can be used again.` : `${coupon.code} can no longer be used. Packages that already use it keep their discount.`);
    },
    onError: (error: Error) => showToast.error("Could not do that", error.message || "Please try again."),
  });
};
