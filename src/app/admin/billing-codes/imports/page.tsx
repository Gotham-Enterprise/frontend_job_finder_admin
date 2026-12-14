import React from "react";
import PermissionGuard from "@/components/guards/PermissionGuard";
import BillingCodeDataSources from "@/components/page/BillingCodes/Imports";

export default function BillingCodeImportsPage() {
  return (
    <PermissionGuard module="billingCodes" action="view">
      <BillingCodeDataSources />
    </PermissionGuard>
  );
}
