/** "YYYY-MM-DD" with no time: a calendar date such as a license issue or expiration date. */
const DATE_ONLY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/**
 * `new Date("YYYY-MM-DD")` is UTC midnight, so formatting it in the viewer's time zone shows
 * the day before anywhere west of UTC (all US zones). Calendar dates are formatted in UTC.
 */
const withCalendarDateTimeZone = (
  dateString: string,
  options: Intl.DateTimeFormatOptions
): Intl.DateTimeFormatOptions =>
  DATE_ONLY_PATTERN.test(dateString) ? { ...options, timeZone: "UTC" } : options;

export const formatDate = (dateString: string | undefined | null, fallback: string = "Not specified"): string => {
  if (!dateString || dateString.trim() === "" || dateString.toLowerCase() === "null") {
    return fallback;
  }

  try {
    const value = dateString.trim();
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return fallback;
    }

    return date.toLocaleDateString(
      "en-US",
      withCalendarDateTimeZone(value, {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    );
  } catch {
    return fallback;
  }
};

/** The "YYYY-MM-DD" a value starts with, when it is a date or an ISO timestamp. */
const ISO_DATE_PREFIX = /^\d{4}-\d{2}-\d{2}(?=T|$)/;

/**
 * Formats a value that stands for a day on the calendar (license and certification dates),
 * whether it arrives as "YYYY-MM-DD" or as a DateTime stored at UTC midnight. Only its date
 * part is used, as the edit forms do, so every time zone shows the day that was entered.
 */
export const formatCalendarDate = (dateString: string | undefined | null, fallback: string = "Not specified"): string => {
  const datePart = dateString?.trim().match(ISO_DATE_PREFIX)?.[0];
  return formatDate(datePart ?? dateString, fallback);
};

export const formatDateCustom = (
  dateString: string | undefined | null,
  options: Intl.DateTimeFormatOptions,
  fallback: string = "Not specified"
): string => {
  if (!dateString || dateString.trim() === "" || dateString.toLowerCase() === "null") {
    return fallback;
  }

  try {
    const value = dateString.trim();
    const date = new Date(value);
    if (isNaN(date.getTime())) {
      return fallback;
    }

    return date.toLocaleDateString("en-US", withCalendarDateTimeZone(value, options));
  } catch {
    return fallback;
  }
};

export const formatDateForInput = (dateString: string | undefined | null): string => {
  if (!dateString || dateString.trim() === "" || dateString.toLowerCase() === "null") {
    return "";
  }

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return "";
    }

    return date.toISOString().split("T")[0];
  } catch {
    return "";
  }
};

export const isValidDate = (dateString: string | undefined | null): boolean => {
  if (!dateString || dateString.trim() === "" || dateString.toLowerCase() === "null") {
    return false;
  }

  try {
    const date = new Date(dateString);
    return !isNaN(date.getTime());
  } catch {
    return false;
  }
};

export const formatDateTime = (dateString: string | undefined | null, fallback: string = "No activity"): string => {
  if (!dateString || dateString.trim() === "" || dateString.toLowerCase() === "null") {
    return fallback;
  }

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return fallback;
    }

    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return fallback;
  }
};

export const formatDateTimeEST = (
  dateString: string | undefined | null,
  fallback: string = "No activity"
): { date: string; time: string } | string => {
  if (!dateString || dateString.trim() === "" || dateString.toLowerCase() === "null") {
    return fallback;
  }

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return fallback;
    }

    const dateOnly = date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      timeZone: "America/New_York",
    });

    const timeOnly = date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
      timeZone: "America/New_York",
    });

    return { date: dateOnly, time: timeOnly };
  } catch {
    return fallback;
  }
};

// Format date and time using local timezone (browser timezone)
export const formatDateTimeLocal = (
  dateString: string | undefined | null,
  fallback: string = "No activity"
): { date: string; time: string } | string => {
  if (!dateString || dateString.trim() === "" || dateString.toLowerCase() === "null") {
    return fallback;
  }

  try {
    const date = new Date(dateString);
    if (isNaN(date.getTime())) {
      return fallback;
    }

    const dateOnly = date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });

    const timeOnly = date.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });

    return { date: dateOnly, time: timeOnly };
  } catch {
    return fallback;
  }
};
