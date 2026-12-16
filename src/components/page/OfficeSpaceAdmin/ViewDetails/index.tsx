"use client";

import React from "react";
import {
  Building2,
  MapPin,
  DollarSign,
  Ruler,
  Calendar,
  CheckCircle,
  XCircle,
  Tag,
  AlertTriangle,
  RotateCcw,
} from "lucide-react";
import {
  useOfficeSpaceDetail,
  useUpdateListingStatus,
  useReviewRestoreRequest,
} from "@/services/hooks/useOfficeSpaceAdmin";
import OfficeSpaceStatusBadge from "../OfficeSpaceStatusBadge";
import OfficeSpacePhotoGallery from "../OfficeSpacePhotoGallery";
import ArchiveReasonModal, { ReasonModalMode } from "../components/ArchiveReasonModal";
import Button from "@/components/ui/button/Button";
import BackToListButton from "@/components/ui/BackToListButton";
import FullScreenSpinner from "@/components/ui/FullScreenSpinner";
import ErrorState from "@/components/common/ErrorState";
import { formatDate } from "@/services/utils/dateUtils";
import { stripHtmlToPlainText } from "@/services/utils/htmlUtils";
import { showToast } from "@/services/utils/toast";

interface ViewDetailsProps {
  id: string;
}

const STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "DRAFT", label: "Draft" },
  { value: "PENDING_REVIEW", label: "Pending Review" },
  { value: "INACTIVE", label: "Inactive" },
  { value: "RENTED", label: "Rented" },
  { value: "ARCHIVED", label: "Archived" },
  { value: "INAPPROPRIATE", label: "Inappropriate" },
];

const RECOGNIZED_AMENITY_LABELS = [
  "furnished",
  "kitchen",
  "air conditioning",
  "a/c",
  "high-speed internet",
  "high speed internet",
  "conference rooms",
  "conference room",
  "restrooms",
  "restroom",
  "elevator",
  "security system",
  "wheelchair accessible",
  "utilities included",
  "parking",
  "parking lot",
];

