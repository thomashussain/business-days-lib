# business-days-lib

A tiny, dependency-free library for working with business days: counting them between dates, adding them to a date, and checking whether a given day is a business day, with support for a user-supplied list of holidays.

## Usage

```js
import {
  isBusinessDay,
  addBusinessDays,
  businessDaysBetween,
  nextBusinessDay,
  previousBusinessDay,
} from 'business-days-lib';

const holidays = [new Date('2024-01-01'), new Date('2024-07-04')];

isBusinessDay(new Date('2024-01-02'), holidays); // true
addBusinessDays(new Date('2024-01-05'), 1, holidays); // Mon Jan 08 2024
businessDaysBetween(new Date('2024-01-01'), new Date('2024-01-05'), holidays); // 4
nextBusinessDay(new Date('2024-07-03'), holidays); // Fri Jul 05 2024
previousBusinessDay(new Date('2024-07-05'), holidays); // Wed Jul 03 2024
```

All functions accept either `Date` objects or date strings that the built-in `Date` parser understands. Dates are normalized to UTC midnight, so the time component of an input `Date` is ignored and the result is independent of the host time zone.

## Why this exists

Most date libraries are large, and the few tiny business-day helpers that exist tend to hard-code a single country's holiday calendar. This library takes a different trade-off: it ships no holiday data at all. You pass in exactly the holidays you care about, which keeps the package small and makes it usable for any region or company calendar. The cost is that you are responsible for keeping that list up to date.

## The awkward edge

`businessDaysBetween` uses a half-open interval: the start date is included and the end date is excluded. So the number of business days from Monday to Friday of the same week is 4, not 5. This matches the common convention for measuring elapsed working days and makes the result zero when both arguments are the same date. If you need a closed interval, add one to the result when the end date is itself a business day.
