import { useQuery, useMutation, useQueryClient, useInfiniteQuery } from "@tanstack/react-query";
import {
  getAffiliatePartners,
  getAffiliatePartner,
  createAffiliatePartner,
  updateAffiliatePartner,
  deleteAffiliatePartner,
  uploadAffiliateXML,
  getAffiliateBatches,
  getAffiliateBatchStatus,
  getAffiliateBatchJobs,
  reprocessAffiliateBatch,
  cancelAffiliateBatch,
  getAffiliateAnalytics,
  getLandingAnalytics,
  getLandingClicks,
  getAffiliateFeedJobCounts,
  getAffiliateConversions,
  getConversionAudit,
  enqueueConversionAudits,
  triggerAffiliateSync,
  getAffiliateSyncStatus,
  rebuildOutboundFeed,
  getPartnerFeedRules,
  createPartnerFeedRule,
  updatePartnerFeedRule,
  deletePartnerFeedRule,
  clonePartnerFeedRule,
  getCoRegs,
  resendCoRegs,
  CoRegResendResponse,
  getReportRecipients,
  addReportRecipient,
  removeReportRecipient,
  getPortalUsers,
  createPortalUser,
  updatePortalUser,
  deletePortalUser,
  PortalUserInput,
  PortalUserUpdateInput,
  CreatePartnerData,
  UpdatePartnerData,
  CreateFeedRuleData,
  UpdateFeedRuleData,
  LandingAnalyticsParams,
  LandingClicksParams,
  getAffiliateLinks,
  createAffiliateLink,
  updateAffiliateLink,
  deleteAffiliateLink,
  CreateLinkData,
  UpdateLinkData,
  getAffiliateLinkTypes,
  createAffiliateLinkType,
  updateAffiliateLinkType,
  deleteAffiliateLinkType,
  reorderAffiliateLinkTypes,
  AffiliateLinkType,
  // Multi-feed per partner
  getPartnerFeeds,
  getAllPartnerFeeds,
  createPartnerFeed,
  updatePartnerFeed,
  deletePartnerFeed,
  rebuildFeed,
  getFeedRules,
  createFeedRule,
  CreateFeedData,
  UpdateFeedData,
} from "../api/affiliates";
import { showToast } from "../utils/toast";

export const affiliateQueryKeys = {
  all: ["affiliates"] as const,
  partners: () => [...affiliateQueryKeys.all, "partners"] as const,
  partner: (id: string) => [...affiliateQueryKeys.partners(), id] as const,
  links: () => [...affiliateQueryKeys.all, "links"] as const,
  linkTypes: () => [...affiliateQueryKeys.all, "linkTypes"] as const,
  batches: () => [...affiliateQueryKeys.all, "batches"] as const,
  batch: (id: string) => [...affiliateQueryKeys.batches(), id] as const,
  batchStatus: (id: string) => [...affiliateQueryKeys.batches(), id, "status"] as const,
  batchJobs: (id: string, page: number) => [...affiliateQueryKeys.batches(), id, "jobs", page] as const,
  analytics: (filters: any) => [...affiliateQueryKeys.all, "analytics", filters] as const,
  landingAnalytics: (filters: any) => [...affiliateQueryKeys.all, "landing-analytics", filters] as const,
  landingClicks: (filters: any) => [...affiliateQueryKeys.all, "landing-clicks", filters] as const,
  feedJobCounts: (affiliateId?: string) =>
    [...affiliateQueryKeys.all, "feed-job-counts", affiliateId || "all"] as const,
  conversions: (filters: any) => [...affiliateQueryKeys.all, "conversions", filters] as const,
  conversionAudit: (id: string) => [...affiliateQueryKeys.all, "conversion-audit", id] as const,
  feedRules: (partnerId: string) => [...affiliateQueryKeys.all, "feed-rules", partnerId] as const,
  feeds: (partnerId: string) => [...affiliateQueryKeys.all, "feeds", partnerId] as const,
  allFeeds: () => [...affiliateQueryKeys.all, "all-feeds"] as const,
  feedRulesByFeed: (feedId: string) => [...affiliateQueryKeys.all, "feed-rules-by-feed", feedId] as const,
  coReg: (partner: string, filters: any) => [...affiliateQueryKeys.all, "coreg", partner, filters] as const,
  reportRecipients: (partnerId: string) => [...affiliateQueryKeys.all, "report-recipients", partnerId] as const,
  portalUsers: (partnerId: string) => [...affiliateQueryKeys.all, "portal-users", partnerId] as const,
};

