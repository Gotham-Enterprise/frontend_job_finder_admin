import { EmailVerifiedFilter } from "./emailVerifiedFilter";

import type { IdentityPreferencesPayload, IdentityPreferencesResponse } from "./identityPreferences";

export interface SuperviseeOccupation {
  id: number;
  name: string;
}

export interface SuperviseeSpecialty {
  id: number;
  name: string;
}

/** Shape returned by GET /api/supervision/admin/supervisees list items */
export interface Supervisee {
  id: string;
  fullName: string;
  email: string;
  state: string | null;
  contactNumber: string | null;
  profilePhotoUrl: string | null;
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  isActive: boolean;
  status: string;
  occupation: SuperviseeOccupation | null;
  specialty: SuperviseeSpecialty | null;
  preferredFormat: string | null;
  howSoonLooking: string | null;
  budgetRangeType: string | null;
  budgetRangeStart: number | null;
  budgetRangeEnd: number | null;
  superviseeOccupation: string | null;
  superviseeSpecialty: string | null;
  /** Preceptee (student) program details; null for regular supervisees. */
  schoolName?: string | null;
  degreeProgram?: string | null;
  /** Whether the supervisee's profile is hidden from public listings; drives the Hide/Show action. */
  hideProfile: boolean;
  /** Where the account signed up from, e.g. "Google Ads", "Direct" or "Not tracked". */
  source: string;
  createdAt: string;
}

export type SuperviseeSortBy = "fullName" | "state" | "hideProfile" | "createdAt";

/** "preceptee" = students whose need is a Preceptor; "supervisee" = everyone else. */
export type SuperviseeNeedType = "preceptee" | "supervisee";

export interface SuperviseeFilters {
  page?: number;
  limit?: number;
  keyword?: string;
  emailVerified?: EmailVerifiedFilter;
  source?: string;
  needType?: SuperviseeNeedType;
  sortBy?: SuperviseeSortBy;
  sortOrder?: "asc" | "desc";
}

export interface SuperviseeResendVerificationResponse {
  success: boolean;
  message: string;
}

export interface SuperviseeApproveEmailVerificationResponse {
  success: boolean;
  message: string;
}

export interface SuperviseesMetaData {
  page: number;
  limit: number;
  totalPages: number;
  totalCount: number;
  currentPageTotalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export interface SuperviseesResponse {
  success: boolean;
  data: Supervisee[];
  metaData: SuperviseesMetaData;
  message?: string;
}

export interface SuperviseeProfile {
  id: string;
  userId: string;
  typeOfSupervisorNeeded: string[];
  howSoonLooking: string | null;
  lookingDate: string | null;
  preferredFormat: string | null;
  title: string | null;
  /** State tied to the credential/title (US state abbreviation, e.g. "TX") */
  licensureState: string | null;
  superviseeOccupation: string | null;
  superviseeSpecialty: string | null;
  availability: string | null;
  idealSupervisor: string | null;
  budgetRangeType: string | null;
  budgetRangeStart: number | null;
  budgetRangeEnd: number | null;
  /** Medical Director need preferences — set only when typeOfSupervisorNeeded
   *  includes "Medical Director"; the fields above stay supervision-only. */
  mdPreferredOccupation?: string | null;
  mdPreferredSpecialty?: string | null;
  mdHowSoonLooking?: string | null;
  mdLookingDate?: string | null;
  mdMonthlyBudget?: number | null;
  mdIdealDescription?: string | null;
  /** Optional self introduction (separate from idealSupervisor) */
  introduction?: string | null;
  /** Preceptee (student) details — set only when typeOfSupervisorNeeded includes
   *  "Preceptor"; students hold no license, so title/licensureState stay null. */
  schoolName?: string | null;
  degreeProgram?: string | null;
  expectedGraduation?: string | null;
  clinicalHoursRequired?: number | null;
  rotationStartDate?: string | null;
  rotationEndDate?: string | null;
  completedCount: number;
  leftCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SuperviseeSubscriptionPlan {
  id: string;
  name: string;
  description: string | null;
  priceInCents: number;
  billingCycle: string;
  isActive: boolean;
}

export interface SuperviseeSubscription {
  id: string;
  status: string;
  currentPeriodStart: string | null;
  currentPeriodEnd: string | null;
  createdAt: string;
  plan: SuperviseeSubscriptionPlan;
}

/** Full detail shape from GET /api/supervision/admin/supervisees/:id */
export interface SuperviseeDetails extends IdentityPreferencesResponse {
  id: string;
  email: string;
  userName: string;
  fullName: string | null;
  firstName: string | null;
  lastName: string | null;
  contactNumber: string | null;
  city: string | null;
  state: string | null;
  zipcode: string | null;
  profilePhotoUrl: string | null;
  stateOfLicensure: string[];
  emailVerified: boolean;
  emailVerifiedAt: string | null;
  isActive: boolean;
  status: string;
  createdAt: string;
  updatedAt: string;
  occupation: SuperviseeOccupation | null;
  specialty: SuperviseeSpecialty | null;
  occupationId?: number | null;
  specialtyId?: number | null;
  superviseeProfile: SuperviseeProfile | null;
  subscriptions: SuperviseeSubscription[];
}

export interface SuperviseeDetailsResponse {
  success: boolean;
  data: SuperviseeDetails;
  message?: string;
}

export interface SuperviseeUpdatePayload {
  fullName?: string;
  /** Pronouns / gender identity / languages + visibility flags — full replace when present. */
  identity?: IdentityPreferencesPayload;
  contactNumber?: string;
  city?: string;
  state?: string;
  zipcode?: string;
  occupation?: string;
  specialty?: string;
  title?: string;
  licensureState?: string;
  stateOfLicensure?: string[];
  typeOfSupervisorNeeded?: string[];
  superviseeOccupation?: string;
  superviseeSpecialty?: string;
  howSoonLooking?: string;
  lookingDate?: string;
  preferredFormat?: string;
  availability?: string;
  idealSupervisor?: string;
  budgetRangeType?: string;
  budgetRangeStart?: number;
  budgetRangeEnd?: number;
  mdPreferredOccupation?: string;
  mdPreferredSpecialty?: string;
  mdHowSoonLooking?: string;
  mdLookingDate?: string;
  mdMonthlyBudget?: number;
  mdIdealDescription?: string;
  introduction?: string;
  /** Preceptee (student) details — only accepted alongside a "Preceptor" need. */
  schoolName?: string;
  degreeProgram?: string;
  expectedGraduation?: string;
  clinicalHoursRequired?: number;
  rotationStartDate?: string;
  rotationEndDate?: string;
  uploadProfilePhoto?: File;
}

export interface SuperviseeUpdateResponse {
  success: boolean;
  message: string;
  data: {
    user: SuperviseeDetails;
    supervisee: SuperviseeProfile;
  };
}
