import React from "react";
import PermissionGuard from "@/components/guards/PermissionGuard";
import BillingCodesList from "@/components/page/BillingCodes/Codes";

export default function BillingCodesPage() {
  return (
    <PermissionGuard module="billingCodes" action="view">
      <BillingCodesList />
    </PermissionGuard>
  );
}
