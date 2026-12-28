"use client";

import React, { useMemo, useState } from "react";
import { KeyRound, Mail, MailCheck, Pencil } from "lucide-react";
import {
  useSuperviseeDetails,
  useResendSuperviseeVerification,
  useApproveSuperviseeEmailVerification,
} from "@/services/hooks/useSupervisees";
import { useSupervisionPasswordReset } from "@/services/hooks/useSupervisionPasswordReset";
import { formatDate, formatDateTime } from "@/services/utils/dateUtils";
import { formatStateOfLicensureForDisplay, formatUsStateCodeForDisplay } from "@/services/utils/formatUsStateLicensure";
import { formatUSPhoneNationalDisplay } from "@/services/utils/phoneNumberUtils";
import {
  BUDGET_TYPE_LABELS,
  FORMAT_LABELS,
  HOW_SOON_LABELS,
} from "@/services/utils/superviseeProfileForm";
import { supervisionTypeDisplayLabel } from "@/services/utils/superviseeEligibility";
import ErrorState from "../../../common/ErrorState";
import FullScreenSpinner from "../../../ui/FullScreenSpinner";
import BackToListButton from "@/components/ui/BackToListButton";
import EmailVerifiedBadge from "@/components/ui/badge/EmailVerifiedBadge";
import Avatar from "@/components/ui/avatar/Avatar";
import { EditSuperviseeModal } from "../components/EditSuperviseeModal";
import ResendVerificationModal from "@/components/common/ResendVerificationModal";
import ApproveEmailVerificationModal from "@/components/common/ApproveEmailVerificationModal";
import ResetPasswordModal from "@/components/common/ResetPasswordModal";
import Badge from "@/components/ui/badge/Badge";
import {
  formatGenderIdentityForDisplay,
  formatLanguagesForDisplay,
  formatPronounsForDisplay,
  isGenderIdentityPubliclyVisible,
} from "@/services/utils/identityPreferencesForm";

interface ViewDetailsProps {
  id: string;
  /** List page to return to — the Preceptees page renders this same view. */
  listPath?: "/admin/supervisees" | "/admin/preceptees";
}

function SectionCard({
  title,
  children,
  titleAction,
}: {
  title: string;
  children: React.ReactNode;
  titleAction?: React.ReactNode;
}) {
  return (
    <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-100 dark:border-gray-700 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300 uppercase tracking-wider">
          {title}
        </h3>
        {titleAction ? <div className="flex shrink-0 items-center">{titleAction}</div> : null}
      </div>
      <div className="px-6 py-4">{children}</div>
    </div>
  );
}

function FieldRow({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-start gap-1 py-2 border-b border-gray-50 dark:border-gray-700/50 last:border-0">
      <span className="text-sm font-medium text-gray-500 dark:text-gray-400 sm:w-44 flex-shrink-0">
        {label}
      </span>
      <span className="text-sm text-gray-900 dark:text-white flex-1">
        {value || <span className="text-gray-400 italic">Not specified</span>}
      </span>
    </div>
  );
}

/** A stored value plus whether the public profile currently shows it. */
function withVisibility(value: string, isPublic: boolean): React.ReactNode {
  if (!value) return null;
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <span>{value}</span>
      <Badge size="sm" color={isPublic ? "success" : "light"}>
        {isPublic ? "Shown publicly" : "Hidden"}
      </Badge>
    </span>
  );
}

