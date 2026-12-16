"use client";

import React, { useState, useEffect } from "react";
import { X, Archive, ShieldAlert, Check } from "lucide-react";
import Button from "@/components/ui/button/Button";
import { OfficeSpacePhoto } from "@/services/types/officeSpace";

export type ReasonModalMode = "ARCHIVED" | "INAPPROPRIATE";

interface ArchiveReasonModalProps {
  isOpen: boolean;
  mode?: ReasonModalMode;
  listingTitle?: string;
  photos?: OfficeSpacePhoto[] | null;
  isSubmitting?: boolean;
  onClose: () => void;
  onConfirm: (reason: string, flaggedPhotoIds?: string[]) => Promise<void> | void;
}

export default function ArchiveReasonModal({
  isOpen,
  mode = "ARCHIVED",
  listingTitle,
  photos,
  isSubmitting = false,
  onClose,
  onConfirm,
}: ArchiveReasonModalProps) {
  const [reason, setReason] = useState("");
  const [flaggedPhotoIds, setFlaggedPhotoIds] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const isInappropriate = mode === "INAPPROPRIATE";
  const photoList = Array.isArray(photos) ? photos : [];

  useEffect(() => {
    if (isOpen) {
      setReason("");
      setFlaggedPhotoIds([]);
      setError(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const togglePhoto = (photoId: string) => {
    setFlaggedPhotoIds((prev) =>
      prev.includes(photoId)
        ? prev.filter((id) => id !== photoId)
        : [...prev, photoId]
    );
    if (error) setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = reason.trim();
    if (isInappropriate) {
      if (!trimmed && flaggedPhotoIds.length === 0) {
        setError("Please provide a reason or select at least one inappropriate image.");
        return;
      }
    } else if (!trimmed) {
      setError("Please provide a reason for archiving this listing.");
      return;
    }
    setError(null);
    await onConfirm(trimmed, flaggedPhotoIds);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900">
        <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800 shrink-0">
          <div className="flex items-center gap-2">
            {isInappropriate ? (
              <ShieldAlert className="w-5 h-5 text-red-600" />
            ) : (
              <Archive className="w-5 h-5 text-amber-600" />
            )}
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              {isInappropriate ? "Mark Listing as Inappropriate" : "Archive Listing"}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close modal"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
          {listingTitle && (
            <p className="text-sm text-gray-600 dark:text-gray-300">
              {isInappropriate ? (
                <>
                  You are marking{" "}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    &ldquo;{listingTitle}&rdquo;
                  </span>{" "}
                  as inappropriate. It will be unpublished until the requested changes are made, and the landlord will be notified by email from the Support Team.
                </>
              ) : (
                <>
                  You are archiving{" "}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    &ldquo;{listingTitle}&rdquo;
                  </span>
                  . The property owner will see this reason and will need admin approval to restore it.
                </>
              )}
            </p>
          )}

          {isInappropriate && photoList.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
                  Flag Inappropriate Images (need to be removed/changed)
                </label>
                {flaggedPhotoIds.length > 0 && (
                  <span className="text-xs font-medium text-red-600 dark:text-red-400">
                    {flaggedPhotoIds.length} selected
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-56 overflow-y-auto p-1">
                {photoList.map((photo, idx) => {
                  const isChecked = flaggedPhotoIds.includes(photo.id);
                  return (
                    <label
                      key={photo.id}
                      className={`group relative cursor-pointer rounded-lg border-2 overflow-hidden transition-all ${
                        isChecked
                          ? "border-red-500 ring-2 ring-red-500/30"
                          : "border-gray-200 dark:border-gray-700 hover:border-gray-300"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={() => togglePhoto(photo.id)}
                        disabled={isSubmitting}
                        className="sr-only"
                      />
                      <img
                        src={photo.url}
                        alt={photo.caption || `Listing image ${idx + 1}`}
                        className="h-28 w-full object-cover"
                      />
                      <div
                        className={`flex items-center justify-between px-2 py-1.5 text-xs ${
                          isChecked
                            ? "bg-red-50 text-red-700 dark:bg-red-900/30 dark:text-red-300 font-medium"
                            : "bg-gray-50 text-gray-600 dark:bg-gray-800 dark:text-gray-300"
                        }`}
                      >
                        <span className="truncate">Image #{idx + 1}</span>
                        <span
                          className={`inline-flex items-center justify-center w-4 h-4 rounded border ${
                            isChecked
                              ? "bg-red-600 border-red-600 text-white"
                              : "border-gray-400 bg-white dark:bg-gray-900"
                          }`}
                        >
                          {isChecked && <Check className="w-3 h-3" />}
                        </span>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label
              htmlFor="archive-reason-input"
              className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1.5"
            >
              {isInappropriate ? "Reason / Requested Changes" : "Reason for archiving"}{" "}
              {(!isInappropriate || photoList.length === 0) && (
                <span className="text-red-500">*</span>
              )}
            </label>
            <textarea
              id="archive-reason-input"
              rows={4}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
                if (error) setError(null);
              }}
              placeholder={
                isInappropriate
                  ? "e.g., Please remove the flagged images, update misleading property details..."
                  : "e.g., Duplicate listing, missing required property verification, policy violation..."
              }
              className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm text-gray-900 focus:border-blue-500 focus:outline-none dark:border-gray-700 dark:bg-gray-800 dark:text-white"
              disabled={isSubmitting}
            />
            {error && <p className="mt-1 text-xs text-red-500">{error}</p>}
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <Button
              type="button"
              variant="outline"
              size="default"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              size="default"
              className="whitespace-nowrap"
              disabled={isSubmitting}
            >
              {isSubmitting
                ? isInappropriate
                  ? "Updating & Notifying..."
                  : "Archiving..."
                : isInappropriate
                  ? "Mark Inappropriate & Notify"
                  : "Archive Listing"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