// Partner Management Hooks
export const useAffiliatePartners = (params?: {
  page?: number;
  limit?: number;
  status?: string;
  landingEnabled?: boolean;
  outboundFeedEnabled?: boolean;
  search?: string;
}) => {
  return useQuery({
    queryKey: [...affiliateQueryKeys.partners(), params || {}],
    queryFn: () => getAffiliatePartners(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10, // 10 minutes
  });
};

export const useAffiliatePartner = (id: string) => {
  return useQuery({
    queryKey: affiliateQueryKeys.partner(id),
    queryFn: () => getAffiliatePartner(id),
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
  });
};

export const useCreateAffiliatePartner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreatePartnerData) => createAffiliatePartner(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
      showToast.success("Partner Created!", `Partner "${data.name}" has been created successfully.`);
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to create partner";
      showToast.error("Creation Failed", errorMessage);
    },
  });
};

export const useUpdateAffiliatePartner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdatePartnerData }) => updateAffiliatePartner(id, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partner(variables.id) });
      showToast.success("Partner Updated!", `Partner "${data.name}" has been updated successfully.`);
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to update partner";
      showToast.error("Update Failed", errorMessage);
    },
  });
};

export const useDeleteAffiliatePartner = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAffiliatePartner(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
      showToast.success("Partner Deleted!", "The partner has been deleted successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to delete partner";
      showToast.error("Deletion Failed", errorMessage);
    },
  });
};

// Link Management Hooks
export const useAffiliateLinks = (params?: { page?: number; limit?: number; affiliateId?: string; q?: string }) => {
  return useQuery({
    queryKey: [...affiliateQueryKeys.links(), params || {}],
    queryFn: () => getAffiliateLinks(params),
    staleTime: 1000 * 60 * 5, // 5 minutes
    gcTime: 1000 * 60 * 10,
  });
};

export const useCreateAffiliateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (data: CreateLinkData) => createAffiliateLink(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.links() });
      showToast.success("Link Created!", "The affiliate link has been created successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to create link";
      showToast.error("Creation Failed", errorMessage);
    },
  });
};

export const useUpdateAffiliateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLinkData }) => updateAffiliateLink(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.links() });
      showToast.success("Link Updated!", "The affiliate link has been updated successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to update link";
      showToast.error("Update Failed", errorMessage);
    },
  });
};

export const useDeleteAffiliateLink = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (id: string) => deleteAffiliateLink(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.links() });
      showToast.success("Link Deleted!", "The affiliate link has been deleted successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to delete link";
      showToast.error("Deletion Failed", errorMessage);
    },
  });
};

// Link Type Configuration Hooks
export const useAffiliateLinkTypes = () => {
  return useQuery({
    queryKey: affiliateQueryKeys.linkTypes(),
    queryFn: () => getAffiliateLinkTypes(),
    staleTime: 1000 * 60 * 5,
  });
};

export const useCreateAffiliateLinkType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (data: { name: string; parentId?: string | null }) => createAffiliateLinkType(data),
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.linkTypes() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.links() });
      showToast.success(
        data.parentId ? "Sub-type Added!" : "Link Type Added!",
        `"${data.name}" has been added.`,
      );
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to add link type";
      showToast.error("Creation Failed", errorMessage);
    },
  });
};

