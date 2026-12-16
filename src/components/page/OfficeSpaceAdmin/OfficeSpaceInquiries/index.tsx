"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  Search,
  SlidersHorizontal,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from "lucide-react";
import Button from "@/components/ui/button/Button";
import OfficeSpaceStatusBadge from "../OfficeSpaceStatusBadge";
import OfficeSpaceEmptyState from "../OfficeSpaceEmptyState";
import { useOfficeSpaceInquiries } from "@/services/hooks/useOfficeSpaceAdmin";
import {
  InquiryStatus,
  InquiryType,
  ListingInquiry,
  OfficeSpaceInquiryFilters,
} from "@/services/types/officeSpace";
import { formatDate } from "@/services/utils/dateUtils";

interface OfficeSpaceInquiriesListProps {
  currentPage: number;
  onPageChange: (page: number) => void;
}

const INQUIRY_TYPE_LABELS: Record<string, string> = {
  GENERAL: "General",
  TOUR_REQUEST: "Tour Request",
  APPLICATION: "Application",
  QUESTION: "Question",
};

const STATUS_OPTIONS = [
  { value: "", label: "All Statuses" },
  { value: InquiryStatus.NEW, label: "New" },
  { value: InquiryStatus.PENDING, label: "Pending" },
  { value: InquiryStatus.CONTACTED, label: "Contacted" },
  { value: InquiryStatus.TOUR_SCHEDULED, label: "Tour Scheduled" },
  { value: InquiryStatus.APPLICATION_RECEIVED, label: "Application Received" },
  { value: InquiryStatus.CLOSED, label: "Closed" },
];

const TYPE_OPTIONS = [
  { value: "", label: "All Types" },
  { value: InquiryType.GENERAL, label: "General" },
  { value: InquiryType.TOUR_REQUEST, label: "Tour Request" },
  { value: InquiryType.APPLICATION, label: "Application" },
  { value: InquiryType.QUESTION, label: "Question" },
];

