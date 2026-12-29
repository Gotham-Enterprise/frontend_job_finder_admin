import { useState, useMemo, useTransition, useEffect, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import {
  useSupervisors,
  useApproveSupervisor,
  useRejectSupervisor,
  useResendSupervisorVerification,
  useApproveSupervisorEmailVerification,
  useHideSupervisorProfile,
} from "@/services/hooks/useSupervisors";
import {
  SUBSCRIPTION_DATE_FILTER_KEYS,
  SupervisorFilters,
  SupervisorSortBy,
  SupervisorSubscriptionType,
  VerificationStatus,
} from "@/services/types/supervisor";
import { parseEmailVerifiedFilter } from "@/services/types/emailVerifiedFilter";
import { useSupervisorTypesData } from "./useSupervisees";
import type { SupervisorListMode } from "@/services/types/SupervisorTypes";

/**
 * Which admin list this is: Supervisors, or Medical Directors (supervisors
 * whose primary type is Medical Director), each with its own page, saved
 * search state and details route.
 */
export type { SupervisorListMode } from "@/services/types/SupervisorTypes";

export const MEDICAL_DIRECTOR_TYPE = "Medical Director";

const storageKeys = (prefix: string) => ({
  searchState: `${prefix}-search-state`,
  scrollPosition: `${prefix}-scroll-position`,
  preserveState: `${prefix}-preserve-state`,
  selectedItem: `${prefix}-selected-item`,
});

export const PRECEPTOR_TYPE = "Preceptor";

export const SUPERVISOR_LIST_CONFIG: Record<
  SupervisorListMode,
  { basePath: string; keys: ReturnType<typeof storageKeys> }
> = {
  supervisors: { basePath: "/admin/supervisors", keys: storageKeys("supervisor") },
  medicalDirectors: { basePath: "/admin/medical-directors", keys: storageKeys("medical-director") },
  preceptors: { basePath: "/admin/preceptors", keys: storageKeys("preceptor") },
};

export const useSupervisorLogic = (mode: SupervisorListMode = "supervisors") => {
  const { basePath, keys } = SUPERVISOR_LIST_CONFIG[mode];
  const router = useRouter();
  const searchParams = useSearchParams();

  const getInitialFilters = (): SupervisorFilters => {
    const hasUrlParams = Array.from(searchParams.keys()).length > 0;

    if (hasUrlParams) {
      const keyword = searchParams.get("keyword") || "";
      const statusParam = searchParams.get("verificationStatus");
      // Only the Supervisors page has a type filter; the other lists are one type each.
      const typeParam = mode === "supervisors" ? searchParams.get("supervisorType") : null;
      const subscriptionParam = searchParams.get("subscriptionType");
      const validSubscription =
        subscriptionParam && ["PAID", "FREE"].includes(subscriptionParam)
          ? (subscriptionParam as SupervisorSubscriptionType)
          : undefined;
      const validStatus =
        statusParam && ["PENDING", "APPROVED", "REJECTED"].includes(statusParam)
          ? (statusParam as VerificationStatus)
          : undefined;
      const emailVerifiedParam = parseEmailVerifiedFilter(searchParams.get("emailVerified"));
      const sourceParam = searchParams.get("source") || undefined;
      const urlPage = searchParams.get("page");
      const dateParams = Object.fromEntries(
        SUBSCRIPTION_DATE_FILTER_KEYS.map((key) => [key, searchParams.get(key) || undefined])
      );

      const urlFilters: SupervisorFilters = {
        page: Math.max(1, parseInt(urlPage || "1", 10)),
        limit: parseInt(searchParams.get("limit") || "10", 10),
        keyword,
        verificationStatus: validStatus || undefined,
        supervisorType: typeParam || undefined,
        subscriptionType: validSubscription,
        emailVerified: emailVerifiedParam,
        source: sourceParam,
        ...dateParams,
      };

      const isSimpleNavigation =
        (!urlPage || urlPage === "1") && !keyword && !statusParam && !typeParam &&
        !subscriptionParam && !emailVerifiedParam && !sourceParam &&
        !Object.values(dateParams).some(Boolean);

      if (isSimpleNavigation && typeof window !== "undefined") {
        localStorage.removeItem(keys.searchState);
        localStorage.removeItem(keys.scrollPosition);
      }

      return urlFilters;
    }

    if (typeof window !== "undefined") {
      const navigationFlag = sessionStorage.getItem(keys.preserveState);

      if (navigationFlag === "true") {
        sessionStorage.removeItem(keys.preserveState);

        const savedState = localStorage.getItem(keys.searchState);
        if (savedState) {
          try {
            const parsed = JSON.parse(savedState);
            return {
              page: Math.max(1, parsed.page || 1),
              limit: parsed.limit || 10,
              keyword: parsed.keyword || "",
              verificationStatus: parsed.verificationStatus || undefined,
              supervisorType: parsed.supervisorType || undefined,
              subscriptionType: parsed.subscriptionType || undefined,
              emailVerified: parseEmailVerifiedFilter(parsed.emailVerified),
              source: parsed.source || undefined,
              ...Object.fromEntries(
                SUBSCRIPTION_DATE_FILTER_KEYS.map((key) => [key, parsed[key] || undefined])
              ),
              sortBy: parsed.sortBy || undefined,
              sortOrder: parsed.sortOrder || undefined,
            };
          } catch {
            // fall through to defaults
          }
        }
      } else {
        localStorage.removeItem(keys.searchState);
        localStorage.removeItem(keys.scrollPosition);
      }
    }

    return { page: 1, limit: 10, keyword: "", verificationStatus: undefined, supervisorType: undefined };
  };

  const initialFilters = getInitialFilters();
  const [filters, setFilters] = useState<SupervisorFilters>(() => initialFilters);
  const [searchInput, setSearchInput] = useState(() => initialFilters.keyword || "");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [isPending, startTransition] = useTransition();
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasRestoredFromState, setHasRestoredFromState] = useState(false);

  // Edit profile modal state
  const [editModal, setEditModal] = useState<{
    isOpen: boolean;
    supervisorId: string;
    fullName: string;
  }>({ isOpen: false, supervisorId: "", fullName: "" });

  // Approve/reject action state
  const [approveModal, setApproveModal] = useState<{ isOpen: boolean; supervisorId: string; fullName: string }>({
    isOpen: false,
    supervisorId: "",
    fullName: "",
  });
  const [rejectModal, setRejectModal] = useState<{ isOpen: boolean; supervisorId: string; fullName: string }>({
    isOpen: false,
    supervisorId: "",
    fullName: "",
  });
  const [resendModal, setResendModal] = useState<{ isOpen: boolean; supervisorId: string; fullName: string }>({
    isOpen: false,
    supervisorId: "",
    fullName: "",
  });
  const [approveEmailModal, setApproveEmailModal] = useState<{
    isOpen: boolean;
    supervisorId: string;
    fullName: string;
  }>({
    isOpen: false,
    supervisorId: "",
    fullName: "",
  });
  const [hideProfileModal, setHideProfileModal] = useState<{
    isOpen: boolean;
    supervisorId: string;
    fullName: string;
    currentlyHidden: boolean;
  }>({ isOpen: false, supervisorId: "", fullName: "", currentlyHidden: false });
  const [rejectNotes, setRejectNotes] = useState("");
  const [approveNotes, setApproveNotes] = useState("");

  const { mutate: approveMutate, isPending: isApproving } = useApproveSupervisor();
  const { mutate: rejectMutate, isPending: isRejecting } = useRejectSupervisor();
  const { mutate: resendMutate, isPending: isResending } = useResendSupervisorVerification();
  const { mutate: approveEmailMutate, isPending: isApprovingEmail } =
    useApproveSupervisorEmailVerification();
  const { mutate: hideProfileMutate, isPending: isHidingProfile } = useHideSupervisorProfile();

  useEffect(() => {
    setIsInitialized(true);
    if (initialFilters.keyword || (initialFilters.page && initialFilters.page > 1)) {
      setHasRestoredFromState(true);
    }
  }, []);

  // Sync filters to URL
  useEffect(() => {
    const params = new URLSearchParams();

    if (filters.page && filters.page > 1) params.set("page", filters.page.toString());
    if (filters.limit && filters.limit !== 10) params.set("limit", filters.limit.toString());
    if (filters.keyword) params.set("keyword", encodeURIComponent(filters.keyword));
    if (filters.verificationStatus) params.set("verificationStatus", filters.verificationStatus);
    if (filters.supervisorType) params.set("supervisorType", filters.supervisorType);
    if (filters.subscriptionType) params.set("subscriptionType", filters.subscriptionType);
    if (filters.emailVerified) params.set("emailVerified", filters.emailVerified);
    if (filters.source) params.set("source", filters.source);
    SUBSCRIPTION_DATE_FILTER_KEYS.forEach((key) => {
      const value = filters[key];
      if (value) params.set(key, value);
    });

    const newURL = params.toString() ? `?${params.toString()}` : "";
    const currentURL = window.location.search;

    if (newURL !== currentURL) {
      router.replace(`${basePath}${newURL}`, { scroll: false });
    }
  }, [filters, router, basePath]);

  // Restore scroll on back navigation
  useEffect(() => {
    const hasUrlParams = Array.from(searchParams.keys()).length > 0;
    if (!hasUrlParams && typeof window !== "undefined") {
      const savedPosition = localStorage.getItem(keys.scrollPosition);
      if (savedPosition) {
        const position = parseInt(savedPosition, 10);
        setTimeout(() => window.scrollTo({ top: position, behavior: "smooth" }), 100);
      }
    }
  }, [searchParams]);

  const saveScrollPosition = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(keys.scrollPosition, window.scrollY.toString());
    }
  }, [keys.scrollPosition]);

  const saveSearchState = useCallback(() => {
    if (typeof window !== "undefined") {
      localStorage.setItem(
        keys.searchState,
        JSON.stringify({
          page: filters.page,
          limit: filters.limit,
          keyword: filters.keyword,
          verificationStatus: filters.verificationStatus,
          supervisorType: filters.supervisorType,
          subscriptionType: filters.subscriptionType,
          emailVerified: filters.emailVerified,
          source: filters.source,
          ...Object.fromEntries(SUBSCRIPTION_DATE_FILTER_KEYS.map((key) => [key, filters[key]])),
          sortBy: filters.sortBy,
          sortOrder: filters.sortOrder,
        })
      );
    }
  }, [filters, keys.searchState]);

  const { data, isLoading, error, refetch } = useSupervisors({ ...filters, group: mode });

  const tableColumns = useMemo(
    () => [
      { key: "name", label: "Name", sortKey: "fullName" },
      { key: "state", label: "State", sortKey: "state", className: "text-center" },
      { key: "role", label: "Role" },
      ...(mode === "medicalDirectors"
        ? [
            { key: "boardCertifications", label: "Board Certs", className: "text-center" },
            { key: "monthlyFee", label: "Monthly Fee" },
            { key: "payouts", label: "Payouts" },
            { key: "activeClients", label: "Active Clients", className: "text-center" },
          ]
        : [
            { key: "licenseType", label: "License Type", className: "text-center" },
            { key: "degreeType", label: "Degree Type", className: "text-center" },
            { key: "yearsOfExperience", label: "Experience", sortKey: "yearsOfExperience" },
          ]),
      { key: "verificationStatus", label: "Status", sortKey: "verificationStatus" },
      { key: "emailVerified", label: "Email Verified" },
      { key: "visibility", label: "Visibility", sortKey: "hideProfile" },
      { key: "subscription", label: "Subscription" },
      { key: "source", label: "Source" },
      { key: "createdAt", label: "Submitted", sortKey: "createdAt" },
      { key: "actions", label: "", className: "text-right" },
    ],
    [mode]
  );

  const handleSort = useCallback((sortKey: string) => {
    startTransition(() => {
      setFilters((prev) => ({
        ...prev,
        sortBy: sortKey as SupervisorSortBy,
        // Toggle direction when re-clicking the active column; default to asc.
        sortOrder: prev.sortBy === sortKey && prev.sortOrder === "asc" ? "desc" : "asc",
        page: 1,
      }));
    });
  }, []);

  const statusOptions = useMemo(
    () => [
      { value: "PENDING", label: "Pending" },
      { value: "APPROVED", label: "Approved" },
      { value: "REJECTED", label: "Rejected" },
    ],
    []
  );

  const subscriptionOptions = useMemo(
    () => [
      { value: "PAID", label: "Paid" },
      { value: "FREE", label: "Free / None" },
    ],
    []
  );

  // Primary-type filter options from the seeded hierarchy (Medical Director,
  // Supervising Physician, ...).
  const { data: supervisorTypesData = [] } = useSupervisorTypesData();
  // Medical Directors and Preceptors have their own pages, so the Supervisors type filter leaves them out.
  const typeOptions = useMemo(
    () =>
      supervisorTypesData
        .filter((t) => t.name !== MEDICAL_DIRECTOR_TYPE && t.name !== PRECEPTOR_TYPE)
        .map((t) => ({ value: t.name, label: t.name })),
    [supervisorTypesData]
  );

  const itemsPerPageOptions = useMemo(
    () => [
      { value: "10", label: "10 per page" },
      { value: "20", label: "20 per page" },
      { value: "50", label: "50 per page" },
      { value: "100", label: "100 per page" },
    ],
    []
  );

  const filterChange = useCallback((key: keyof SupervisorFilters, value: any) => {
    startTransition(() => {
      setFilters((prev) => ({
        ...prev,
        [key]: value === "" ? undefined : value,
        page: 1,
      }));
    });
  }, []);

  const initPageChange = useCallback((newPage: number) => {
    setFilters((prev) => ({ ...prev, page: newPage }));
  }, []);

  const viewSupervisor = useCallback(
    (supervisorId: string) => {
      saveScrollPosition();
      saveSearchState();

      if (typeof window !== "undefined") {
        sessionStorage.setItem(keys.preserveState, "true");
        sessionStorage.setItem(keys.selectedItem, supervisorId);
      }

      router.push(`${basePath}/details/${supervisorId}`);
    },
    [router, saveScrollPosition, saveSearchState, basePath, keys.preserveState, keys.selectedItem]
  );

  const openEditModal = useCallback((supervisorId: string, fullName: string) => {
    setEditModal({ isOpen: true, supervisorId, fullName });
  }, []);

  const closeEditModal = useCallback(() => {
    setEditModal({ isOpen: false, supervisorId: "", fullName: "" });
  }, []);

  const openApproveModal = useCallback((supervisorId: string, fullName: string) => {
    setApproveNotes("");
    setApproveModal({ isOpen: true, supervisorId, fullName });
  }, []);

  const closeApproveModal = useCallback(() => {
    setApproveNotes("");
    setApproveModal({ isOpen: false, supervisorId: "", fullName: "" });
  }, []);

  const openRejectModal = useCallback((supervisorId: string, fullName: string) => {
    setRejectNotes("");
    setRejectModal({ isOpen: true, supervisorId, fullName });
  }, []);

  const closeRejectModal = useCallback(() => {
    setRejectModal({ isOpen: false, supervisorId: "", fullName: "" });
    setRejectNotes("");
  }, []);

  const confirmApprove = useCallback(() => {
    if (!approveModal.supervisorId) return;
    const trimmed = approveNotes.trim();
    approveMutate(
      { id: approveModal.supervisorId, verificationNotes: trimmed ? trimmed : undefined },
      { onSettled: closeApproveModal }
    );
  }, [approveModal.supervisorId, approveNotes, approveMutate, closeApproveModal]);

  const openResendModal = useCallback((supervisorId: string, fullName: string) => {
    setResendModal({ isOpen: true, supervisorId, fullName });
  }, []);

  const closeResendModal = useCallback(() => {
    setResendModal({ isOpen: false, supervisorId: "", fullName: "" });
  }, []);

  const confirmResend = useCallback(() => {
    if (!resendModal.supervisorId) return;
    resendMutate(resendModal.supervisorId, { onSettled: closeResendModal });
  }, [resendModal.supervisorId, resendMutate, closeResendModal]);

  const openApproveEmailModal = useCallback((supervisorId: string, fullName: string) => {
    setApproveEmailModal({ isOpen: true, supervisorId, fullName });
  }, []);

  const closeApproveEmailModal = useCallback(() => {
    setApproveEmailModal({ isOpen: false, supervisorId: "", fullName: "" });
  }, []);

  const confirmApproveEmail = useCallback(() => {
    if (!approveEmailModal.supervisorId) return;
    approveEmailMutate(approveEmailModal.supervisorId, { onSettled: closeApproveEmailModal });
  }, [approveEmailModal.supervisorId, approveEmailMutate, closeApproveEmailModal]);

  const openHideProfileModal = useCallback(
    (supervisorId: string, fullName: string, currentlyHidden: boolean) => {
      setHideProfileModal({ isOpen: true, supervisorId, fullName, currentlyHidden });
    },
    []
  );

  const closeHideProfileModal = useCallback(() => {
    setHideProfileModal({ isOpen: false, supervisorId: "", fullName: "", currentlyHidden: false });
  }, []);

  const confirmHideProfile = useCallback(() => {
    if (!hideProfileModal.supervisorId) return;
    hideProfileMutate(
      { id: hideProfileModal.supervisorId, hideProfile: !hideProfileModal.currentlyHidden },
      { onSettled: closeHideProfileModal }
    );
  }, [
    hideProfileModal.supervisorId,
    hideProfileModal.currentlyHidden,
    hideProfileMutate,
    closeHideProfileModal,
  ]);

  const confirmReject = useCallback(() => {
    if (!rejectModal.supervisorId || !rejectNotes.trim()) return;
    rejectMutate(
      { id: rejectModal.supervisorId, verificationNotes: rejectNotes.trim() },
      { onSettled: closeRejectModal }
    );
  }, [rejectModal.supervisorId, rejectNotes, rejectMutate, closeRejectModal]);

  const clearAllFilters = useCallback(() => {
    setFilters({
      page: 1,
      limit: 10,
      keyword: "",
      verificationStatus: undefined,
      supervisorType: undefined,
      subscriptionType: undefined,
      emailVerified: undefined,
      source: undefined,
    });
    setSearchInput("");
    if (typeof window !== "undefined") {
      localStorage.removeItem(keys.scrollPosition);
      localStorage.removeItem(keys.searchState);
    }
  }, [keys.scrollPosition, keys.searchState]);

  const clearIndividualFilter = useCallback(
    (filterType: string) => {
      if (filterType === "verificationStatus") {
        filterChange("verificationStatus", undefined);
      }
      if (filterType === "supervisorType") {
        filterChange("supervisorType", undefined);
      }
      if (filterType === "subscriptionType") {
        filterChange("subscriptionType", undefined);
      }
      if (filterType === "emailVerified") {
        filterChange("emailVerified", undefined);
      }
      if (filterType === "subscriptionDates") {
        startTransition(() => {
          setFilters((prev) => ({
            ...prev,
            ...Object.fromEntries(SUBSCRIPTION_DATE_FILTER_KEYS.map((key) => [key, undefined])),
            page: 1,
          }));
        });
      }
    },
    [filterChange]
  );

  const hasActiveFilters = useMemo(() => {
    return !!(
      searchInput ||
      filters.verificationStatus ||
      filters.supervisorType ||
      filters.subscriptionType ||
      filters.emailVerified ||
      filters.source ||
      SUBSCRIPTION_DATE_FILTER_KEYS.some((key) => filters[key])
    );
  }, [searchInput, filters]);

  // Debounced keyword search
  useEffect(() => {
    if (!isInitialized) return;
    if (hasRestoredFromState && searchInput === initialFilters.keyword) return;

    const timeoutId = setTimeout(() => {
      startTransition(() => {
        const shouldResetPage = searchInput !== filters.keyword;
        setFilters((prev) => ({
          ...prev,
          keyword: searchInput,
          page: shouldResetPage ? 1 : prev.page,
        }));

        if (hasRestoredFromState) setHasRestoredFromState(false);
      });
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [searchInput, isInitialized, filters.keyword, hasRestoredFromState, initialFilters.keyword]);

  return {
    basePath,

    filters,
    searchInput,
    setSearchInput,
    isFilterOpen,
    setIsFilterOpen,
    isPending,

    data,
    isLoading,
    error,
    refetch,

    tableColumns,
    statusOptions,
    typeOptions,
    subscriptionOptions,
    itemsPerPageOptions,

    sortBy: filters.sortBy,
    sortOrder: filters.sortOrder,
    handleSort,

    filterChange,
    initPageChange,
    viewSupervisor,
    clearAllFilters,
    clearIndividualFilter,
    hasActiveFilters,

    editModal,
    openEditModal,
    closeEditModal,

    approveModal,
    rejectModal,
    rejectNotes,
    setRejectNotes,
    approveNotes,
    setApproveNotes,
    isApproving,
    isRejecting,
    openApproveModal,
    closeApproveModal,
    openRejectModal,
    closeRejectModal,
    confirmApprove,
    confirmReject,

    resendModal,
    isResending,
    openResendModal,
    closeResendModal,
    confirmResend,

    approveEmailModal,
    isApprovingEmail,
    openApproveEmailModal,
    closeApproveEmailModal,
    confirmApproveEmail,

    hideProfileModal,
    isHidingProfile,
    openHideProfileModal,
    closeHideProfileModal,
    confirmHideProfile,
  };
};
