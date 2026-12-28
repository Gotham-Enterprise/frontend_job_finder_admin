import React, { Suspense } from "react";
import FullScreenSpinner from "@/components/ui/FullScreenSpinner";
import PatientReferrals from "@/components/page/PatientReferrals";

export default function PatientReferralsPage() {
  return (
    <Suspense fallback={<FullScreenSpinner isVisible={true} message="Loading Patient Referrals..." />}>
      <PatientReferrals />
    </Suspense>
  );
}
