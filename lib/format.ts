const KARACHI_TIMEZONE = "Asia/Karachi";

const pkrNumberFormatter = new Intl.NumberFormat("en-PK", {
  maximumFractionDigits: 0,
});

const karachiDateTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: KARACHI_TIMEZONE,
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const karachiTimeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: KARACHI_TIMEZONE,
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/**
 * Formats an integer PKR amount with thousand separators, e.g. "Rs 125,000".
 */
export function formatPKR(amount: number): string {
  const prefix = amount < 0 ? "-Rs " : "Rs ";
  return `${prefix}${pkrNumberFormatter.format(Math.abs(Math.trunc(amount)))}`;
}

/**
 * Formats a date in Asia/Karachi timezone, e.g. "07 Dec 2026, 8:52 PM".
 */
export function formatKarachiDateTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  const parts = karachiDateTimeFormatter.formatToParts(date);

  const get = (type: Intl.DateTimeFormatPartTypes) =>
    parts.find((p) => p.type === type)?.value ?? "";

  const day = get("day");
  const month = get("month");
  const year = get("year");
  const hour = get("hour");
  const minute = get("minute");
  const dayPeriod = get("dayPeriod").toUpperCase();

  return `${day} ${month} ${year}, ${hour}:${minute} ${dayPeriod}`;
}

/**
 * Formats only the time in Asia/Karachi timezone, e.g. "8:52 PM".
 */
export function formatKarachiTime(value: Date | string): string {
  const date = typeof value === "string" ? new Date(value) : value;
  return karachiTimeFormatter
    .format(date)
    .replace(/\b(am|pm)\b/i, (m) => m.toUpperCase());
}

/**
 * Returns YYYY-MM-DD in Asia/Karachi timezone (e.g. "2026-12-15").
 */
export function getKarachiDateString(now: Date = new Date()): string {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: KARACHI_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  });
  return formatter.format(now);
}

/**
 * Returns the UTC Date corresponding to the start of the current month in Asia/Karachi (UTC+5).
 */
export function getKarachiMonthStart(now: Date = new Date()): Date {
  const formatter = new Intl.DateTimeFormat("en-CA", {
    timeZone: KARACHI_TIMEZONE,
    year: "numeric",
    month: "2-digit",
  });
  const parts = formatter.formatToParts(now);
  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return new Date(`${year}-${month}-01T00:00:00.000+05:00`);
}

/**
 * Converts YYYY-MM-DD filter inputs to inclusive Asia/Karachi Date bounds.
 */
export function parseKarachiDateRange(from?: string, to?: string): {
  gte?: Date;
  lte?: Date;
} {
  const range: { gte?: Date; lte?: Date } = {};
  if (from && /^\d{4}-\d{2}-\d{2}$/.test(from)) {
    range.gte = new Date(`${from}T00:00:00.000+05:00`);
  }
  if (to && /^\d{4}-\d{2}-\d{2}$/.test(to)) {
    range.lte = new Date(`${to}T23:59:59.999+05:00`);
  }
  return range;
}
