import React, { useMemo } from "react";
import { formatDate, formatDateTimeLocal } from "@/services/utils/dateUtils";
import { TimeIcon } from "@/icons";
import { formatUsStateCodeForDisplay } from "@/services/utils/formatUsStateLicensure";
import { formatUSPhoneNationalDisplay } from "@/services/utils/phoneNumberUtils";
import {
  FORMAT_LABELS,
  HOW_SOON_LABELS,
} from "@/services/utils/superviseeProfileForm";
import { Table, TableBody, TableCell, TableRow } from "../../../ui/table";
import Avatar from "../../../ui/avatar/Avatar";
import TableHeading, { TableHeaderColumn } from "../../../tables/tableHeader";
import Checkbox from "../../../form/input/Checkbox";
import BulkActionsBar from "@/components/common/BulkActionsBar";
import { supervisionUserBulkActions } from "@/components/common/supervisionUserBulkActions";
import { useRowSelection } from "@/hooks/useRowSelection";
import { Supervisee } from "@/services/types/supervisee";
import EmailVerifiedBadge from "../../../ui/badge/EmailVerifiedBadge";
import SignupSourceBadge from "../../../ui/badge/SignupSourceBadge";
import VisibilityBadge from "../../../ui/badge/VisibilityBadge";
import SuperviseeRowActions from "./SuperviseeRowActions";
import { SuperviseeTableProps } from "@/services/types/SuperviseeTypes";

const getSuperviseeId = (supervisee: Supervisee) => supervisee.id;

const SuperviseeTable: React.FC<SuperviseeTableProps> = ({
  labels = { plural: "Supervisees", singular: "supervisee", pluralLower: "supervisees" },
  data,
  isLoading,
  tableColumns,
  sortBy,
  sortOrder,
  onSort,
  onViewSupervisee,
  onEditSupervisee,
  onResendVerification,
  onApproveEmailVerification,
  onToggleHideProfile,
  onRefresh,
}) => {
  const selection = useRowSelection(data?.data, getSuperviseeId);
  const { selectableIds, allSelected, toggleAll } = selection;

  // Leading checkbox column for selecting rows for bulk actions.
  const columns = useMemo<TableHeaderColumn[]>(
    () => [
      {
        key: "select",
        className: "w-10",
        label: selectableIds.length ? <Checkbox checked={allSelected} onChange={toggleAll} /> : null,
      },
      ...tableColumns,
    ],
    [tableColumns, selectableIds.length, allSelected, toggleAll],
  );

  return (
    <>
      <BulkActionsBar
        selectedCount={selection.selectedIds.length}
        itemNoun={labels.singular}
        actions={supervisionUserBulkActions(selection.selectedIdsWhere)}
        onClearSelection={selection.clear}
        onRefresh={() => onRefresh?.()}
      />
      <div className="overflow-x-auto">
        <Table className="min-w-full">
          <TableHeading
            columns={columns}
            sortBy={sortBy}
            sortOrder={sortOrder}
            onSort={onSort}
          />
          <TableBody>
            {isLoading ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="py-12 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  <div className="flex items-center justify-center gap-2">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-brand-500" />
                    Loading {labels.pluralLower}...
                  </div>
                </TableCell>
              </TableRow>
            ) : !data?.data?.length ? (
              <TableRow>
                <TableCell
                  colSpan={columns.length}
                  className="py-12 text-center text-sm text-gray-500 dark:text-gray-400"
                >
                  <div className="flex flex-col items-center gap-2">
                    <span>No {labels.pluralLower} found</span>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              data.data.map((supervisee) => (
                <TableRow
                  key={supervisee.id}
                  className="border-t border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <TableCell className="px-6 py-3">
                    <Checkbox
                      checked={selection.isSelected(supervisee.id)}
                      onChange={(checked) => selection.toggle(supervisee.id, checked)}
                    />
                  </TableCell>
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-3">
                      <Avatar
                        src={supervisee.profilePhotoUrl || undefined}
                        name={supervisee.fullName || "?"}
                        size="small"
                        enablePreview
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-gray-900 dark:text-white truncate max-w-[160px]">
                          {supervisee.fullName || "—"}
                        </p>
                        {supervisee.contactNumber && (
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {formatUSPhoneNationalDisplay(supervisee.contactNumber)}
                          </p>
                        )}
                      </div>
                    </div>
                  </TableCell>

                  <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {supervisee.email}
                  </TableCell>

                  {/* Occupation (+ specialty); preceptees also show their degree program */}
                  <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {(() => {
                      const occupation = supervisee.occupation?.name || supervisee.superviseeOccupation;
                      const specialty = supervisee.specialty?.name || supervisee.superviseeSpecialty;
                      if (!occupation && !specialty && !supervisee.degreeProgram) {
                        return <span className="text-gray-400 italic">—</span>;
                      }
                      return (
                        <div className="min-w-0">
                          <p className="truncate max-w-[220px]">{occupation || "—"}</p>
                          {specialty && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[220px]">
                              {specialty}
                            </p>
                          )}
                          {supervisee.degreeProgram && (
                            <p className="text-xs text-gray-500 dark:text-gray-400 truncate max-w-[220px]">
                              {supervisee.degreeProgram}
                            </p>
                          )}
                        </div>
                      );
                    })()}
                  </TableCell>

                  <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {formatUsStateCodeForDisplay(supervisee.state) || (
                      <span className="text-gray-400 italic">—</span>
                    )}
                  </TableCell>

                  <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {supervisee.preferredFormat
                      ? FORMAT_LABELS[supervisee.preferredFormat] ?? supervisee.preferredFormat
                      : <span className="text-gray-400 italic">—</span>}
                  </TableCell>

                  <TableCell className="px-4 py-3 text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                    {supervisee.howSoonLooking
                      ? HOW_SOON_LABELS[supervisee.howSoonLooking] ?? supervisee.howSoonLooking
                      : <span className="text-gray-400 italic">—</span>}
                  </TableCell>

                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <EmailVerifiedBadge verified={supervisee.emailVerified} />
                  </TableCell>

                  {/* Visibility in Find a Supervisor app */}
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <VisibilityBadge hidden={supervisee.hideProfile} />
                  </TableCell>

                  {/* Where the account signed up from */}
                  <TableCell className="px-4 py-3 whitespace-nowrap">
                    <SignupSourceBadge source={supervisee.source} />
                  </TableCell>

                  <TableCell className="px-4 py-3 text-sm text-gray-500 dark:text-gray-400 whitespace-nowrap">
                    {supervisee.createdAt ? (
                      (() => {
                        const registered = formatDateTimeLocal(supervisee.createdAt);
                        if (typeof registered === "string") {
                          return <p>{registered}</p>;
                        }
                        return (
                          <div>
                            <div>{registered.date}</div>
                            <div className="flex items-center mt-1">
                              <TimeIcon className="mr-1" />
                              <span>{registered.time}</span>
                            </div>
                          </div>
                        );
                      })()
                    ) : (
                      formatDate(supervisee.createdAt)
                    )}
                  </TableCell>

                  <TableCell className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end">
                      <SuperviseeRowActions
                        supervisee={supervisee}
                        onView={onViewSupervisee}
                        onEdit={onEditSupervisee}
                        onResendVerification={onResendVerification}
                        onApproveEmailVerification={onApproveEmailVerification}
                        onToggleHideProfile={onToggleHideProfile}
                      />
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
};

export default SuperviseeTable;