export const useUpdateAffiliateLinkType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      data,
    }: {
      id: string;
      data: { name?: string; isActive?: boolean; sortOrder?: number; parentId?: string | null };
    }) => updateAffiliateLinkType(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.linkTypes() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.links() });
      showToast.success("Link Type Updated!", "The link type has been updated.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to update link type";
      showToast.error("Update Failed", errorMessage);
    },
  });
};

export const useDeleteAffiliateLinkType = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (id: string) => deleteAffiliateLinkType(id),
    onSuccess: (result) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.linkTypes() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.links() });
      const parts: string[] = [];
      if (result?.childrenDeleted) {
        parts.push(`${result.childrenDeleted} sub-type${result.childrenDeleted === 1 ? "" : "s"} deleted`);
      }
      if (result?.linksUncategorized) {
        parts.push(`${result.linksUncategorized} link${result.linksUncategorized === 1 ? "" : "s"} now Uncategorized`);
      }
      showToast.success(
        "Link Type Deleted!",
        parts.length ? `The link type has been deleted. ${parts.join(", ")}.` : "The link type has been deleted.",
      );
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to delete link type";
      showToast.error("Deletion Failed", errorMessage);
    },
  });
};

export const useReorderAffiliateLinkTypes = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (ids: string[]) => reorderAffiliateLinkTypes(ids),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.linkTypes() });
      showToast.success("Order Saved!", "Link types reordered.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to reorder link types";
      showToast.error("Reorder Failed", errorMessage);
    },
  });
};

// Sync Management Hooks
export const useTriggerAffiliateSync = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (partnerId: string) => triggerAffiliateSync(partnerId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.batches() });
      showToast.success("Sync Triggered!", "Feed synchronization has been started.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to trigger sync";
      showToast.error("Sync Failed", errorMessage);
    },
  });
};

export const useAffiliateSyncStatus = () => {
  return useQuery({
    queryKey: [...affiliateQueryKeys.all, "sync-status"],
    queryFn: getAffiliateSyncStatus,
    refetchInterval: (query) => {
      // Poll every 3 seconds if any sync is running, otherwise every 30 seconds
      const data = query.state.data as any;
      const hasRunningSync = Array.isArray(data) && data.some((partner: any) => partner.isRunning);
      return hasRunningSync ? 3000 : 30000;
    },
  });
};

// Upload & Batch Management Hooks
export const useAffiliateBatches = (
  params?: {
    page?: number;
    limit?: number;
    affiliateId?: string;
    status?: string;
  },
  options?: { refetchInterval?: number | false }
) => {
  return useQuery({
    queryKey: [...affiliateQueryKeys.batches(), params || {}],
    queryFn: () => getAffiliateBatches(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5,
    refetchInterval: options?.refetchInterval,
  });
};

export const useAffiliateBatchStatus = (
  batchId: string,
  options?: {
    enabled?: boolean;
    refetchInterval?: number;
  }
) => {
  return useQuery({
    queryKey: affiliateQueryKeys.batchStatus(batchId),
    queryFn: () => getAffiliateBatchStatus(batchId),
    enabled: options?.enabled ?? !!batchId,
    refetchInterval: options?.refetchInterval, // For polling
    staleTime: 0, // Always fetch fresh data when polling
  });
};

export const useAffiliateBatchJobs = (
  batchId: string,
  params?: {
    page?: number;
    limit?: number;
  }
) => {
  return useQuery({
    queryKey: affiliateQueryKeys.batchJobs(batchId, params?.page || 1),
    queryFn: () => getAffiliateBatchJobs(batchId, params),
    enabled: !!batchId,
    staleTime: 1000 * 60 * 2,
  });
};

export const useReprocessAffiliateBatch = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (batchId: string) => reprocessAffiliateBatch(batchId),
    onSuccess: (data, batchId) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.batchStatus(batchId) });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.batches() });
      showToast.success("Batch Reprocessing!", "The batch has been queued for reprocessing.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to reprocess batch";
      showToast.error("Reprocess Failed", errorMessage);
    },
  });
};

