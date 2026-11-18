// Core business day calculations for the business-days-lib package.
//
// The library works with plain JavaScript Date objects. All date arithmetic
// is performed in UTC to avoid daylight-saving-time surprises. The public
// functions treat a date as a calendar day and ignore the time component.
//
// Holidays are supplied as an array of Date objects (or date-like strings).
// Only the UTC year, month, and day are considered, so passing a Date with a
// time component is safe.

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/**
 * Convert a Date or date-like value to a UTC midnight Date.
 * Strings are parsed by the built-in Date parser, which interprets most
 * ISO-8601 date-only strings as UTC. Using UTC midnight makes equality
 * checks and day counting independent of the host time zone.
 *
 * @param {Date|string} value
 * @returns {Date}
 */
function toUTCDate(value) {
  if (value instanceof Date) {
    return new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth(), value.getUTCDate()));
  }
  if (typeof value === 'string') {
    const d = new Date(value);
    if (isNaN(d.getTime())) {
      throw new TypeError(`Invalid date string: ${value}`);
    }
    return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  }
  throw new TypeError('Expected a Date or a date string');
}

/**
 * Normalize a list of holidays into a Set of numeric UTC day keys.
 * A day key is the number of milliseconds since the Unix epoch at UTC
 * midnight, which is unique per calendar day and cheap to compare.
 *
 * @param {Array<Date|string>} holidays
 * @returns {Set<number>}
 */
function buildHolidaySet(holidays) {
  const set = new Set();
  if (!holidays) {
    return set;
  }
  if (!Array.isArray(holidays)) {
    throw new TypeError('Holidays must be an array');
  }
  for (const h of holidays) {
    const d = toUTCDate(h);
    set.add(d.getTime());
  }
  return set;
}

/**
 * Return true when the given date falls on a Saturday or Sunday.
 * The day is evaluated in UTC, matching the rest of the library.
 *
 * @param {Date|string} date
 * @returns {boolean}
 */
function isWeekend(date) {
  const d = toUTCDate(date);
  const day = d.getUTCDay();
  return day === 0 || day === 6;
}

/**
 * Return true when the given date is a business day: Monday through Friday
 * and not listed in the supplied holidays.
 *
 * @param {Date|string} date
 * @param {Set<number>} holidaySet - pre-built set of holiday day keys
 * @returns {boolean}
 */
function isBusinessDayWithSet(date, holidaySet) {
  if (isWeekend(date)) {
    return false;
  }
  const d = toUTCDate(date);
  return !holidaySet.has(d.getTime());
}

/**
 * Public check: is the given date a business day with respect to the
 * supplied holidays?
 *
 * @param {Date|string} date
 * @param {Array<Date|string>} [holidays]
 * @returns {boolean}
 */
export function isBusinessDay(date, holidays = []) {
  const holidaySet = buildHolidaySet(holidays);
  return isBusinessDayWithSet(date, holidaySet);
}

/**
 * Add (or subtract) a whole number of business days to a starting date.
 *
 * Behaviour:
 * - The starting date is normalized to UTC midnight.
 * - If daysToAdd is 0, the original date is returned unchanged (normalized).
 * - Positive values move forward; negative values move backward.
 * - The starting date is never counted as one of the days to add.
 * - Weekends and holidays are skipped.
 *
 * @param {Date|string} date
 * @param {number} daysToAdd
 * @param {Array<Date|string>} [holidays]
 * @returns {Date}
 */
export function addBusinessDays(date, daysToAdd, holidays = []) {
  if (!Number.isInteger(daysToAdd)) {
    throw new TypeError('daysToAdd must be an integer');
  }
  const holidaySet = buildHolidaySet(holidays);
  let current = toUTCDate(date);

  if (daysToAdd === 0) {
    return current;
  }

  const step = daysToAdd > 0 ? 1 : -1;
  let remaining = Math.abs(daysToAdd);

  while (remaining > 0) {
    current = new Date(current.getTime() + step * MS_PER_DAY);
    if (isBusinessDayWithSet(current, holidaySet)) {
      remaining -= 1;
    }
  }

  return current;
}

/**
 * Count the number of business days between two dates.
 *
 * The interval is half-open: the start date is included and the end date is
 * excluded. This matches the common convention for measuring elapsed working
 * days and makes the result consistent when the start and end are the same
 * date (zero days).
 *
 * If start is after end, the count is negative.
 *
 * @param {Date|string} start
 * @param {Date|string} end
 * @param {Array<Date|string>} [holidays]
 * @returns {number}
 */
export function businessDaysBetween(start, end, holidays = []) {
  const holidaySet = buildHolidaySet(holidays);
  let a = toUTCDate(start);
  let b = toUTCDate(end);

  if (a.getTime() === b.getTime()) {
    return 0;
  }

  let sign = 1;
  if (a.getTime() > b.getTime()) {
    [a, b] = [b, a];
    sign = -1;
  }

  let count = 0;
  let cursor = a;
  while (cursor.getTime() < b.getTime()) {
    if (isBusinessDayWithSet(cursor, holidaySet)) {
      count += 1;
    }
    cursor = new Date(cursor.getTime() + MS_PER_DAY);
  }

  return sign * count;
}

/**
 * Return the next business day strictly after the given date.
 *
 * The search starts from the day after the input, so if the input is already
 * a business day the following one is returned.
 *
 * @param {Date|string} date
 * @param {Array<Date|string>} [holidays]
 * @returns {Date}
 */
export function nextBusinessDay(date, holidays = []) {
  return addBusinessDays(date, 1, holidays);
}

/**
 * Return the previous business day strictly before the given date.
 *
 * The search starts from the day before the input.
 *
 * @param {Date|string} date
 * @param {Array<Date|string>} [holidays]
 * @returns {Date}
 */
export function previousBusinessDay(date, holidays = []) {
  return addBusinessDays(date, -1, holidays);
}
