import { useQuery } from "@tanstack/react-query";
import { officeSpaceAdminApi } from "@/services/api/officeSpaceAdmin";
import { officeSpaceQueryKeys } from "@/services/hooks/useOfficeSpaceAdmin";
import { authUtils } from "@/services/utils/authUtils";

/**
 * Notification counts for the Office Spaces sidebar tabs.
 * Shares the officeSpaceQueryKeys.stats() key so listing/inquiry/restore mutations refresh it automatically.
 */
export const useOfficeSpaceCounts = (enabledAccess = true) => {
  const enabled =
    enabledAccess && (typeof window !== "undefined" ? authUtils.isAuthenticated() : false);

  const { data } = useQuery({
    queryKey: officeSpaceQueryKeys.stats(),
    queryFn: () => officeSpaceAdminApi.getStats(),
    enabled,
    refetchInterval: 60000,
    refetchOnWindowFocus: true,
    staleTime: 30000,
    retry: false,
  });

  const stats = data?.data;

  return {
    officeSpaceListingsCount:
      (stats?.pendingReview ?? 0) + (stats?.pendingRestoreRequests ?? 0),
    officeSpaceInquiriesCount: stats?.newInquiries ?? 0,
    officeSpaceLandlordsCount: stats?.totalLandlords ?? 0,
    officeSpaceRegistrationsCount: stats?.pendingRegistrations ?? 0,
    officeSpaceIngestCount: stats?.pendingIngest ?? 0,
  };
};