export const useCancelAffiliateBatch = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (batchId: string) => cancelAffiliateBatch(batchId),
    onSuccess: (_data, batchId) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.batchStatus(batchId) });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.batches() });
      showToast.success("Batch Cancelled", "Reprocessing has been stopped for this batch.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to cancel batch";
      showToast.error("Cancel Failed", errorMessage);
    },
  });
};

// Analytics Hooks
export const useAffiliateAnalytics = (params?: {
  affiliateId?: string;
  feedId?: string;
  startDate?: string;
  endDate?: string;
  source?: "manual" | "auto-redirect" | "partner-feed";
  partnerType?: "selling" | "buying";
  deduplicate?: boolean;
  requireApplication?: boolean;
  excludeFlaggedConversions?: boolean;
}) => {
  return useQuery({
    queryKey: affiliateQueryKeys.analytics(params || {}),
    queryFn: () => getAffiliateAnalytics(params),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

export const useLandingAnalytics = (params?: LandingAnalyticsParams) => {
  return useQuery({
    queryKey: affiliateQueryKeys.landingAnalytics(params || {}),
    queryFn: () => getLandingAnalytics(params),
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
  });
};

export const useLandingClicks = (params?: LandingClicksParams) => {
  return useQuery({
    queryKey: affiliateQueryKeys.landingClicks(params || {}),
    queryFn: () => getLandingClicks(params),
    staleTime: 1000 * 30,
    gcTime: 1000 * 60 * 5,
  });
};

export const useAffiliateFeedJobCounts = (
  affiliateId?: string,
  options?: { enabled?: boolean; feedId?: string }
) => {
  return useQuery({
    queryKey: [...affiliateQueryKeys.feedJobCounts(affiliateId), options?.feedId || "all"],
    queryFn: () => getAffiliateFeedJobCounts({ affiliateId, feedId: options?.feedId }),
    enabled: options?.enabled ?? true,
    staleTime: 1000 * 60 * 2,
    gcTime: 1000 * 60 * 10,
  });
};

const CONVERSIONS_PAGE_SIZE = 50;

export const useInfiniteAffiliateConversions = (params?: {
  affiliateId?: string
  feedId?: string
  startDate?: string
  endDate?: string
  source?: "manual" | "auto-redirect" | "partner-feed"
  partnerType?: "selling" | "buying"
  deduplicate?: boolean
  requireApplication?: boolean
  excludeFlaggedConversions?: boolean
  auditResult?: "pass" | "flagged" | "incomplete" | "pending" | "failed" | "unaudited"
}) => {
  const {
    affiliateId,
    feedId,
    startDate,
    endDate,
    source,
    partnerType,
    deduplicate,
    requireApplication,
    excludeFlaggedConversions,
    auditResult,
  } = params || {}

  return useInfiniteQuery({
    queryKey: affiliateQueryKeys.conversions({
      affiliateId,
      feedId,
      startDate,
      endDate,
      source,
      partnerType,
      deduplicate,
      requireApplication,
      excludeFlaggedConversions,
      auditResult,
    }),
    queryFn: ({ pageParam }) =>
      getAffiliateConversions({
        affiliateId,
        feedId,
        startDate,
        endDate,
        source,
        partnerType,
        deduplicate,
        requireApplication,
        excludeFlaggedConversions,
        auditResult,
        page: pageParam as number,
        limit: CONVERSIONS_PAGE_SIZE,
      }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const page = lastPage.pagination?.page
      const totalPages = lastPage.pagination?.totalPages
      if (!page || !totalPages) return undefined
      return page < totalPages ? page + 1 : undefined
    },
    staleTime: 1000 * 60 * 5,
    gcTime: 1000 * 60 * 10,
    refetchInterval: (query) => {
      const rows = query.state.data?.pages.flatMap((p) => p.data) ?? []
      return rows.some((r) => r.audit?.status === "pending") ? 4000 : false
    },
  })
}

export const useConversionAudit = (conversionId: string | null) => {
  return useQuery({
    queryKey: affiliateQueryKeys.conversionAudit(conversionId || ""),
    queryFn: () => getConversionAudit(conversionId as string),
    enabled: !!conversionId,
    retry: 1,
    refetchInterval: (query) =>
      query.state.data?.status === "pending" ? 3000 : false,
  })
}

export const useEnqueueConversionAudits = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: enqueueConversionAudits,
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "conversions"] })
      if (variables.conversionId) {
        queryClient.invalidateQueries({
          queryKey: affiliateQueryKeys.conversionAudit(variables.conversionId),
        })
      }
      const skippedNote =
        data.skipped > 0 ? ` ${data.skipped} already audited were skipped.` : ""
      showToast.success(
        "Audit queued",
        `Queued ${data.queued} conversion${data.queued === 1 ? "" : "s"} of ${data.totalMatching}.${skippedNote}`
      )
    },
    onError: (error: any) => {
      const errorMessage =
        error.response?.data?.message || error.message || "Failed to queue conversion audits"
      showToast.error("Audit Failed", errorMessage)
    },
  })
}

