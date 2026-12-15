import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getCampaignCustomers, getCustomersSummary, getSentByDay } from "../api/campaignCustomers";

export const useCampaignCustomers = (params: { type?: string; status?: string; search?: string; page?: number; limit?: number }) =>
  useQuery({ queryKey: ["campaign-customers", params], queryFn: () => getCampaignCustomers(params), placeholderData: keepPreviousData });
export const useCustomersSummary = () => useQuery({ queryKey: ["campaign-customers-summary"], queryFn: getCustomersSummary });
export const useSentByDay = (days: number) => useQuery({ queryKey: ["campaign-sent-by-day", days], queryFn: () => getSentByDay(days) });