export default function OfficeSpaceViewDetails({ id }: ViewDetailsProps) {
  const { data, isLoading, error, refetch } = useOfficeSpaceDetail(id);
  const updateStatusMutation = useUpdateListingStatus();
  const reviewRestoreMutation = useReviewRestoreRequest();
  const [reasonModalMode, setReasonModalMode] = React.useState<ReasonModalMode | null>(null);
  const [reviewNote, setReviewNote] = React.useState("");

  if (isLoading) {
    return <FullScreenSpinner isVisible={true} message="Loading listing details..." />;
  }

  if (error) {
    return (
      <ErrorState
        message={`Error loading listing: ${(error as Error).message}`}
        onRetry={() => refetch()}
      />
    );
  }

  if (!data?.success || !data.data) {
    return <ErrorState message="Listing not found" showRetryButton={false} />;
  }

  const listing = data.data;

  const rawAmenities = Array.isArray(listing.amenities) ? listing.amenities : [];
  const hasTag = (tag: string) =>
    rawAmenities.some((a) => typeof a === "string" && a.toLowerCase() === tag.toLowerCase());

  const hasParking = Boolean(
    (listing.parkingSpaces !== null && listing.parkingSpaces !== undefined && listing.parkingSpaces > 0) ||
    (listing.numParkingSpots !== null && listing.numParkingSpots !== undefined && listing.numParkingSpots > 0) ||
    hasTag("parking lot") ||
    hasTag("parking")
  );

  const standardAmenities: Array<{ label: string; enabled: boolean }> = [
    { label: "Furnished", enabled: Boolean(listing.isFurnished || hasTag("Furnished")) },
    { label: "Kitchen", enabled: Boolean(listing.hasKitchen || hasTag("Kitchen")) },
    { label: "A/C", enabled: Boolean(listing.hasAC || hasTag("Air conditioning") || hasTag("A/C")) },
    { label: "High-Speed Internet", enabled: Boolean(listing.hasHighSpeedInternet || hasTag("High-speed internet") || hasTag("High Speed Internet")) },
    { label: "Conference Rooms", enabled: Boolean(listing.hasConferenceRooms || hasTag("Conference rooms") || hasTag("Conference room")) },
    { label: "Restrooms", enabled: Boolean(listing.hasRestrooms || (listing.numRestrooms != null && listing.numRestrooms > 0) || hasTag("Restrooms") || hasTag("Restroom")) },
    { label: "Elevator", enabled: Boolean(listing.hasElevator || hasTag("Elevator")) },
    { label: "Security System", enabled: Boolean(listing.hasSecuritySystem || hasTag("Security system")) },
    { label: "Wheelchair Accessible", enabled: Boolean(listing.isWheelchairAccessible || hasTag("Wheelchair accessible")) },
    { label: "Utilities Included", enabled: Boolean(listing.utilitiesIncluded || hasTag("Utilities included")) },
    { label: "Parking lot", enabled: hasParking },
  ];

  const customAmenityTags = rawAmenities.filter(
    (a) => typeof a === "string" && !RECOGNIZED_AMENITY_LABELS.includes(a.toLowerCase())
  );

  const cleanDescription = stripHtmlToPlainText(listing.description);

  const handleStatusChange = async (newStatus: string) => {
    if (newStatus === "ARCHIVED" || newStatus === "INAPPROPRIATE") {
      setReasonModalMode(newStatus as ReasonModalMode);
      return;
    }
    try {
      await updateStatusMutation.mutateAsync({ id, status: newStatus });
      showToast.success("Status Updated", "Listing status updated successfully");
    } catch {
      showToast.error("Update Failed", "Failed to update listing status");
    }
  };

  const handleConfirmReasonModal = async (reason: string, flaggedPhotoIds?: string[]) => {
    if (!reasonModalMode) return;
    const isInappropriate = reasonModalMode === "INAPPROPRIATE";
    try {
      await updateStatusMutation.mutateAsync({
        id,
        status: reasonModalMode,
        reason,
        flaggedPhotoIds,
      });
      setReasonModalMode(null);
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
  };

  const handleReviewRestore = async (action: "APPROVE" | "REJECT") => {
    try {
      await reviewRestoreMutation.mutateAsync({
        id,
        action,
        note: reviewNote.trim() || undefined,
      });
      setReviewNote("");
      showToast.success(
        action === "APPROVE" ? "Restore Approved" : "Restore Rejected",
        action === "APPROVE"
          ? "Listing has been restored to Drafts."
          : "Restore request has been rejected."
      );
    } catch {
      showToast.error("Review Failed", "Failed to process restore request");
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <BackToListButton href="/admin/office-spaces" preserveState />
        <div className="flex items-center gap-3">
          {(listing.isScraped || listing.scrape) && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-purple-100 text-purple-700 dark:bg-purple-900/40 dark:text-purple-300">
              Scraped
            </span>
          )}
          <OfficeSpaceStatusBadge status={listing.status} />
          <select
            value={listing.status}
            onChange={(e) => handleStatusChange(e.target.value)}
            className="text-sm border border-gray-300 rounded-lg px-3 py-2 dark:border-gray-600 dark:bg-gray-800 dark:text-white"
          >
            {STATUS_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">
          {listing.title}
        </h1>
        {(() => {
          const cityStateZip = [
            listing.city,
            [listing.state, listing.zipCode].filter(Boolean).join(" ")
          ].filter(Boolean).join(", ");
          const loc = [
            listing.address,
            cityStateZip || (listing as any).address2 || ""
          ].filter(Boolean).join(", ") || (listing as any).address2 || listing.address || "";
          if (!loc) return null;
          return (
            <p className="text-gray-500 dark:text-gray-400 flex items-center gap-1 mt-1">
              <MapPin className="w-4 h-4" />
              {loc}
            </p>
          );
        })()}
      </div>

      {listing.photos && listing.photos.length > 0 && (
        <OfficeSpacePhotoGallery photos={listing.photos} />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6 min-w-0">
          {(listing.archiveReason || listing.restoreRequestStatus) && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 dark:border-amber-800/60 dark:bg-amber-900/10 space-y-4">
              {listing.archiveReason && (
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-amber-600 mt-0.5 shrink-0" />
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-amber-900 dark:text-amber-200">
                      Admin Archive Reason
                    </h3>
                    <p className="text-sm text-amber-800 dark:text-amber-300 mt-1 whitespace-pre-wrap break-words">
                      {listing.archiveReason}
                    </p>
                  </div>
                </div>
              )}

              {listing.restoreRequestStatus === "PENDING" && (
                <div className="border-t border-amber-200 dark:border-amber-800/60 pt-4 space-y-3">
                  <div className="flex items-start gap-3">
                    <RotateCcw className="w-5 h-5 text-blue-600 mt-0.5 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-sm font-semibold text-gray-900 dark:text-white">
                          Pending Restore Request from Landlord
                        </h4>
                        {listing.restoreRequestedAt && (
                          <span className="text-xs text-gray-500">
                            {formatDate(listing.restoreRequestedAt)}
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-700 dark:text-gray-300 mt-1 whitespace-pre-wrap break-words">
                        {listing.restoreRequestReason}
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2 pl-8">
                    <input
                      type="text"
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Optional note for the landlord..."
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-white"
                    />
                    <div className="flex items-center gap-2">
                      <Button
                        size="sm"
                        disabled={reviewRestoreMutation.isPending}
                        onClick={() => handleReviewRestore("APPROVE")}
                      >
                        Approve Restore
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={reviewRestoreMutation.isPending}
                        onClick={() => handleReviewRestore("REJECT")}
                      >
                        Reject Request
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {listing.restoreRequestStatus === "REJECTED" && (
                <div className="border-t border-amber-200 dark:border-amber-800/60 pt-3 text-xs text-red-700 dark:text-red-300">
                  Last restore request was rejected
                  {listing.restoreReviewNote ? `: ${listing.restoreReviewNote}` : "."}
                </div>
              )}
            </div>
          )}

          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] overflow-hidden">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-3">
              Description
            </h3>
            <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap break-words">
              {cleanDescription || "No description provided."}
            </p>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Property Details
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
              <DetailItem
                icon={<Building2 className="w-4 h-4" />}
                label="Source"
                value={listing.isScraped || listing.scrape ? "Scraped" : "Manual / Direct"}
              />
              <DetailItem
                icon={<Building2 className="w-4 h-4" />}
                label="Type"
                value={listing.propertyType}
              />
              <DetailItem
                icon={<Tag className="w-4 h-4" />}
                label="Listing Type"
                value={listing.listingType === "for_sale" ? "For sale" : "For rent"}
              />
              {listing.squareFootage != null && listing.squareFootage > 0 && (
                <DetailItem
                  icon={<Ruler className="w-4 h-4" />}
                  label="Size"
                  value={`${listing.squareFootage.toLocaleString()} sq ft`}
                />
              )}
              {listing.monthlyRent != null && listing.monthlyRent > 0 && (
                <DetailItem
                  icon={<DollarSign className="w-4 h-4" />}
                  label={listing.listingType === "for_sale" ? "Sale Price" : "Monthly Rent"}
                  value={`$${listing.monthlyRent.toLocaleString()}`}
                />
              )}
              {listing.leaseTermMin && (
                <DetailItem
                  icon={<Calendar className="w-4 h-4" />}
                  label="Lease Term"
                  value={listing.leaseTermMax ? `${listing.leaseTermMin}-${listing.leaseTermMax} months` : `${listing.leaseTermMin} months`}
                />
              )}
              {listing.numExamRooms != null && (
                <DetailItem label="Exam Rooms" value={String(listing.numExamRooms)} />
              )}
              {listing.numOffices != null && (
                <DetailItem label="Offices" value={String(listing.numOffices)} />
              )}
              {listing.numRestrooms != null && (
                <DetailItem label="Restrooms" value={String(listing.numRestrooms)} />
              )}
              {listing.numParkingSpots != null && (
                <DetailItem label="Parking" value={`${listing.numParkingSpots} spots`} />
              )}
              {listing.availableFrom && (
                <DetailItem
                  label="Available"
                  value={formatDate(listing.availableFrom)}
                />
              )}
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Amenities
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {standardAmenities.map(({ label, enabled }) => (
                <div key={label} className="flex items-center gap-2">
                  {enabled ? (
                    <CheckCircle className="w-4 h-4 text-green-500 shrink-0" />
                  ) : (
                    <XCircle className="w-4 h-4 text-gray-300 shrink-0" />
                  )}
                  <span
                    className={`text-sm ${
                      enabled
                        ? "text-gray-900 dark:text-white"
                        : "text-gray-400"
                    }`}
                  >
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {customAmenityTags.length > 0 && (
            <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                Additional Tags & Specialties
              </h3>
              <div className="flex flex-wrap gap-2">
                {customAmenityTags.map((amenity, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-3 py-1 text-xs font-medium bg-blue-50 text-blue-700 rounded-full dark:bg-blue-900/30 dark:text-blue-300"
                  >
                    {amenity}
                  </span>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Quick Info
            </h3>
            <div className="space-y-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Status</span>
                <OfficeSpaceStatusBadge status={listing.status} />
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Listed</span>
                <span className="text-gray-900 dark:text-white">
                  {formatDate(listing.createdAt)}
                </span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-gray-500">Last Updated</span>
                <span className="text-gray-900 dark:text-white">
                  {formatDate(listing.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
              Landlord
            </h3>
            <p className="text-sm text-gray-500">
              ID: {listing.landlordId || "Unassigned"}
            </p>
          </div>
        </div>
      </div>

      <ArchiveReasonModal
        isOpen={Boolean(reasonModalMode)}
        mode={reasonModalMode ?? "ARCHIVED"}
        listingTitle={listing.title}
        photos={listing.photos}
        isSubmitting={updateStatusMutation.isPending}
        onClose={() => setReasonModalMode(null)}
        onConfirm={handleConfirmReasonModal}
      />
    </div>
  );
}

function DetailItem({
  icon,
  label,
  value,
}: {
  icon?: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-2">
      {icon && (
        <div className="mt-0.5 text-gray-400">{icon}</div>
      )}
      <div>
        <p className="text-xs text-gray-500">{label}</p>
        <p className="text-sm font-medium text-gray-900 dark:text-white">{value}</p>
      </div>
    </div>
  );
}