export default function ViewDetails({ id, listPath = "/admin/supervisees" }: ViewDetailsProps) {
  const listLabel = listPath === "/admin/preceptees" ? "Preceptees" : "Supervisees";
  const { data, isLoading, error, refetch } = useSuperviseeDetails(id);
  const [editOpen, setEditOpen] = useState(false);
  const [resendOpen, setResendOpen] = useState(false);
  const { mutate: resendMutate, isPending: isResending } = useResendSuperviseeVerification();
  const [approveEmailOpen, setApproveEmailOpen] = useState(false);
  const { mutate: approveEmailMutate, isPending: isApprovingEmail } =
    useApproveSuperviseeEmailVerification();
  const passwordReset = useSupervisionPasswordReset();

  const handleResendVerification = () => {
    resendMutate(id, { onSuccess: () => setResendOpen(false) });
  };

  const handleApproveEmailVerification = () => {
    approveEmailMutate(id, { onSettled: () => setApproveEmailOpen(false) });
  };

  const displayName = useMemo(() => {
    if (!data?.success || !data.data) return "";
    const s = data.data;
    return s.fullName || [s.firstName, s.lastName].filter(Boolean).join(" ") || s.userName;
  }, [data]);

  if (isLoading) {
    return <FullScreenSpinner isVisible={true} message="Loading supervisee details..." />;
  }

  if (error) {
    return (
      <div className="px-4 pt-4 pb-2">
        <BackToListButton href={listPath} className="mb-6" preserveState={true}>
          Back to {listLabel}
        </BackToListButton>
        <ErrorState message={`Error loading supervisee details: ${error.message}`} />
      </div>
    );
  }

  if (!data?.success || !data?.data) {
    return (
      <div className="px-4 pt-4 pb-2">
        <BackToListButton href={listPath} className="mb-6" preserveState={true}>
          Back to {listLabel}
        </BackToListButton>
        <div className="text-center py-8">
          <p className="text-gray-500 dark:text-gray-400">Supervisee not found</p>
        </div>
      </div>
    );
  }

  const s = data.data;
  const profile = s.superviseeProfile;
  const location = [s.city, s.state, s.zipcode].filter(Boolean).join(", ");

  const statesOfLicensureDisplay =
    s.stateOfLicensure?.length > 0
      ? s.stateOfLicensure.map(formatStateOfLicensureForDisplay).join(", ")
      : null;

  return (
    <>
      <div className="px-4 pt-4 pb-2">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <BackToListButton href={listPath} preserveState={true}>
            Back to {listLabel}
          </BackToListButton>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setEditOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-brand-700 bg-brand-50 hover:bg-brand-100 dark:bg-brand-500/10 dark:text-brand-300 dark:hover:bg-brand-500/20 rounded-lg transition-colors"
            >
              <Pencil className="h-4 w-4 shrink-0" aria-hidden />
              Edit supervisee
            </button>

            {!s.emailVerified && (
              <button
                type="button"
                onClick={() => setResendOpen(true)}
                disabled={isResending}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-warning-700 bg-warning-50 hover:bg-warning-100 dark:bg-warning-500/10 dark:text-warning-400 dark:hover:bg-warning-500/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Mail className="h-4 w-4 shrink-0" aria-hidden />
                Resend verification
              </button>
            )}

            {!s.emailVerified && (
              <button
                type="button"
                onClick={() => setApproveEmailOpen(true)}
                disabled={isApprovingEmail}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-success-700 bg-success-50 hover:bg-success-100 dark:bg-success-500/10 dark:text-success-400 dark:hover:bg-success-500/20 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <MailCheck className="h-4 w-4 shrink-0" aria-hidden />
                Approve email verification
              </button>
            )}

            <button
              type="button"
              onClick={() => passwordReset.open(id, displayName || s.email)}
              disabled={passwordReset.modalProps.isLoading}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 hover:bg-gray-200 dark:bg-white/[0.05] dark:text-gray-300 dark:hover:bg-white/[0.1] rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <KeyRound className="h-4 w-4 shrink-0" aria-hidden />
              Reset password
            </button>
          </div>
        </div>

        <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-6 mb-6 flex flex-col sm:flex-row gap-5 items-start">
          <Avatar src={s.profilePhotoUrl || undefined} name={displayName || "?"} size="xlarge" enablePreview />
          <div className="flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h2 className="text-xl font-semibold text-gray-900 dark:text-white">{displayName || "—"}</h2>
              <EmailVerifiedBadge verified={s.emailVerified} />
            </div>
            <p className="text-sm text-gray-500 dark:text-gray-400 mb-1">{s.email}</p>
            {(profile?.superviseeOccupation || s.occupation?.name) && (
              <p className="text-sm text-gray-600 dark:text-gray-300">
                {[profile?.superviseeOccupation || s.occupation?.name, profile?.superviseeSpecialty || s.specialty?.name]
                  .filter(Boolean)
                  .join(" · ")}
              </p>
            )}
            {location && <p className="text-sm text-gray-500 dark:text-gray-400 mt-1">{location}</p>}
          </div>
        </div>

        <div className="space-y-5">
          <SectionCard title="Basic Info">
            <FieldRow label="Full Name" value={displayName} />
            <FieldRow label="Email" value={s.email} />
            <FieldRow
              label="Email Verified"
              value={<EmailVerifiedBadge verified={s.emailVerified} />}
            />
            <FieldRow
              label="Email Verified At"
              value={s.emailVerified ? formatDateTime(s.emailVerifiedAt, "Not specified") : null}
            />
            <FieldRow
              label="Phone"
              value={
                s.contactNumber ? formatUSPhoneNationalDisplay(s.contactNumber) : null
              }
            />
            <FieldRow label="Username" value={s.userName} />
            <FieldRow label="City" value={s.city} />
            <FieldRow label="State" value={formatUsStateCodeForDisplay(s.state)} />
            <FieldRow label="Zip Code" value={s.zipcode} />
            <FieldRow label="Account Status" value={s.status} />
            <FieldRow label="Active" value={s.isActive ? "Yes" : "No"} />
            <FieldRow label="Registered" value={formatDateTime(s.createdAt, "Not specified")} />
          </SectionCard>

          {/* Optional self-identification + what the public profile shows */}
          <SectionCard title="Identity & Public Visibility">
            <FieldRow
              label="Pronouns"
              value={withVisibility(formatPronounsForDisplay(s), s.showPronouns === true)}
            />
            <FieldRow
              label="Gender Identity"
              value={withVisibility(
                formatGenderIdentityForDisplay(s),
                isGenderIdentityPubliclyVisible(s),
              )}
            />
            <FieldRow
              label="Languages"
              value={withVisibility(formatLanguagesForDisplay(s), s.showLanguages === true)}
            />
          </SectionCard>

          <SectionCard title="Occupation & Licensure">
            <FieldRow label="Occupation" value={s.occupation?.name} />
            <FieldRow label="Specialty" value={s.specialty?.name} />
            <FieldRow
              label="Credential / License Type"
              value={
                profile?.title
                  ? profile.licensureState
                    ? `${profile.title} (${profile.licensureState})`
                    : profile.title
                  : null
              }
            />
            <FieldRow label="States of Licensure" value={statesOfLicensureDisplay} />
          </SectionCard>

          {/* Preceptee (student) details — populated only with a "Preceptor" need */}
          {profile?.schoolName || profile?.degreeProgram || profile?.clinicalHoursRequired ? (
            <SectionCard title="Program & Rotation (Preceptee)">
              <FieldRow label="School" value={profile?.schoolName} />
              <FieldRow label="Degree Program" value={profile?.degreeProgram} />
              <FieldRow label="Expected Graduation" value={formatDate(profile?.expectedGraduation)} />
              <FieldRow
                label="Clinical Hours Required"
                value={
                  profile?.clinicalHoursRequired != null
                    ? `${profile.clinicalHoursRequired.toLocaleString("en-US")} hours`
                    : null
                }
              />
              <FieldRow label="Rotation Start" value={formatDate(profile?.rotationStartDate)} />
              <FieldRow label="Rotation End" value={formatDate(profile?.rotationEndDate)} />
            </SectionCard>
          ) : null}

          <SectionCard title="Supervision Needs">
            <FieldRow
              label="Type of Supervision Needed"
              value={profile?.typeOfSupervisorNeeded?.map(supervisionTypeDisplayLabel).join(", ")}
            />
            <FieldRow label="Occupation" value={profile?.superviseeOccupation} />
            <FieldRow label="Specialty" value={profile?.superviseeSpecialty} />
            <FieldRow
              label="How Soon"
              value={
                profile?.howSoonLooking
                  ? HOW_SOON_LABELS[profile.howSoonLooking] ?? profile.howSoonLooking
                  : null
              }
            />
            {profile?.howSoonLooking === "CUSTOM_DATE" && (
              <FieldRow label="Looking Date" value={formatDate(profile.lookingDate)} />
            )}
            <FieldRow
              label="Preferred Format"
              value={
                profile?.preferredFormat
                  ? FORMAT_LABELS[profile.preferredFormat] ?? profile.preferredFormat
                  : null
              }
            />
            <FieldRow label="Availability" value={profile?.availability} />
            <FieldRow
              label="Budget"
              value={
                profile?.budgetRangeType
                  ? profile.budgetRangeType === "MONTHLY"
                    ? // Monthly budgets are a single amount (stored in budgetRangeEnd)
                      `Monthly — $${profile.budgetRangeEnd ?? 0}/month`
                    : `${BUDGET_TYPE_LABELS[profile.budgetRangeType] ?? profile.budgetRangeType}${
                        profile.budgetRangeStart != null || profile.budgetRangeEnd != null
                          ? ` — $${profile.budgetRangeStart ?? 0}–$${profile.budgetRangeEnd ?? 0}`
                          : ""
                      }`
                  : null
              }
            />
            {/* Medical Director need preferences (md* columns) */}
            <FieldRow label="MD Preferred Occupation" value={profile?.mdPreferredOccupation} />
            <FieldRow label="MD Preferred Specialty" value={profile?.mdPreferredSpecialty} />
            <FieldRow
              label="How Soon (Medical Director)"
              value={
                profile?.mdHowSoonLooking
                  ? HOW_SOON_LABELS[profile.mdHowSoonLooking] ?? profile.mdHowSoonLooking
                  : null
              }
            />
            {profile?.mdHowSoonLooking === "CUSTOM_DATE" && (
              <FieldRow label="MD Looking Date" value={formatDate(profile.mdLookingDate)} />
            )}
            <FieldRow
              label="MD Monthly Budget"
              value={profile?.mdMonthlyBudget ? `$${profile.mdMonthlyBudget}/month` : null}
            />
            <FieldRow
              label="Ideal Medical Director"
              value={
                profile?.mdIdealDescription ? (
                  <span className="whitespace-pre-line">{profile.mdIdealDescription}</span>
                ) : null
              }
            />
            <FieldRow
              label="Introduction"
              value={
                profile?.introduction ? (
                  <span className="whitespace-pre-line">{profile.introduction}</span>
                ) : null
              }
            />
            <FieldRow
              label="Ideal Supervisor"
              value={
                profile?.idealSupervisor ? (
                  <span className="whitespace-pre-line">{profile.idealSupervisor}</span>
                ) : null
              }
            />
          </SectionCard>

        </div>
      </div>

      <EditSuperviseeModal
        isOpen={editOpen}
        onClose={() => setEditOpen(false)}
        superviseeId={id}
        superviseeName={displayName || s.email}
        onUpdate={() => refetch()}
      />

      <ResendVerificationModal
        isOpen={resendOpen}
        fullName={displayName || s.email}
        onConfirm={handleResendVerification}
        onCancel={() => setResendOpen(false)}
        isLoading={isResending}
      />

      <ApproveEmailVerificationModal
        isOpen={approveEmailOpen}
        fullName={displayName || s.email}
        onConfirm={handleApproveEmailVerification}
        onCancel={() => setApproveEmailOpen(false)}
        isLoading={isApprovingEmail}
      />

      <ResetPasswordModal {...passwordReset.modalProps} />
    </>
  );
}
