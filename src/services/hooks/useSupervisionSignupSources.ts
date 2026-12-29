import { useQuery } from "@tanstack/react-query";
import { supervisionUserApi } from "../api/supervisionUser";

/** Choices for the Source filter on the Find a Supervisor user lists. */
export const useSupervisionSignupSources = () => {
  return useQuery({
    queryKey: ["supervision", "signup-sources"],
    queryFn: async () => (await supervisionUserApi.getSignupSources()).data ?? [],
    staleTime: 1000 * 60 * 5,
  });
};
