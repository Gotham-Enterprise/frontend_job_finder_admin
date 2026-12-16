import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { officeSpaceAdminApi } from "../api/officeSpaceAdmin";
import {
  OfficeSpaceAdminFilters,
  OfficeSpaceInquiryFilters,
  OfficeSpaceAdminListingsResponse,
  OfficeSpaceAdminDetailResponse,
  OfficeSpaceAdminStatsResponse,
  OfficeSpaceAdminInquiriesResponse,
} from "../types/officeSpace";

export const officeSpaceQueryKeys = {
  all: ["officeSpaceAdmin"] as const,
  lists: () => [...officeSpaceQueryKeys.all, "list"] as const,
  list: (filters: OfficeSpaceAdminFilters) =>
    [...officeSpaceQueryKeys.lists(), filters] as const,
  details: () => [...officeSpaceQueryKeys.all, "detail"] as const,
  detail: (id: string) => [...officeSpaceQueryKeys.details(), id] as const,
  stats: () => [...officeSpaceQueryKeys.all, "stats"] as const,
  inquiries: () => [...officeSpaceQueryKeys.all, "inquiries"] as const,
  inquiriesList: (filters: OfficeSpaceInquiryFilters) =>
    [...officeSpaceQueryKeys.inquiries(), filters] as const,
};

export const useOfficeSpaceListings = (filters: OfficeSpaceAdminFilters) => {
  return useQuery<OfficeSpaceAdminListingsResponse>({
    queryKey: officeSpaceQueryKeys.list(filters),
    queryFn: () => officeSpaceAdminApi.getListings(filters),
    staleTime: 0,
  });
};

export const useOfficeSpaceDetail = (id: string) => {
  return useQuery<OfficeSpaceAdminDetailResponse>({
    queryKey: officeSpaceQueryKeys.detail(id),
    queryFn: () => officeSpaceAdminApi.getListingById(id),
    enabled: !!id,
    staleTime: 0,
  });
};

export const useOfficeSpaceStats = () => {
  return useQuery<OfficeSpaceAdminStatsResponse>({
    queryKey: officeSpaceQueryKeys.stats(),
    queryFn: () => officeSpaceAdminApi.getStats(),
    staleTime: 30_000,
  });
};

export const useOfficeSpaceInquiries = (filters: OfficeSpaceInquiryFilters = {}) => {
  return useQuery<OfficeSpaceAdminInquiriesResponse>({
    queryKey: officeSpaceQueryKeys.inquiriesList(filters),
    queryFn: () => officeSpaceAdminApi.getInquiries(filters),
    staleTime: 0,
  });
};

export const useUpdateListingStatus = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({
      id,
      status,
      reason,
      flaggedPhotoIds,
    }: {
      id: string;
      status: string;
      reason?: string;
      flaggedPhotoIds?: string[];
    }) => officeSpaceAdminApi.updateListingStatus(id, status, reason, flaggedPhotoIds),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: officeSpaceQueryKeys.all,
      });
    },
  });
};

export const useReviewRestoreRequest = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, action, note }: { id: string; action: "APPROVE" | "REJECT"; note?: string }) =>
      officeSpaceAdminApi.reviewRestoreRequest(id, action, note),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: officeSpaceQueryKeys.all,
      });
    },
  });
};
