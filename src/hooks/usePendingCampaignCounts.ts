import { useQuery } from "@tanstack/react-query";
import { getCampaignInquiryStats } from "@/services/api/campaignInquiries";
import { getManagedCampaigns } from "@/services/api/campaignManaged";
import { authUtils } from "@/services/utils/authUtils";

/**
 * What is waiting for the team, for the sidebar: new inquiries, and Custom Package campaigns to prepare.
 * The keys start like the page queries, so acting on an item refreshes its count at once.
 */
export const usePendingCampaignCounts = (canViewCampaigns = true) => {
  // Admins without Campaigns access never ask for the counts (the API would refuse them).
  const enabled = canViewCampaigns && (typeof window !== "undefined" ? authUtils.isAuthenticated() : false);
  const refresh = { enabled, refetchInterval: 60000, refetchOnWindowFocus: true, staleTime: 30000, retry: false };

  const inquiries = useQuery({
    queryKey: ["campaign-inquiries", "pending-count"],
    queryFn: async () => (await getCampaignInquiryStats()).byStatus.NEW ?? 0,
    ...refresh,
  });
  const toPrepare = useQuery({
    queryKey: ["managed-campaigns", "pending-count"],
    queryFn: async () => (await getManagedCampaigns({ tab: "TO_PREPARE", limit: 1 })).tabCounts.TO_PREPARE ?? 0,
    ...refresh,
  });

  return { newInquiryCount: inquiries.data ?? 0, toPrepareCount: toPrepare.data ?? 0 };
};
