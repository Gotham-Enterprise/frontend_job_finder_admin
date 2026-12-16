"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useOfficeSpaceListingsLogic } from "@/services/hooks/useOfficeSpaceListingsLogic";
import OfficeSpaceListingsHeader from "./OfficeSpaceListingsHeader";
import OfficeSpaceListingsTable from "./OfficeSpaceListingsTable";
import OfficeSpaceListingsPagination from "./OfficeSpaceListingsPagination";
import OfficeSpaceOptionsConfigModal from "./components/OfficeSpaceOptionsConfigModal";
import ArchiveReasonModal, { ReasonModalMode } from "./components/ArchiveReasonModal";
import { useUpdateListingStatus } from "@/services/hooks/useOfficeSpaceAdmin";
import { ListingStatus, OfficeSpacePhoto } from "@/services/types/officeSpace";
import { showToast } from "@/services/utils/toast";
import ErrorState from "@/components/common/ErrorState";
import { Building2 } from "lucide-react";

const OfficeSpaceListings: React.FC = () => {
  const [isConfigOpen, setIsConfigOpen] = useState(false);
  const [archiveTarget, setArchiveTarget] = useState<{
    id: string;
    title: string;
    mode: ReasonModalMode;
    photos?: OfficeSpacePhoto[] | null;
  } | null>(null);
  const updateStatusMutation = useUpdateListingStatus();
  const {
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
    sourceOptions,
    itemsPerPageOptions,
    filterChange,
    handleSearch,
    handleSearchKeyDown,
    initPageChange,
    getStatusBadge,
    viewDetails,
    handleStatusChange,
    clearAllFilters,
    clearIndividualFilter,
    hasActiveFilters,
  } = useOfficeSpaceListingsLogic();

  if (error && !isPending) {
    return (
      <ErrorState
        message={`Error loading office spaces: ${(error as Error).message}`}
        onRetry={() => refetch()}
      />
    );
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      <OfficeSpaceListingsHeader
        totalCount={data?.metaData?.totalCount || 0}
        isLoading={isLoading}
        searchInput={searchInput}
        setSearchInput={setSearchInput}
        onSearchKeyDown={handleSearchKeyDown}
        isFilterOpen={isFilterOpen}
        setIsFilterOpen={setIsFilterOpen}
        onRefetch={refetch}
        clearAllFilters={clearAllFilters}
        hasActiveFilters={hasActiveFilters}
        onOpenConfig={() => setIsConfigOpen(true)}
        filterDropdownContent={
          <div className="p-4 space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Status
              </label>
              <select
                value={filters.status || "all"}
                onChange={(e) =>
                  filterChange(
                    "status",
                    e.target.value === "all" ? undefined : e.target.value
                  )
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
              >
                {statusOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                Source
              </label>
              <select
                value={
                  filters.isScraped !== undefined
                    ? String(filters.isScraped)
                    : "all"
                }
                onChange={(e) =>
                  filterChange(
                    "isScraped",
                    e.target.value === "all" ? undefined : e.target.value
                  )
                }
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-800"
              >
                {sourceOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        }
      />

      <OfficeSpaceListingsTable
        data={data}
        isLoading={isLoading}
        tableColumns={tableColumns}
        getStatusBadge={getStatusBadge}
        onViewDetails={viewDetails}
        onStatusChange={(id, status) => {
          if (status === ListingStatus.ARCHIVED || status === ListingStatus.INAPPROPRIATE) {
            const target = data?.data?.find((l) => l.id === id);
            setArchiveTarget({
              id,
              title: target?.title || "Listing",
              mode: status as ReasonModalMode,
              photos: target?.photos,
            });
            return;
          }
          handleStatusChange(id, status);
        }}
      />

      <OfficeSpaceListingsPagination
        data={data}
        filters={filters}
        onPageChange={initPageChange}
        itemsPerPageOptions={itemsPerPageOptions}
        onFilterChange={filterChange}
      />

      <OfficeSpaceOptionsConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
      />

      <ArchiveReasonModal
        isOpen={Boolean(archiveTarget)}
        mode={archiveTarget?.mode}
        listingTitle={archiveTarget?.title}
        photos={archiveTarget?.photos}
        isSubmitting={updateStatusMutation.isPending}
        onClose={() => setArchiveTarget(null)}
        onConfirm={async (reason, flaggedPhotoIds) => {
          if (!archiveTarget) return;
          const isInappropriate = archiveTarget.mode === "INAPPROPRIATE";
          try {
            await updateStatusMutation.mutateAsync({
              id: archiveTarget.id,
              status: archiveTarget.mode,
              reason,
              flaggedPhotoIds,
            });
            setArchiveTarget(null);
            showToast.success(
              isInappropriate ? "Marked as Inappropriate" : "Listing Archived",
              isInappropriate
                ? "Listing unpublished and landlord notified by Support."
                : "Listing archived with reason."
            );
          } catch {
            showToast.error(
              isInappropriate ? "Update Failed" : "Archive Failed",
              isInappropriate
                ? "Failed to mark listing as inappropriate"
                : "Failed to archive listing"
            );
          }
        }}
      />
    </div>
  );
};

export default OfficeSpaceListings;