// Outbound Feed Hooks
export const useRebuildOutboundFeed = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (partnerId: string) => rebuildOutboundFeed(partnerId),
    onSuccess: (_data, partnerId) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partner(partnerId) });
      showToast.success("Feed Rebuilt!", "Outbound feed has been rebuilt successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to rebuild feed";
      showToast.error("Rebuild Failed", errorMessage);
    },
  });
};

export const usePartnerFeedRules = (partnerId: string) => {
  return useQuery({
    queryKey: affiliateQueryKeys.feedRules(partnerId),
    queryFn: () => getPartnerFeedRules(partnerId),
    enabled: !!partnerId,
    staleTime: 1000 * 60 * 2,
  });
};

export const useCreateFeedRule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ partnerId, data }: { partnerId: string; data: CreateFeedRuleData }) =>
      createPartnerFeedRule(partnerId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRules(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Created!", "Feed rule has been created successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to create feed rule";
      showToast.error("Creation Failed", errorMessage);
    },
  });
};

export const useUpdateFeedRule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({
      ruleId,
      partnerId,
      data,
    }: {
      ruleId: string;
      partnerId: string;
      data: UpdateFeedRuleData;
    }) => updatePartnerFeedRule(ruleId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRules(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Updated!", "Feed rule has been updated successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to update feed rule";
      showToast.error("Update Failed", errorMessage);
    },
  });
};

export const useCloneFeedRule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId }: { ruleId: string; partnerId: string }) =>
      clonePartnerFeedRule(ruleId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRules(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Cloned", "Feed rule has been cloned as inactive.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to clone feed rule";
      showToast.error("Clone Failed", errorMessage);
    },
  });
};

export const useDeleteFeedRule = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ ruleId }: { ruleId: string; partnerId: string }) =>
      deletePartnerFeedRule(ruleId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRules(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Deleted!", "Feed rule has been deleted successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to delete feed rule";
      showToast.error("Deletion Failed", errorMessage);
    },
  });
};

// =========================================================
// Multi-Feed Per Partner Hooks
// =========================================================

export const usePartnerFeeds = (partnerId: string) => {
  return useQuery({
    queryKey: affiliateQueryKeys.feeds(partnerId),
    queryFn: () => getPartnerFeeds(partnerId),
    enabled: !!partnerId,
    staleTime: 1000 * 60 * 2,
  });
};

export const useAllPartnerFeeds = (enabled = true) => {
  return useQuery({
    queryKey: affiliateQueryKeys.allFeeds(),
    queryFn: () => getAllPartnerFeeds(),
    enabled,
    staleTime: 1000 * 60 * 2,
  });
};

export const useCreateFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ partnerId, data }: { partnerId: string; data: CreateFeedData }) =>
      createPartnerFeed(partnerId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feeds(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.allFeeds() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
      showToast.success("Feed Created!", "Outbound feed has been created.");
    },
    onError: (error: any) => {
      showToast.error("Creation Failed", error.response?.data?.message || error.message || "Failed to create feed");
    },
  });
};

