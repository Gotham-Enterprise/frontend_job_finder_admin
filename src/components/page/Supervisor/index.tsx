"use client";
import React from "react";
import { BoltIcon } from "@/icons";
import ErrorState from "../../common/ErrorState";
import { SUPERVISOR_LIST_CONFIG, useSupervisorLogic } from "@/services/hooks/useSupervisorLogic";
import { useSupervisionPasswordReset } from "@/services/hooks/useSupervisionPasswordReset";
import ResetPasswordModal from "@/components/common/ResetPasswordModal";
import { usePreservedNavigation } from "@/hooks/usePreservedNavigation";
import { SUPERVISOR_LIST_LABELS, SupervisorsProps } from "@/services/types/SupervisorTypes";
import {
  SupervisorHeader,
  SupervisorFilters,
  SupervisorTable,
  SupervisorTablePagination,
  RejectSupervisorModal,
  ApproveSupervisorModal,
  EditSupervisorModal,
  ResendVerificationModal,
  ApproveEmailVerificationModal,
  HideProfileModal,
} from "./components";

const Supervisors: React.FC<SupervisorsProps> = ({ className = "", mode = "supervisors" }) => {
  const listConfig = SUPERVISOR_LIST_CONFIG[mode];
  usePreservedNavigation({
    statePath: listConfig.keys.searchState,
    scrollPath: listConfig.keys.scrollPosition,
    listPagePath: listConfig.basePath,
  });

  const {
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
    sortBy,
    sortOrder,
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
  } = useSupervisorLogic(mode);
  const passwordReset = useSupervisionPasswordReset();

  if (error && !isPending) {
    return (
      <ErrorState
        className={className}
        message={`Error loading ${SUPERVISOR_LIST_LABELS[mode].pluralLower}: ${error.message}`}
        onRetry={() => refetch()}
        retryIcon={<BoltIcon />}
      />
    );
  }

  return (
    <>
      <div
        className={`rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03] ${className}`}
      >
        <SupervisorHeader
          mode={mode}
          totalCount={data?.metaData?.totalCount || 0}
          isPending={isPending}
          isLoading={isLoading}
          searchInput={searchInput}
          setSearchInput={setSearchInput}
          isFilterOpen={isFilterOpen}
          setIsFilterOpen={setIsFilterOpen}
          onRefetch={refetch}
          onClearFilters={clearAllFilters}
          hasActiveFilters={hasActiveFilters}
          filterDropdownContent={
            <SupervisorFilters
              filters={filters}
              onFilterChange={filterChange}
              statusOptions={statusOptions}
              // Every row on the Medical Directors page has the same type.
              typeOptions={mode === "supervisors" ? typeOptions : []}
              subscriptionOptions={subscriptionOptions}
              hasActiveFilters={hasActiveFilters}
              clearIndividualFilter={clearIndividualFilter}
            />
          }
        />

        <SupervisorTable
          mode={mode}
          data={data}
          isLoading={isLoading}
          tableColumns={tableColumns}
          sortBy={sortBy}
          sortOrder={sortOrder}
          onSort={handleSort}
          onViewSupervisor={viewSupervisor}
          onEditSupervisor={openEditModal}
          onApproveSupervisor={openApproveModal}
          onRejectSupervisor={openRejectModal}
          onResendVerification={openResendModal}
          onApproveEmailVerification={openApproveEmailModal}
          onResetPassword={passwordReset.open}
          onToggleHideProfile={openHideProfileModal}
          onRefresh={refetch}
        />

        <SupervisorTablePagination
          data={data}
          filters={filters}
          onPageChange={initPageChange}
          itemsPerPageOptions={itemsPerPageOptions}
          onFilterChange={filterChange}
        />
      </div>

      <ApproveSupervisorModal
        isOpen={approveModal.isOpen}
        fullName={approveModal.fullName}
        note={approveNotes}
        onNoteChange={setApproveNotes}
        onConfirm={confirmApprove}
        onCancel={closeApproveModal}
        isLoading={isApproving}
      />

      <RejectSupervisorModal
        isOpen={rejectModal.isOpen}
        fullName={rejectModal.fullName}
        notes={rejectNotes}
        onNotesChange={setRejectNotes}
        onConfirm={confirmReject}
        onCancel={closeRejectModal}
        isLoading={isRejecting}
      />

      <EditSupervisorModal
        isOpen={editModal.isOpen}
        onClose={closeEditModal}
        supervisorId={editModal.supervisorId}
        supervisorName={editModal.fullName}
        onUpdate={() => refetch()}
      />

      <ResendVerificationModal
        isOpen={resendModal.isOpen}
        fullName={resendModal.fullName}
        onConfirm={confirmResend}
        onCancel={closeResendModal}
        isLoading={isResending}
      />

      <ApproveEmailVerificationModal
        isOpen={approveEmailModal.isOpen}
        fullName={approveEmailModal.fullName}
        onConfirm={confirmApproveEmail}
        onCancel={closeApproveEmailModal}
        isLoading={isApprovingEmail}
      />

      <ResetPasswordModal {...passwordReset.modalProps} />

      <HideProfileModal
        isOpen={hideProfileModal.isOpen}
        fullName={hideProfileModal.fullName}
        currentlyHidden={hideProfileModal.currentlyHidden}
        onConfirm={confirmHideProfile}
        onCancel={closeHideProfileModal}
        isLoading={isHidingProfile}
      />
    </>
  );
};

export default Supervisors;
