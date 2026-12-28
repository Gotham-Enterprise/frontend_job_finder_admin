import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { patientReferralsApi } from "../api/patientReferrals";
import { PatientReferralUserFilters } from "../types/patientReferrals";

export const patientReferralQueryKeys = {
  all: ["adminPatientReferrals"] as const,
  overview: () => [...patientReferralQueryKeys.all, "overview"] as const,
  users: (filters: PatientReferralUserFilters) => [...patientReferralQueryKeys.all, "users", filters] as const,
  user: (id: string) => [...patientReferralQueryKeys.all, "user", id] as const,
  timeline: (id: string, page: number) => [...patientReferralQueryKeys.all, "timeline", id, page] as const,
};

export const usePatientReferralOverview = () =>
  useQuery({
    queryKey: patientReferralQueryKeys.overview(),
    queryFn: () => patientReferralsApi.getOverview(),
    staleTime: 60_000,
  });

export const usePatientReferralUsers = (filters: PatientReferralUserFilters) =>
  useQuery({
    queryKey: patientReferralQueryKeys.users(filters),
    queryFn: () => patientReferralsApi.getUsers(filters),
    placeholderData: keepPreviousData,
    staleTime: 30_000,
  });

export const usePatientReferralUser = (id: string) =>
  useQuery({
    queryKey: patientReferralQueryKeys.user(id),
    queryFn: () => patientReferralsApi.getUser(id),
    enabled: Boolean(id),
  });

export const usePatientReferralTimeline = (id: string, page: number) =>
  useQuery({
    queryKey: patientReferralQueryKeys.timeline(id, page),
    queryFn: () => patientReferralsApi.getTimeline(id, page),
    enabled: Boolean(id),
    placeholderData: keepPreviousData,
  });
