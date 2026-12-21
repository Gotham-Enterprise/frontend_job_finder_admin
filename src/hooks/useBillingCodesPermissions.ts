"use client";
import { usePermissionCheck } from "@/components/guards/PermissionGuard";

/** Same source as PermissionGuard (PermissionProvider), so a page the guard opens never shows disabled actions. */
export function useBillingCodesPermissions() {
  const { checkPermission } = usePermissionCheck();
  return {
    canView: checkPermission("billingCodes", "view"),
    canCreate: checkPermission("billingCodes", "create"),
    canUpdate: checkPermission("billingCodes", "update"),
    canDelete: checkPermission("billingCodes", "delete"),
  };
}