export const useUpdateFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ feedId, data }: { feedId: string; partnerId: string; data: UpdateFeedData }) =>
      updatePartnerFeed(feedId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feeds(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.allFeeds() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
    },
    onError: (error: any) => {
      showToast.error("Update Failed", error.response?.data?.message || error.message || "Failed to update feed");
    },
  });
};

export const useDeleteFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ feedId }: { feedId: string; partnerId: string }) =>
      deletePartnerFeed(feedId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feeds(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.allFeeds() });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.partners() });
      showToast.success("Feed Deleted!", "Outbound feed has been deleted.");
    },
    onError: (error: any) => {
      showToast.error("Deletion Failed", error.response?.data?.message || error.message || "Failed to delete feed");
    },
  });
};

export const useRebuildFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ feedId }: { feedId: string; partnerId: string }) =>
      rebuildFeed(feedId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feeds(variables.partnerId) });
      showToast.success("Feed Rebuilt!", "Outbound feed has been rebuilt successfully.");
    },
    onError: (error: any) => {
      showToast.error("Rebuild Failed", error.response?.data?.message || error.message || "Failed to rebuild feed");
    },
  });
};

export const useFeedRules = (feedId: string) => {
  return useQuery({
    queryKey: affiliateQueryKeys.feedRulesByFeed(feedId),
    queryFn: () => getFeedRules(feedId),
    enabled: !!feedId,
    staleTime: 1000 * 60 * 2,
  });
};

export const useCreateFeedRuleForFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ feedId, data }: { feedId: string; partnerId: string; data: CreateFeedRuleData }) =>
      createFeedRule(feedId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRulesByFeed(variables.feedId) });
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feeds(variables.partnerId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Created!", "Feed rule has been created successfully.");
    },
    onError: (error: any) => {
      showToast.error("Creation Failed", error.response?.data?.message || error.message || "Failed to create feed rule");
    },
  });
};

export const useCloneFeedRuleForFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ruleId }: { ruleId: string; feedId: string; partnerId: string }) =>
      clonePartnerFeedRule(ruleId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRulesByFeed(variables.feedId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Cloned", "Feed rule has been cloned as inactive.");
    },
    onError: (error: any) => {
      showToast.error("Clone Failed", error.response?.data?.message || error.message || "Failed to clone rule");
    },
  });
};

export const useUpdateFeedRuleForFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      ruleId,
      data,
    }: {
      ruleId: string;
      feedId: string;
      partnerId: string;
      data: UpdateFeedRuleData;
    }) => updatePartnerFeedRule(ruleId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRulesByFeed(variables.feedId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Updated!", "Feed rule has been updated successfully.");
    },
    onError: (error: any) => {
      showToast.error("Update Failed", error.response?.data?.message || error.message || "Failed to update rule");
    },
  });
};

export const useDeleteFeedRuleForFeed = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ ruleId }: { ruleId: string; feedId: string; partnerId: string }) =>
      deletePartnerFeedRule(ruleId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.feedRulesByFeed(variables.feedId) });
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "feed-job-counts"] });
      showToast.success("Rule Deleted!", "Feed rule has been deleted successfully.");
    },
    onError: (error: any) => {
      showToast.error("Deletion Failed", error.response?.data?.message || error.message || "Failed to delete rule");
    },
  });
};

// Co-Registration Hooks
export const useCoRegs = (params?: {
  page?: number;
  limit?: number;
  status?: string;
  startDate?: string;
  endDate?: string;
  partner?: string;
}) => {
  const partner = params?.partner || "adzuna";
  return useQuery({
    queryKey: affiliateQueryKeys.coReg(partner, params || {}),
    queryFn: () => getCoRegs(params),
    staleTime: 1000 * 60 * 2, // 2 minutes
    gcTime: 1000 * 60 * 5,
  });
};

