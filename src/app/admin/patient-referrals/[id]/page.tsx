import React, { Suspense } from "react";
import FullScreenSpinner from "@/components/ui/FullScreenSpinner";
import UserDetail from "@/components/page/PatientReferrals/UserDetail";

interface PatientReferralUserPageProps {
  params: Promise<{ id: string }>;
}

export default async function PatientReferralUserPage({ params }: PatientReferralUserPageProps) {
  const { id } = await params;
  return (
    <Suspense fallback={<FullScreenSpinner isVisible={true} message="Loading account..." />}>
      <UserDetail id={id} />
    </Suspense>
  );
}
