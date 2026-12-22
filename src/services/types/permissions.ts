export interface Permission {
  view: boolean;
  create: boolean;
  update: boolean;
  delete: boolean;
}

export interface UserPermissions {
  tickets: Permission;
  jobSeekers: Permission;
  employers: Permission;
  jobs: Permission;
  applications: Permission;
  coupons: Permission;
  blog: Permission;
  medicalLibrary: Permission;
  careers: Permission;
  // forum: Permission;
  unlockRequest: Permission;
  affiliates: Permission;
  campaigns: Permission;
  billingCodes: Permission;
}

export interface CreateUserFormData {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: string;
  permissions: UserPermissions;
}

export interface PermissionModule {
  key: keyof UserPermissions;
  label: string;
}

export const PERMISSION_MODULES: PermissionModule[] = [
  { key: "tickets", label: "Tickets" },
  { key: "jobSeekers", label: "Job Seekers" },
  { key: "employers", label: "Employers" },
  { key: "jobs", label: "Jobs" },
  { key: "applications", label: "Applications" },
  { key: "coupons", label: "Coupons" },
  // { key: "forum", label: "Forum" },
  { key: "blog", label: "Blog" },
  { key: "medicalLibrary", label: "Medical Library" },
  { key: "careers", label: "Careers" },
  { key: "unlockRequest", label: "Unlock Requests" },
  { key: "affiliates", label: "Affiliates" },
  { key: "campaigns", label: "Campaigns" },
  { key: "billingCodes", label: "Billing Codes" },
];

export const DEFAULT_PERMISSIONS: UserPermissions = {
  tickets: { view: true, create: false, update: false, delete: false },
  jobSeekers: { view: true, create: false, update: false, delete: false },
  employers: { view: true, create: false, update: false, delete: false },
  jobs: { view: true, create: false, update: false, delete: false },
  applications: { view: true, create: false, update: false, delete: false },
  coupons: { view: true, create: false, update: false, delete: false },
  blog: { view: true, create: false, update: false, delete: false },
  medicalLibrary: { view: true, create: true, update: true, delete: true },
  careers: { view: true, create: false, update: false, delete: false },
  // forum: { view: true, create: false, update: false, delete: false },
  unlockRequest: { view: true, create: false, update: false, delete: false },
  affiliates: { view: false, create: false, update: false, delete: false },
  campaigns: { view: false, create: false, update: false, delete: false },
  billingCodes: { view: false, create: false, update: false, delete: false },
};

export const ROLE_OPTIONS = [
  { value: "manager", label: "Manager" },
  { value: "user", label: "User" },
  { value: "content-manager", label: "Content Creator" },
  { value: "viewer", label: "Viewer" },
];
