export interface JobInventoryCounts {
  total: number;
  fullTime: number;
  partTime: number;
  /** Contract, per-diem and jobs with no work type. total = fullTime + partTime + other. */
  other: number;
}

export interface JobInventoryStateRow extends JobInventoryCounts {
  /** State abbreviation, or "UNKNOWN" for jobs whose state is not recognised. */
  abbr: string;
  name: string;
  cityCount: number;
  isBelow: boolean;
}

export interface JobInventory {
  /** True until the first count has been cached. */
  isComputing: boolean;
  computedAt: string | null;
  threshold: number;
  totals: JobInventoryCounts;
  states: JobInventoryStateRow[];
  /** States below the threshold. */
  belowCount: number;
}

export interface JobInventoryCityRow extends JobInventoryCounts {
  city: string;
  cityKey: string;
  isBelow: boolean;
  /** On the watchlist (added one by one, or with "watch all" for its state). */
  isExplicit: boolean;
  /** Triggers alert emails: on the watchlist, or any city when "watch all cities" is on. */
  isWatched: boolean;
}

export interface JobInventoryCities {
  state: string;
  threshold: number;
  /** The global "watch all cities" setting. */
  watchAllCities: boolean;
  /** Cities of this state on the watchlist. */
  watchedCount: number;
  /** Cities with active jobs, plus watched cities that have none (zeros). */
  cities: JobInventoryCityRow[];
}

export interface JobInventoryAlertRecipient {
  id: string;
  email: string;
  createdAt: string;
}

export interface JobInventoryWatchedCity {
  id: string;
  stateAbbr: string;
  city: string;
  cityKey: string;
  createdAt: string;
}

export interface JobInventoryWatchedState {
  stateAbbr: string;
  /** Cities of the state on the watchlist. */
  count: number;
}

export interface JobInventoryAlertSettings {
  isEnabled: boolean;
  threshold: number;
  weeklySummaryEnabled: boolean;
  /** Watch every city, including ones with no active jobs, without listing them. */
  watchAllCities: boolean;
  lastCheckedAt: string | null;
  lastAlertSentAt: string | null;
  lastWeeklySummaryAt: string | null;
  recipients: JobInventoryAlertRecipient[];
  /** Watchlist size per state. The cities themselves come with each state's city list. */
  watchedStates: JobInventoryWatchedState[];
}

export type JobInventoryAlertSettingsInput = Partial<
  Pick<JobInventoryAlertSettings, "isEnabled" | "threshold" | "weeklySummaryEnabled" | "watchAllCities">
>;

export interface JobInventoryWatchAllResult {
  state: string;
  added: number;
  watched: number;
}

export interface JobInventoryTestEmailResult {
  sent: number;
  recipients: string[];
  belowCount: number;
}