const OfficeSpaceInquiriesList: React.FC<OfficeSpaceInquiriesListProps> = ({
  currentPage,
  onPageChange,
}) => {
  const [searchInput, setSearchInput] = useState("");
  const [cityInput, setCityInput] = useState("");
  const [stateInput, setStateInput] = useState("");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [selectedInquiry, setSelectedInquiry] = useState<ListingInquiry | null>(null);

  const [filters, setFilters] = useState<OfficeSpaceInquiryFilters>({
    page: currentPage,
    limit: 10,
  });

  useEffect(() => {
    setFilters((prev) => ({ ...prev, page: currentPage }));
  }, [currentPage]);

  // Debounce text filters (search, city, state)
  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => ({
        ...prev,
        page: 1,
        search: searchInput.trim() || undefined,
        city: cityInput.trim() || undefined,
        state: stateInput.trim() || undefined,
      }));
      onPageChange(1);
    }, 300);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput, cityInput, stateInput]);

  const { data, isLoading, refetch } = useOfficeSpaceInquiries(filters);

  const hasActiveFilters = Boolean(
    filters.search || filters.status || filters.inquiryType || filters.city || filters.state
  );

  const clearAllFilters = () => {
    setSearchInput("");
    setCityInput("");
    setStateInput("");
    setFilters({ page: 1, limit: filters.limit ?? 10 });
    onPageChange(1);
  };

  const handleFilterChange = (key: keyof OfficeSpaceInquiryFilters, value: string) => {
    setFilters((prev) => ({
      ...prev,
      page: 1,
      [key]: value || undefined,
    }));
    onPageChange(1);
  };

  const metaData = data?.metaData;
  const inquiries = data?.data ?? [];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
      {/* Header & Filters */}
      <div className="border-b border-gray-200 dark:border-gray-800 px-6 py-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
              Inquiries
            </h2>
            <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
              {isLoading ? "Loading..." : `${metaData?.totalCount ?? inquiries.length} total inquiries`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search name, email, city, state..."
                value={searchInput}
                onChange={(e) => setSearchInput(e.target.value)}
                className="pl-10 pr-4 py-2 text-sm border border-gray-300 rounded-lg dark:border-gray-600 dark:bg-gray-800 dark:text-white w-64"
              />
            </div>

            <div className="relative">
              <Button
                variant={isFilterOpen ? "default" : "outline"}
                size="sm"
                onClick={() => setIsFilterOpen(!isFilterOpen)}
                startIcon={<SlidersHorizontal className="w-4 h-4" />}
              >
                Filters
              </Button>
              {isFilterOpen && (
                <div className="absolute right-0 top-full mt-2 w-72 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-50 p-4 space-y-3">
                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Status
                    </label>
                    <select
                      value={filters.status || ""}
                      onChange={(e) => handleFilterChange("status", e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                    >
                      {STATUS_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                      Inquiry Type
                    </label>
                    <select
                      value={filters.inquiryType || ""}
                      onChange={(e) => handleFilterChange("inquiryType", e.target.value)}
                      className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                    >
                      {TYPE_OPTIONS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        City
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Austin"
                        value={cityInput}
                        onChange={(e) => setCityInput(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 dark:text-gray-300 mb-1">
                        State
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. TX"
                        value={stateInput}
                        onChange={(e) => setStateInput(e.target.value)}
                        className="w-full rounded-lg border border-gray-300 px-2.5 py-1.5 text-sm dark:border-gray-600 dark:bg-gray-900 dark:text-white"
                      />
                    </div>
                  </div>

                  {hasActiveFilters && (
                    <button
                      type="button"
                      onClick={clearAllFilters}
                      className="text-sm text-red-500 hover:text-red-700 pt-1"
                    >
                      Clear all filters
                    </button>
                  )}
                </div>
              )}
            </div>

            {hasActiveFilters && (
              <Button variant="ghost" size="sm" onClick={clearAllFilters}>
                Clear
              </Button>
            )}

            <Button
              variant="ghost"
              size="sm"
              onClick={() => refetch()}
              startIcon={<RotateCw className={`w-4 h-4 ${isLoading ? "animate-spin" : ""}`} />}
            >
              Refresh
            </Button>
          </div>
        </div>
      </div>

      {/* Table Content */}
      {isLoading ? (
        <div className="flex items-center justify-center py-16">
          <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-200 border-t-blue-500" />
        </div>
      ) : inquiries.length === 0 ? (
        <OfficeSpaceEmptyState
          title="No inquiries found"
          description={
            hasActiveFilters
              ? "No inquiries match your current filters."
              : "Inquiries from potential tenants will appear here."
          }
        />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-white/[0.02]">
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Sender
                </th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Contact
                </th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Location
                </th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Listing
                </th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Status
                </th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date
                </th>
                <th className="px-6 py-3 text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 dark:divide-gray-800">
              {inquiries.map((inquiry) => (
                <tr
                  key={inquiry.id}
                  className="hover:bg-gray-50 dark:hover:bg-white/[0.02] transition-colors"
                >
                  <td className="px-6 py-4">
                    <p className="text-sm font-medium text-gray-900 dark:text-white">
                      {inquiry.senderName}
                    </p>
                    {inquiry.company && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {inquiry.company}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-900 dark:text-white">
                      {inquiry.senderEmail}
                    </p>
                    {inquiry.senderPhone && (
                      <p className="text-xs text-gray-500 dark:text-gray-400">
                        {inquiry.senderPhone}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm text-gray-700 dark:text-gray-300">
                      {[inquiry.city, inquiry.state].filter(Boolean).join(", ") || "—"}
                    </p>
                  </td>
                  <td className="px-6 py-4 max-w-[200px]">
                    <Link
                      href={`/admin/office-spaces/${inquiry.listingId}`}
                      className="text-sm font-medium text-blue-600 hover:underline dark:text-blue-400 line-clamp-1"
                    >
                      {inquiry.listing?.title || `${inquiry.listingId.slice(0, 8)}...`}
                    </Link>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-700 dark:text-gray-300 whitespace-nowrap">
                      {INQUIRY_TYPE_LABELS[inquiry.inquiryType] || inquiry.inquiryType}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <OfficeSpaceStatusBadge status={inquiry.status} />
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-xs text-gray-500 dark:text-gray-400">
                    {formatDate(inquiry.createdAt)}
                  </td>
                  <td className="px-6 py-4">
                    <span title="View message">
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setSelectedInquiry(inquiry)}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      {metaData && metaData.totalPages > 1 && (
        <div className="flex items-center justify-between border-t border-gray-200 dark:border-gray-800 px-6 py-4">
          <p className="text-sm text-gray-500">
            Page {metaData.page} of {metaData.totalPages} ({metaData.totalCount} total)
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage <= 1}
              onClick={() => onPageChange(currentPage - 1)}
              startIcon={<ChevronLeft className="w-4 h-4" />}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={currentPage >= metaData.totalPages}
              onClick={() => onPageChange(currentPage + 1)}
              endIcon={<ChevronRight className="w-4 h-4" />}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Inquiry Detail Modal */}
      {selectedInquiry && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white shadow-xl dark:border-gray-800 dark:bg-gray-900">
            <div className="flex items-center justify-between border-b border-gray-200 px-6 py-4 dark:border-gray-800">
              <div>
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                  Inquiry from {selectedInquiry.senderName}
                </h3>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {formatDate(selectedInquiry.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedInquiry(null)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 dark:hover:bg-gray-800"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4 text-sm">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-xs text-gray-500">Email</span>
                  <p className="font-medium text-gray-900 dark:text-white break-all">
                    {selectedInquiry.senderEmail}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Phone</span>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {selectedInquiry.senderPhone || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Company</span>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {selectedInquiry.company || "—"}
                  </p>
                </div>
                <div>
                  <span className="text-xs text-gray-500">Location</span>
                  <p className="font-medium text-gray-900 dark:text-white">
                    {[selectedInquiry.city, selectedInquiry.state].filter(Boolean).join(", ") || "—"}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-xs text-gray-500">Message</span>
                <p className="mt-1 rounded-lg bg-gray-50 p-3 text-gray-700 dark:bg-gray-800 dark:text-gray-300 whitespace-pre-wrap break-words">
                  {selectedInquiry.message || "No message provided"}
                </p>
              </div>

              {selectedInquiry.response && (
                <div>
                  <span className="text-xs text-gray-500">Response</span>
                  <p className="mt-1 rounded-lg bg-blue-50 p-3 text-gray-700 dark:bg-blue-900/20 dark:text-gray-300 whitespace-pre-wrap break-words">
                    {selectedInquiry.response}
                  </p>
                </div>
              )}

              <div className="flex justify-end pt-2">
                <Button variant="outline" size="sm" onClick={() => setSelectedInquiry(null)}>
                  Close
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default OfficeSpaceInquiriesList;
