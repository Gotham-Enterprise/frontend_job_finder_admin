import React, { Suspense } from "react";
import FullScreenSpinner from "@/components/ui/FullScreenSpinner";
import Registrations from "@/components/page/OfficeSpaceRegistrations";

export default function OfficeSpaceRegistrationsPage() {
  return (
    <Suspense
      fallback={<FullScreenSpinner isVisible={true} message="Loading registrations..." />}
    >
      <Registrations />
    </Suspense>
  );
}
