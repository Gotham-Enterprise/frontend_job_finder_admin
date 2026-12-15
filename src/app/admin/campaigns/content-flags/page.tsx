import React, { Suspense } from "react";
import { redirect } from "next/navigation";
import CampaignContentFlags from "@/components/page/CampaignContentFlags";
import FullScreenSpinner from "@/components/ui/FullScreenSpinner";

export default function CampaignContentFlagsPage() {
  // Hidden while CAMPAIGN_MODERATION_FAIL_OPEN is true. Set NEXT_PUBLIC_SHOW_CAMPAIGN_FLAGS=true to bring it back.
  if (process.env.NEXT_PUBLIC_SHOW_CAMPAIGN_FLAGS !== "true") redirect("/admin/campaigns/managed");
  return (
    <Suspense fallback={<FullScreenSpinner isVisible={true} message="Loading flagged content..." />}>
      <CampaignContentFlags />
    </Suspense>
  );
}