export const useResendCoRegs = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { partner: string; ids: string[] }) => resendCoRegs(payload),
    onSuccess: (data: CoRegResendResponse) => {
      queryClient.invalidateQueries({ queryKey: [...affiliateQueryKeys.all, "coreg"] });
      const { summary, stoppedReason, dailyLimit, todayCount } = data;
      const parts = [
        `${summary.resent} resent`,
        `${summary.failed} failed`,
        `${summary.skipped} skipped`,
      ];
      const detail = parts.join(", ");
      if (stoppedReason === "daily_limit") {
        const capLabel =
          dailyLimit > 0 ? ` (${todayCount}/${dailyLimit} used today)` : "";
        if (summary.resent > 0) {
          showToast.warning(
            "Resend partially complete",
            `${detail}. Daily limit reached${capLabel}.`
          );
        } else {
          showToast.warning(
            "Daily limit reached",
            `No submissions were resent${capLabel}. Try again tomorrow.`
          );
        }
        return;
      }
      if (summary.resent > 0) {
        showToast.success("Resend complete", detail);
      } else {
        showToast.warning("Resend complete", detail);
      }
    },
    onError: (error: any) => {
      const errorMessage =
        error.response?.data?.message || error.message || "Failed to resend co-registration records";
      showToast.error("Resend Failed", errorMessage);
    },
  });
};

// Report Recipients Hooks
export const useReportRecipients = (partnerId: string) => {
  return useQuery({
    queryKey: affiliateQueryKeys.reportRecipients(partnerId),
    queryFn: () => getReportRecipients(partnerId),
    enabled: !!partnerId,
    staleTime: 1000 * 60 * 5,
  });
};

export const useAddReportRecipient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ partnerId, email }: { partnerId: string; email: string }) =>
      addReportRecipient(partnerId, email),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.reportRecipients(variables.partnerId) });
      showToast.success("Recipient Added!", "Report recipient has been added successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to add recipient";
      showToast.error("Add Failed", errorMessage);
    },
  });
};

export const usePortalUsers = (partnerId: string) => {
  return useQuery({
    queryKey: affiliateQueryKeys.portalUsers(partnerId),
    queryFn: () => getPortalUsers(partnerId),
    enabled: !!partnerId,
  });
};

export const useCreatePortalUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ partnerId, data }: { partnerId: string; data: PortalUserInput }) =>
      createPortalUser(partnerId, data),
    onSuccess: (data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.portalUsers(variables.partnerId) });
      if (data.emailSent) {
        showToast.success(
          "User created",
          `Sign-in details were emailed to ${data.email}.`
        );
      } else {
        showToast.warning(
          "User created",
          `${data.username} can sign in, but the welcome email did not send. Copy the password from the form before you clear it.`
        );
      }
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to create user";
      showToast.error("Create failed", errorMessage);
    },
  });
};

export const useUpdatePortalUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      partnerId,
      userId,
      data,
    }: {
      partnerId: string;
      userId: string;
      data: PortalUserUpdateInput;
    }) => updatePortalUser(partnerId, userId, data),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.portalUsers(variables.partnerId) });
      showToast.success("User updated", "Portal user changes were saved.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to update user";
      showToast.error("Update failed", errorMessage);
    },
  });
};

export const useDeletePortalUser = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ partnerId, userId }: { partnerId: string; userId: string }) =>
      deletePortalUser(partnerId, userId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.portalUsers(variables.partnerId) });
      showToast.success("User deleted", "Portal user was removed.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to delete user";
      showToast.error("Delete failed", errorMessage);
    },
  });
};

export const useRemoveReportRecipient = () => {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ partnerId, recipientId }: { partnerId: string; recipientId: string }) =>
      removeReportRecipient(partnerId, recipientId),
    onSuccess: (_data, variables) => {
      queryClient.invalidateQueries({ queryKey: affiliateQueryKeys.reportRecipients(variables.partnerId) });
      showToast.success("Recipient Removed!", "Report recipient has been removed successfully.");
    },
    onError: (error: any) => {
      const errorMessage = error.response?.data?.message || error.message || "Failed to remove recipient";
      showToast.error("Remove Failed", errorMessage);
    },
  });
};
