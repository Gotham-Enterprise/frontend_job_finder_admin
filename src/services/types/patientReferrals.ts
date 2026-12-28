// Admin view of Patient Referrals usage. Counts and dates only: no patient information.

export interface PaginationMeta {
  page: number;
  limit: number;
  totalPages: number;
  totalCount: number;
  currentPageTotalItems: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
}

export type ReferralStatusCounts = Record<"pending" | "viewed" | "accepted" | "declined" | "cancelled", number>;

export interface PatientReferralOverview {
  users: {
    joined: number;
    clinicians: number;
    organizations: number;
    activeToday: number;
    active7: number;
    active30: number;
    newJoins7: number;
    newJoins30: number;
    listedInDiscover: number;
  };
  referrals: {
    total: number;
    last30Days: number;
    byStatus: ReferralStatusCounts;
    perDay: { date: string; count: number }[];
  };
  // Registered by a clinician, and added to a recipient's directory by accepting a referral.
  patients: number;
  referredPatients: number;
  messages: number;
  connections: { accepted: number; pending: number };
  invites: { sent: number; accepted: number };
}

export type WorkspaceKind = "clinician" | "organization";

export interface PatientReferralUser {
  id: string;
  userId: string;
  name: string;
  email: string;
  accountStatus: string;
  kind: WorkspaceKind;
  occupation: string;
  specialty: string | null;
  organization: string | null;
  listedInDiscover: boolean;
  joinedAt: string | null;
  lastActiveAt: string | null;
  lastLoginAt: string | null;
  counts: { referralsSent: number; referralsReceived: number; patients: number; referredPatients: number; messagesSent: number };
}

export type ActivityFilter = "today" | "7d" | "30d" | "inactive30";
export type UserSort = "lastActiveAt" | "joinedAt" | "name" | "referralsSent" | "referralsReceived" | "patients";

export interface PatientReferralUserFilters {
  page?: number;
  limit?: number;
  search?: string;
  kind?: WorkspaceKind;
  activity?: ActivityFilter;
  listed?: "true" | "false";
  sortBy?: UserSort;
  sortOrder?: "asc" | "desc";
}

export interface PatientReferralUsersResponse {
  success: boolean;
  data: PatientReferralUser[];
  metaData: PaginationMeta | null;
}

export interface PatientReferralUserDetail {
  id: string;
  userId: string;
  kind: WorkspaceKind;
  account: { name: string; email: string; phone: string | null; role: string; status: string; createdAt: string | null };
  profile: { occupation: string; specialty: string | null; organization: string | null; address: string | null; npi: string | null };
  network: {
    listedInDiscover: boolean;
    acceptingReferrals: boolean | null;
    recipientType: string | null;
    insuranceNetworks: string[];
    nextAvailable: string | null;
  };
  activity: {
    joinedAt: string | null;
    lastActiveAt: string | null;
    lastLoginAt: string | null;
    loginCount: number;
    presence: { status: string; lastSeenAt: string | null } | null;
  };
  counts: {
    referralsSent: ReferralStatusCounts & { total: number };
    referralsReceived: ReferralStatusCounts & { total: number };
    patients: number;
    referredPatients: number;
    drafts: number;
    messagesSent: number;
    conversations: number;
    connections: { accepted: number; pendingIncoming: number; pendingOutgoing: number };
    privateContacts: number;
    invites: { sent: number; accepted: number };
  };
}

export type TimelineEventType =
  | "joined"
  | "referral_sent"
  | "referral_received"
  | "referral_responded"
  | "patient_registered"
  | "patient_referred_in"
  | "referral_profile_created"
  | "connection_requested"
  | "connection_accepted"
  | "invite_sent"
  | "messages_sent"
  | "login";

export interface TimelineEvent {
  type: TimelineEventType;
  at: string;
  reference: string | null;
  status: string | null;
  count: number | null;
}

export interface TimelineResponse {
  success: boolean;
  data: TimelineEvent[];
  metaData: PaginationMeta | null;
}
