import React, { Suspense } from "react";
import CampaignCustomers from "@/components/page/CampaignCustomers";
import FullScreenSpinner from "@/components/ui/FullScreenSpinner";

export default function CampaignCustomersPage() {
  return (
    <Suspense fallback={<FullScreenSpinner isVisible={true} message="Loading customers..." />}>
      <CampaignCustomers />
    </Suspense>
  );
}
