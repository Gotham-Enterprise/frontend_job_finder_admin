import { UserPermissions } from "@/services/types/permissions";

interface ApiRolePermission {
  id: string;
  roleId: number;
  permissionId: string;
  add: boolean;
  view: boolean;
  edit: boolean;
  delete: boolean;
  name: string;
  description: string;
  permission?: {
    id: string;
    name: string;
    description: string;
  };
}

interface ApiUserData {
  adminRoleAccess: {
    id: number;
    roleName: string;
    rolePermissions: ApiRolePermission[];
  };
}

export function convertApiPermissionsToUserPermissions(userData: ApiUserData): UserPermissions {
  const rolePermissions = userData.adminRoleAccess.rolePermissions;

  // Initialize with default false permissions
  const userPermissions: UserPermissions = {
    tickets: { view: false, create: false, update: false, delete: false },
    jobSeekers: { view: false, create: false, update: false, delete: false },
    employers: { view: false, create: false, update: false, delete: false },
    jobs: { view: false, create: false, update: false, delete: false },
    applications: { view: false, create: false, update: false, delete: false },
    coupons: { view: false, create: false, update: false, delete: false },
    blog: { view: false, create: false, update: false, delete: false },
    medicalLibrary: { view: false, create: false, update: false, delete: false },
    careers: { view: false, create: false, update: false, delete: false },
    // forum: { view: false, create: false, update: false, delete: false },
    unlockRequest: { view: false, create: false, update: false, delete: false },
    affiliates: { view: false, create: false, update: false, delete: false },
    campaigns: { view: false, create: false, update: false, delete: false },
    billingCodes: { view: false, create: false, update: false, delete: false },
  };

  const permissionMapping: Record<string, keyof UserPermissions> = {
    "Job Seekers Management": "jobSeekers",
    "Employers Management": "employers",
    "Jobs Management": "jobs",
    "Applications Management": "applications",
    "Blog Management": "blog",
    "Medical Library Management": "medicalLibrary",
    "Careers Management": "careers",
    "Tickets Management": "tickets",
    "Coupons Management": "coupons",
    "Unlock Requests Management": "unlockRequest",
    // Also support the old format for backward compatibility
    "Job Seekers": "jobSeekers",
    Employers: "employers",
    Jobs: "jobs",
    Applications: "applications",
    Blog: "blog",
    "Medical Library": "medicalLibrary",
    Careers: "careers",
    Tickets: "tickets",
    Coupons: "coupons",
    "Unlock Requests": "unlockRequest",
    "Unlock Request": "unlockRequest",
    "Affiliates Management": "affiliates",
    Affiliates: "affiliates",
    "Campaigns Management": "campaigns",
    Campaigns: "campaigns",
    "Billing Codes Management": "billingCodes",
    "Billing Codes": "billingCodes",
  };

  // Convert API permissions to our format
  rolePermissions.forEach((apiPermission) => {
    // The API data structure shows the permission name is directly in apiPermission.name, not apiPermission.permission.name
    const permissionName = apiPermission.name || (apiPermission.permission && apiPermission.permission.name);

    if (!permissionName) {
      console.warn("Permission name is missing for:", apiPermission);
      return;
    }

    const moduleName = permissionMapping[permissionName];

    if (moduleName && moduleName in userPermissions) {
      userPermissions[moduleName] = {
        view: apiPermission.view,
        create: apiPermission.add,
        update: apiPermission.edit,
        delete: apiPermission.delete,
      };
      console.log(`[PermissionUtils] Mapped permission: "${permissionName}" -> ${moduleName}`, {
        view: apiPermission.view,
        create: apiPermission.add,
        update: apiPermission.edit,
        delete: apiPermission.delete,
      });
    } else {
      console.warn("Unknown permission name:", permissionName, "Available mappings:", Object.keys(permissionMapping));
    }
  });

  console.log("[PermissionUtils] Final user permissions:", userPermissions);
  return userPermissions;
}

export function hasAnyModulePermission(permissions: UserPermissions, module: keyof UserPermissions): boolean {
  const modulePermissions = permissions[module];
  if (!modulePermissions) {
    return false;
  }
  return Object.values(modulePermissions).some((permission) => permission);
}

/**
 * Returns true if the user has "general admin" access — i.e. view permission
 * for at least one core module beyond affiliates-only.
 *
 * Users whose only permission is affiliates.view (e.g. Affiliate Partners role)
 * will return false and should be blocked from unrestricted pages.
 */
const CORE_ADMIN_MODULES: (keyof UserPermissions)[] = [
  "tickets",
  "jobSeekers",
  "employers",
  "jobs",
  "applications",
  "coupons",
  "blog",
  "careers",
  "unlockRequest",
];

export function hasGeneralAdminAccess(permissions: UserPermissions): boolean {
  return CORE_ADMIN_MODULES.some((mod) => hasAnyModulePermission(permissions, mod));
}

export function hasPermission(
  permissions: UserPermissions,
  module: keyof UserPermissions,
  action: keyof UserPermissions[keyof UserPermissions]
): boolean {
  if (!permissions[module]) {
    return false;
  }
  return permissions[module][action];
}

export function getUserRole(userData: ApiUserData): { id: number; name: string } {
  return {
    id: userData.adminRoleAccess.id,
    name: userData.adminRoleAccess.roleName,
  };
}
