"use client";
import React, { useEffect, useRef, useState, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { useSidebar } from "../context/SidebarContext";
import { usePermissions } from "../context/PermissionProvider";
import { useUnlockRequestContext } from "../context/UnlockRequestContext";
import { usePendingSupervisorContext } from "../context/PendingSupervisorContext";
import { usePendingCampaignCounts } from "../hooks/usePendingCampaignCounts";
import { useOfficeSpaceCounts } from "../hooks/useOfficeSpaceCounts";
import { hasAnyModulePermission, hasPermission, hasGeneralAdminAccess } from "../utils/permissionUtils";
import { authUtils } from "../services/utils/authUtils";
import SidebarSkeleton from "../components/common/SidebarSkeleton";
import {
  ChevronDownIcon,
  GridIcon,
  GroupIcon,
  HorizontaLDots,
  PieChartIcon,
  UserCircleIcon,
  TaskIcon,
  ListIcon,
  IdCardIcon,
  HandShake,
  MailIcon,
  ChatIcon,
  ShootingStarIcon,
  DocsIcon,
  BoxIcon,
} from "../icons/index";
import { BriefcaseIcon, CareerLadderIcon, TicketIcon, BlogIcon, CouponIcon } from "../components/ui/icons/index";

type NavItem = {
  name: string;
  icon: React.ReactNode;
  path?: string;
  subItems?: {
    name: string;
    path: string;
    pro?: boolean;
    new?: boolean;
    requiredAction?: "view" | "add" | "edit" | "delete";
    /** Drives a pending-count badge on this submenu item */
    badgeType?:
      | "supervisors"
      | "medicalDirectors"
      | "preceptors"
      | "campaignsToPrepare"
      | "inquiries"
      | "officeSpaceListings"
      | "officeSpaceInquiries"
      | "officeSpaceLandlords"
      | "officeSpaceRegistrations"
      | "officeSpaceIngest";
  }[];
  permissionKey?:
    | "jobSeekers"
    | "employers"
    | "jobs"
    | "applications"
    | "careers"
    | "tickets"
    | "coupons"
    | "blog"
    | "medicalLibrary"
    // | "forum"
    | "unlockRequest"
    | "affiliates"
    | "campaigns";
  isAccessible?: boolean;
};

const navItems: NavItem[] = [
  {
    icon: <GridIcon />,
    name: "Dashboard",
    path: "/",
    isAccessible: true, // Dashboard is always accessible
    //subItems: [{ name: "Ecommerce", path: "/", pro: false }],
  },
  {
    icon: <GroupIcon />,
    name: "Job Seekers",
    path: "/admin/job-seekers",
    permissionKey: "jobSeekers",
  },
  {
    icon: <UserCircleIcon />,
    name: "Employers",
    path: "/admin/employers",
    permissionKey: "employers",
  },
  {
    icon: <TaskIcon />,
    name: "Applications",
    path: "/admin/applications",
    permissionKey: "applications",
    //subItems: [{ name: "Form Elements", path: "/form-elements", pro: false }],
  },
  {
    icon: <HandShake />,
    name: "Affiliates",
    path: "/admin/affiliates",
    permissionKey: "affiliates",
    subItems: [
      { name: "Partners", path: "/admin/affiliates/partners" },
      { name: "Links", path: "/admin/affiliates/links" },
    ],
  },
  {
    icon: <ChatIcon />,
    name: "Campaigns",
    path: "/admin/campaigns",
    permissionKey: "campaigns",
    subItems: [
      { name: "Custom Package Campaigns", path: "/admin/campaigns/managed", badgeType: "campaignsToPrepare" },
      { name: "Inquiries", path: "/admin/campaigns/inquiries", badgeType: "inquiries" },
      { name: "Customers", path: "/admin/campaigns/customers" },
      { name: "Self-Serve Plans", path: "/admin/campaigns/plans" },
      { name: "Coupons", path: "/admin/campaigns/coupons" },
      // Hidden while CAMPAIGN_MODERATION_FAIL_OPEN is true on the backend (nothing is held for review). Set NEXT_PUBLIC_SHOW_CAMPAIGN_FLAGS=true to show it again.
      ...(process.env.NEXT_PUBLIC_SHOW_CAMPAIGN_FLAGS === "true" ? [{ name: "Flagged Content", path: "/admin/campaigns/content-flags" }] : []),
    ],
  },
  {
    icon: <IdCardIcon />,
    name: "Find A Supervisor",
    path: "/admin/supervisors",
    isAccessible: true,
    subItems: [
      { name: "Supervisors", path: "/admin/supervisors", badgeType: "supervisors" },
      { name: "Medical Directors", path: "/admin/medical-directors", badgeType: "medicalDirectors" },
      { name: "Preceptors", path: "/admin/preceptors", badgeType: "preceptors" },
      { name: "Supervisees", path: "/admin/supervisees" },
      { name: "Preceptees", path: "/admin/preceptees" },
      { name: "Reviews", path: "/admin/supervision-reviews" },
      // Hourly (weekly) and monthly (Medical Director) payments, as tabs
      { name: "Payments", path: "/admin/supervision-payments" },
    ],
  },
  {
    icon: <BoxIcon />,
    name: "Office Spaces",
    isAccessible: true,
    subItems: [
      { name: "All Listings", path: "/admin/office-spaces", badgeType: "officeSpaceListings" },
      { name: "Inquiries", path: "/admin/office-spaces/inquiries", badgeType: "officeSpaceInquiries" },
      { name: "Landlords", path: "/admin/office-spaces/landlords", badgeType: "officeSpaceLandlords" },
      { name: "Registrations", path: "/admin/office-spaces/registrations", badgeType: "officeSpaceRegistrations" },
      { name: "Ingest Data", path: "/admin/office-space-ingest", badgeType: "officeSpaceIngest" },
    ],
  },
  {
    icon: <PieChartIcon />,
    name: "Forum Moderation",
    path: "/admin/forum-moderation",
    // permissionKey: "forum",
  },
  {
    icon: <BriefcaseIcon />,
    name: "Jobs",
    path: "/admin/jobs",
    permissionKey: "jobs",
    subItems: [
      { name: "All Jobs", path: "/admin/jobs", requiredAction: "view" },
      { name: "Add New", path: "/admin/jobs/create-job/", requiredAction: "add" },
      { name: "Batch API Jobs", path: "/admin/batch-api-jobs", requiredAction: "view" },
    ],
  },
  {
    icon: <BlogIcon />,
    name: "Blog",
    path: "/admin/blog",
    permissionKey: "blog",
    subItems: [
      { name: "All Posts", path: "/admin/blog", requiredAction: "view" },
      { name: "Add New", path: "/admin/blog/add-new", requiredAction: "add" },
      { name: "Categories", path: "/admin/blog/categories", requiredAction: "view" },
      { name: "Tags", path: "/admin/blog/tags", requiredAction: "view" },
      { name: "Archives", path: "/admin/blog/archives", requiredAction: "view" },
    ],
  },
  {
    icon: <BlogIcon />,
    name: "Medical Library",
    path: "/admin/medical-library",
    permissionKey: "medicalLibrary",
    subItems: [
      { name: "All Topics", path: "/admin/medical-library", requiredAction: "view" },
      { name: "Add New", path: "/admin/medical-library/add-new", requiredAction: "add" },
      { name: "Imports", path: "/admin/medical-library/scraper-runs", requiredAction: "view" },
    ],
  },

  {
    icon: <MailIcon />,
    name: "Newsletter Manager",
    path: "/admin/newsletters",
    isAccessible: true,
    subItems: [
      { name: "All Newsletters", path: "/admin/newsletters" },
      { name: "Create New", path: "/admin/newsletters/create" },
      { name: "Contacts", path: "/admin/newsletters/contacts" },
      { name: "Job Seeker Newsletter", path: "/admin/newsletters/job-seeker" },
    ],
  },
  {
    icon: <DocsIcon />,
    name: "Legal Documents",
    path: "/admin/legal/privacy-policy",
    isAccessible: true,
    subItems: [
      { name: "Privacy Policy", path: "/admin/legal/privacy-policy" },
      { name: "Terms of Use", path: "/admin/legal/terms-of-use" },
    ],
  },
  {
    icon: <PieChartIcon />,
    name: "Analytics",
    subItems: [
      { name: "Traffic Analytics", path: "/admin/analytics/page-visits", pro: false },
      { name: "Ad Campaigns", path: "/admin/analytics/ad-campaigns", pro: false },
      { name: "Job Search Analytics", path: "/admin/analytics/job-search", pro: false },
      { name: "API Metrics", path: "/admin/analytics/api-metrics", pro: false },
      { name: "Search Console", path: "/admin/gsc", pro: false },
    ],
  },
  {
    icon: <CareerLadderIcon />,
    name: "Careers",
    path: "/admin/careers", // /admin/careers
    permissionKey: "careers",
    //subItems: [{ name: "Form Elements", path: "/form-elements", pro: false }],
  },

  {
    icon: <MailIcon />,
    name: "Email Campaigns",
    path: "/admin/email-campaign-settings",
    isAccessible: true,
  },

  {
    icon: <TicketIcon />,
    name: "Tickets",
    path: "/admin/comming-soon", // /admin/tickets
    permissionKey: "tickets",
    //subItems: [{ name: "Form Elements", path: "/form-elements", pro: false }],
  },
  {
    icon: <CouponIcon />,
    name: "Coupons",
    path: "/admin/coupons",
    permissionKey: "coupons",
    //subItems: [{ name: "Form Elements", path: "/form-elements", pro: false }],
  },
  {
    icon: <ListIcon />,
    name: "Plans",
    path: "/admin/plans",
  },
  {
    icon: <IdCardIcon />,
    name: "Unlock Requests",
    path: "/admin/unlock-requests",
    permissionKey: "unlockRequest",
    //subItems: [{ name: "Form Elements", path: "/form-elements", pro: false }],
  },
  {
    icon: <DocsIcon />,
    name: "Document Verifications",
    path: "/admin/document-verifications",
    // No permissionKey — accessible to any authenticated admin, matching the
    // backend's auth(["admin"]) gate (no granular permission scoping yet).
  },
  {
    icon: <ShootingStarIcon />,
    name: "SEO Health",
    path: "/admin/seo-health",
    isAccessible: true,
  },
  {
    icon: <TaskIcon />,
    name: "Indexing Logs",
    path: "/admin/indexing-logs",
    isAccessible: true,
  },
];

const othersItems: NavItem[] = [
  {
    icon: <PieChartIcon />,
    name: "Charts",
    subItems: [
      { name: "Line Chart", path: "/line-chart", pro: false },
      { name: "Bar Chart", path: "/bar-chart", pro: false },
    ],
  },
];

const AppSidebar: React.FC = () => {
  const { isExpanded, isMobileOpen, isHovered, setIsHovered } = useSidebar();
  const { permissions } = usePermissions();

  // Safely get unlock request context (may not be available during initial render)
  let pendingCount = 0;
  try {
    const unlockContext = useUnlockRequestContext();
    pendingCount = unlockContext.pendingCount;
  } catch (error) {
    // Context not available, use default value
    console.debug("[Sidebar] UnlockRequestContext not available");
  }

  let pendingSupervisorCount = 0;
  let pendingMedicalDirectorCount = 0;
  let pendingPreceptorCount = 0;
  try {
    const supervisorContext = usePendingSupervisorContext();
    pendingSupervisorCount = supervisorContext.pendingSupervisorCount;
    pendingMedicalDirectorCount = supervisorContext.pendingMedicalDirectorCount;
    pendingPreceptorCount = supervisorContext.pendingPreceptorCount;
  } catch (error) {
    console.debug("[Sidebar] PendingSupervisorContext not available");
  }

  const { newInquiryCount, toPrepareCount } = usePendingCampaignCounts(
    !!permissions && hasAnyModulePermission(permissions, "campaigns"),
  );

  const {
    officeSpaceListingsCount,
    officeSpaceInquiriesCount,
    officeSpaceLandlordsCount,
    officeSpaceRegistrationsCount,
    officeSpaceIngestCount,
  } = useOfficeSpaceCounts(!!permissions && hasGeneralAdminAccess(permissions));

  const pathname = usePathname();

  // Check if item is accessible based on permissions
  const isItemAccessible = (item: NavItem): boolean => {
    if (!permissions) {
      return false;
    }

    // Dashboard is always accessible to every authenticated admin
    if (item.path === "/" || item.path === "/admin") {
      return true;
    }

    // If item has explicit isAccessible, check general admin access first.
    // Users with only a single restricted module (e.g. affiliates-only) should
    // not see items that are "always accessible" for full admins.
    if (item.isAccessible !== undefined) {
      if (!item.isAccessible) return false;
      return hasGeneralAdminAccess(permissions);
    }

    if (item.permissionKey) {
      const hasModulePermission = hasAnyModulePermission(permissions, item.permissionKey);


      // Special handling for Unlock Requests - show if user is Super Admin
      if (item.permissionKey === "unlockRequest" && !hasModulePermission) {
        const user = typeof window !== "undefined" ? authUtils.getUser() : null;
        const isSuperAdmin = user?.adminRoleAccess?.roleName?.toLowerCase() === "super admin";
        if (isSuperAdmin) {
          return true;
        }
      }
      return hasModulePermission;
    }

    // Items with no permissionKey and no isAccessible flag: apply general access check
    // (e.g. Forum Moderation, which has no explicit permission but should not be visible
    // to restricted users such as affiliates-only admins)
    return hasGeneralAdminAccess(permissions);
  };

  const renderMenuItems = (allNavItems: NavItem[], menuType: "main" | "others") => (
    <ul className="flex flex-col gap-4">
      {allNavItems.map((nav, index) => {
        // Skip rendering if not accessible
        const accessible = isItemAccessible(nav);
        if (!accessible) {
          return null;
        }

        return (
          <li key={nav.name}>
            {nav.subItems ? (
              <button
                onClick={() => submenuToggle(index, menuType)}
                className={`menu-item group relative ${
                  // Highlight follows the current route, not the open state: the
                  // submenu can be auto-expanded (pending supervisors) on any page.
                  hasActiveSubItem(nav) ? "menu-item-active" : "menu-item-inactive"
                } cursor-pointer ${!isExpanded && !isHovered ? "lg:justify-center" : "lg:justify-start"}`}
              >
                <span
                  className={`${
                    hasActiveSubItem(nav) ? "menu-item-icon-active" : "menu-item-icon-inactive"
                  }`}
                >
                  {nav.icon}
                </span>
                {(isExpanded || isHovered || isMobileOpen) && <span className="menu-item-text">{nav.name}</span>}
                {(isExpanded || isHovered || isMobileOpen) && (
                  <ChevronDownIcon
                    className={`ml-auto w-5 h-5 transition-transform duration-200 ${
                      openSubmenu?.type === menuType && openSubmenu?.index === index ? "rotate-180" : ""
                    } ${hasActiveSubItem(nav) ? "text-brand-500" : ""}`}
                  />
                )}
              </button>
            ) : (
              nav.path && (
                <Link
                  href={nav.path}
                  className={`menu-item group relative ${
                    isActive(nav.path) ? "menu-item-active" : "menu-item-inactive"
                  } ${
                    nav.permissionKey === "unlockRequest" && pendingCount > 0
                      ? "!bg-[#006D36]/10 dark:!bg-[#006D36]/20 border-l-4 !border-[#006D36]"
                      : ""
                  }`}
                >
                  <span
                    className={`${isActive(nav.path) ? "menu-item-icon-active" : "menu-item-icon-inactive"} ${
                      nav.permissionKey === "unlockRequest" && pendingCount > 0 ? "!text-[#006D36]" : ""
                    }`}
                  >
                    {nav.icon}
                  </span>
                  {(isExpanded || isHovered || isMobileOpen) && (
                    <span
                      className={`menu-item-text ${
                        nav.permissionKey === "unlockRequest" && pendingCount > 0
                          ? "!text-[#006D36] !font-semibold"
                          : ""
                      }`}
                    >
                      {nav.name}
                    </span>
                  )}
                  {nav.permissionKey === "unlockRequest" &&
                    pendingCount > 0 &&
                    (isExpanded || isHovered || isMobileOpen) && (
                      <span className="ml-auto bg-[#006D36] text-white text-xs font-bold rounded-full px-2 py-0.5 min-w-[24px] text-center">
                        {pendingCount}
                      </span>
                    )}
                  {nav.permissionKey === "unlockRequest" &&
                    pendingCount > 0 &&
                    !isExpanded &&
                    !isHovered &&
                    !isMobileOpen && (
                      <span className="absolute -top-1 -right-1 bg-[#006D36] text-white text-xs font-bold rounded-full w-5 h-5 flex items-center justify-center">
                        {pendingCount > 9 ? "9+" : pendingCount}
                      </span>
                    )}
                </Link>
              )
            )}
            {nav.subItems && (isExpanded || isHovered || isMobileOpen) && (
              <div
                ref={(el) => {
                  subMenuRefs.current[`${menuType}-${index}`] = el;
                }}
                className="overflow-hidden transition-all duration-300"
                style={{
                  height:
                    openSubmenu?.type === menuType && openSubmenu?.index === index
                      ? `${subMenuHeight[`${menuType}-${index}`]}px`
                      : "0px",
                }}
              >
                <ul className="mt-2 space-y-1">
                  {nav.subItems
                    .filter((subItem) => {

                      // Filter submenu items based on required permissions
                      if (subItem.requiredAction && nav.permissionKey && permissions) {
                        const actionMap: Record<string, keyof (typeof permissions)[keyof typeof permissions]> = {
                          view: "view",
                          add: "create",
                          edit: "update",
                          delete: "delete",
                        };
                        const mappedAction = actionMap[subItem.requiredAction];
                        const hasRequiredPermission = hasPermission(permissions, nav.permissionKey, mappedAction);
                        if (hasRequiredPermission) return true;

                        // Same Super Admin bypass as the parent item (see isItemAccessible) —
                        // unlockRequest/medicalLibrary aren't yet in the DB role for other roles.
                        if (nav.permissionKey === "unlockRequest" || nav.permissionKey === "medicalLibrary") {
                          const user = typeof window !== "undefined" ? authUtils.getUser() : null;
                          return user?.adminRoleAccess?.roleName?.toLowerCase() === "super admin";
                        }

                        return false;
                      }

                      // If we have permissions loaded but no specific permission requirement, show the item
                      if (permissions && !subItem.requiredAction) {
                        return true;
                      }

                      // Always show subitems for explicitly accessible menu groups
                      if (nav.isAccessible && !subItem.requiredAction) {
                        return true;
                      }

                      // If we don't have permissions or are loading, don't show submenu items
                      return false;
                    })
                    .map((subItem) => {
                      // Pending verifications for this list, if it shows a badge.
                      const badgeCount =
                        subItem.badgeType === "supervisors"
                          ? pendingSupervisorCount
                          : subItem.badgeType === "medicalDirectors"
                            ? pendingMedicalDirectorCount
                            : subItem.badgeType === "preceptors"
                              ? pendingPreceptorCount
                              : subItem.badgeType === "campaignsToPrepare"
                                ? toPrepareCount
                                : subItem.badgeType === "inquiries"
                                  ? newInquiryCount
                                  : subItem.badgeType === "officeSpaceListings"
                                    ? officeSpaceListingsCount
                                    : subItem.badgeType === "officeSpaceInquiries"
                                      ? officeSpaceInquiriesCount
                                      : subItem.badgeType === "officeSpaceLandlords"
                                        ? officeSpaceLandlordsCount
                                        : subItem.badgeType === "officeSpaceRegistrations"
                                          ? officeSpaceRegistrationsCount
                                          : subItem.badgeType === "officeSpaceIngest"
                                            ? officeSpaceIngestCount
                                            : 0;
                      const plural = badgeCount !== 1 ? "s" : "";
                      const badgeLabel =
                        subItem.badgeType === "inquiries" || subItem.badgeType === "officeSpaceInquiries"
                          ? `${badgeCount} new ${badgeCount !== 1 ? "inquiries" : "inquiry"}`
                          : subItem.badgeType === "campaignsToPrepare"
                            ? `${badgeCount} campaign${plural} to prepare`
                            : subItem.badgeType === "officeSpaceListings"
                              ? `${badgeCount} listing${plural} needing review`
                              : subItem.badgeType === "officeSpaceLandlords"
                                ? `${badgeCount} landlord${plural}`
                                : subItem.badgeType === "officeSpaceRegistrations"
                                  ? `${badgeCount} unverified registration${plural}`
                                  : subItem.badgeType === "officeSpaceIngest"
                                    ? `${badgeCount} pending ingest record${plural}`
                                    : `${badgeCount} pending ${subItem.badgeType === "medicalDirectors" ? "medical director" : subItem.badgeType === "preceptors" ? "preceptor" : "supervisor"}${plural}`;
                      return (
                      <li key={subItem.name}>
                        <Link
                          href={subItem.path}
                          className={`menu-dropdown-item ${
                            isActive(subItem.path) ? "menu-dropdown-item-active" : "menu-dropdown-item-inactive"
                          } ${
                            badgeCount > 0
                              ? "!text-[#006D36] !font-semibold"
                              : ""
                          }`}
                        >
                          {subItem.name}
                          <span className="flex items-center gap-1 ml-auto">
                            {badgeCount > 0 && (
                              <span className="relative group/badge">
                                <span className="bg-[#006D36] text-white text-xs font-bold rounded-full px-2 py-0.5 min-w-[24px] text-center cursor-default">
                                  {badgeCount > 9 ? "9+" : badgeCount}
                                </span>
                                <span className="pointer-events-none absolute right-full top-1/2 -translate-y-1/2 mr-2 hidden group-hover/badge:block bg-gray-800 text-white text-xs rounded px-2 py-1 whitespace-nowrap z-50 shadow-lg">
                                  {badgeLabel}
                                </span>
                              </span>
                            )}
                            {subItem.new && (
                              <span
                                className={`ml-auto ${
                                  isActive(subItem.path) ? "menu-dropdown-badge-active" : "menu-dropdown-badge-inactive"
                                } menu-dropdown-badge `}
                              >
                                new
                              </span>
                            )}
                            {subItem.pro && (
                              <span
                                className={`ml-auto ${
                                  isActive(subItem.path) ? "menu-dropdown-badge-active" : "menu-dropdown-badge-inactive"
                                } menu-dropdown-badge `}
                              >
                                pro
                              </span>
                            )}
                          </span>
                        </Link>
                      </li>
                      );
                    })}
                </ul>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );

  const [openSubmenu, setOpenSubmenu] = useState<{
    type: "main" | "others";
    index: number;
  } | null>(null);
  const [subMenuHeight, setSubMenuHeight] = useState<Record<string, number>>({});
  const subMenuRefs = useRef<Record<string, HTMLDivElement | null>>({});
  // A managed campaign's own page (/admin/campaigns/managed/<id>) still belongs to "Managed campaigns".
  const isActive = useCallback(
    (path: string) =>
      path === pathname ||
      (path === "/admin/campaigns/managed" && !!pathname?.startsWith("/admin/campaigns/managed/")),
    [pathname],
  );
  const hasActiveSubItem = useCallback(
    (nav: NavItem) => nav.subItems?.some((subItem) => isActive(subItem.path)) ?? false,
    [isActive],
  );
  // Hide menu items until converted permissions exist so restricted roles
  // never flash Super Admin / isAccessible items on first paint.
  const showSidebarSkeleton = !permissions;

  useEffect(() => {
    let submenuMatched = false;
    ["main", "others"].forEach((menuType) => {
      const items = menuType === "main" ? navItems : othersItems;
      items.forEach((nav, index) => {
        // Only check accessible items
        if (!isItemAccessible(nav)) return;

        if (nav.subItems) {
          nav.subItems.forEach((subItem) => {
            if (isActive(subItem.path)) {
              setOpenSubmenu({
                type: menuType as "main" | "others",
                index,
              });
              submenuMatched = true;
            }
          });
        }
      });
    });

    if (!submenuMatched) {
      if (pendingSupervisorCount > 0 || pendingPreceptorCount > 0) {
        const supervisorMenuIndex = navItems.findIndex((item) => item.name === "Find A Supervisor");
        if (supervisorMenuIndex >= 0 && isItemAccessible(navItems[supervisorMenuIndex])) {
          setOpenSubmenu({ type: "main", index: supervisorMenuIndex });
          return;
        }
      }
      if (newInquiryCount > 0 || toPrepareCount > 0) {
        const campaignsMenuIndex = navItems.findIndex((item) => item.name === "Campaigns");
        if (campaignsMenuIndex >= 0 && isItemAccessible(navItems[campaignsMenuIndex])) {
          setOpenSubmenu({ type: "main", index: campaignsMenuIndex });
          return;
        }
      }
      setOpenSubmenu(null);
    }
  }, [pathname, isActive, permissions, pendingSupervisorCount, pendingPreceptorCount, newInquiryCount, toPrepareCount]);

  useEffect(() => {
    if (openSubmenu === null || showSidebarSkeleton) return;

    const key = `${openSubmenu.type}-${openSubmenu.index}`;

    const updateHeight = () => {
      const el = subMenuRefs.current[key];
      if (el) {
        setSubMenuHeight((prevHeights) => ({
          ...prevHeights,
          [key]: el.scrollHeight,
        }));
      }
    };

    updateHeight();
    const frame = requestAnimationFrame(updateHeight);
    return () => cancelAnimationFrame(frame);
  }, [openSubmenu, showSidebarSkeleton, permissions, pendingSupervisorCount, isExpanded, isHovered, isMobileOpen]);

  const submenuToggle = (index: number, menuType: "main" | "others") => {
    setOpenSubmenu((prevOpenSubmenu) => {
      if (prevOpenSubmenu && prevOpenSubmenu.type === menuType && prevOpenSubmenu.index === index) {
        return null;
      }
      return { type: menuType, index };
    });
  };

  // Keep skeleton until converted permissions exist
  if (showSidebarSkeleton) {
    return (
      <aside
        className={`fixed flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
          ${isExpanded || isMobileOpen ? "w-[290px]" : isHovered ? "w-[290px]" : "w-[90px]"}
          ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
          lg:translate-x-0`}
        onMouseEnter={() => !isExpanded && setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
      >
        <div className={`py-8 flex flex-shrink-0 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
          <Link href="/">
            {isExpanded || isHovered || isMobileOpen ? (
              <>
                <Image className="dark:hidden" src="/images/logo/main-logo.svg" alt="Logo" width={150} height={40} />
                <Image
                  className="hidden dark:block"
                  src="/images/logo/logo-dark.svg"
                  alt="Logo"
                  width={150}
                  height={40}
                />
              </>
            ) : (
              <Image src="/images/logo/logo-icon.svg" alt="Logo" width={32} height={32} />
            )}
          </Link>
        </div>
        <div className="flex flex-col flex-1 overflow-y-auto duration-300 ease-linear min-h-0">
          <SidebarSkeleton isExpanded={isExpanded || isMobileOpen} isMobileOpen={isMobileOpen} isHovered={isHovered} />
        </div>
      </aside>
    );
  }

  return (
    <aside
      className={`fixed flex flex-col lg:mt-0 top-0 px-5 left-0 bg-white dark:bg-gray-900 dark:border-gray-800 text-gray-900 h-screen transition-all duration-300 ease-in-out z-50 border-r border-gray-200 
        ${isExpanded || isMobileOpen ? "w-[290px]" : isHovered ? "w-[290px]" : "w-[90px]"}
        ${isMobileOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0`}
      onMouseEnter={() => !isExpanded && setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`py-8 flex flex-shrink-0 ${!isExpanded && !isHovered ? "lg:justify-center" : "justify-start"}`}>
        <Link href="/">
          {isExpanded || isHovered || isMobileOpen ? (
            <>
              <Image className="dark:hidden" src="/images/logo/main-logo.svg" alt="Logo" width={150} height={40} />
              <Image
                className="hidden dark:block"
                src="/images/logo/logo-dark.svg"
                alt="Logo"
                width={150}
                height={40}
              />
            </>
          ) : (
            <Image src="/images/logo/logo-icon.svg" alt="Logo" width={32} height={32} />
          )}
        </Link>
      </div>
      <div className="flex flex-col flex-1 overflow-y-auto duration-300 ease-linear min-h-0">
        <nav className="mb-6">
          <div className="flex flex-col gap-4">
            <div>
              <h2
                className={`mb-4 text-xs uppercase flex leading-[20px] text-gray-400 ${
                  !isExpanded && !isHovered ? "lg:justify-center" : "justify-start"
                }`}
              >
                {isExpanded || isHovered || isMobileOpen ? "Menu" : <HorizontaLDots />}
              </h2>
              {renderMenuItems(navItems, "main")}
            </div>
          </div>
        </nav>
      </div>
    </aside>
  );
};

export default AppSidebar;
