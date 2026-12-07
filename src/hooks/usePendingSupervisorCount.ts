import { useQuery } from "@tanstack/react-query";
import { supervisorApi } from "@/services/api/supervisor";
import { authUtils } from "@/services/utils/authUtils";

export interface PendingSupervisorCounts {
  supervisors: number;
  medicalDirectors: number;
  preceptors: number;
}

const EMPTY: PendingSupervisorCounts = { supervisors: 0, medicalDirectors: 0, preceptors: 0 };

const pendingCount = async (group: "supervisors" | "medicalDirectors" | "preceptors") => {
  const response = await supervisorApi.getSupervisors({
    page: 1,
    limit: 1,
    verificationStatus: "PENDING",
    group,
  });
  return response?.metaData?.totalCount ?? 0;
};

/** Pending verifications, counted separately for the Supervisors, Medical Directors and Preceptors pages. */
export const usePendingSupervisorCount = () => {
  const isAuthenticated = typeof window !== "undefined" ? authUtils.isAuthenticated() : false;

  return useQuery<PendingSupervisorCounts>({
    queryKey: ["pending-supervisor-count"],
    queryFn: async () => {
      try {
        const [supervisors, medicalDirectors, preceptors] = await Promise.all([
          pendingCount("supervisors"),
          pendingCount("medicalDirectors"),
          pendingCount("preceptors"),
        ]);
        return { supervisors, medicalDirectors, preceptors };
      } catch (error) {
        console.error("[PendingSupervisorCount] Error fetching count:", error);
        return EMPTY;
      }
    },
    enabled: isAuthenticated,
    placeholderData: EMPTY,
    refetchInterval: 60000,
    refetchOnWindowFocus: true,
    staleTime: 30000,
  });
};
