import React, { Suspense } from "react";
import CampaignCoupons from "@/components/page/CampaignCoupons";
import FullScreenSpinner from "@/components/ui/FullScreenSpinner";

export default function CampaignCouponsPage() {
  return (
    <Suspense fallback={<FullScreenSpinner isVisible={true} message="Loading coupons..." />}>
      <CampaignCoupons />
    </Suspense>
  );
}
