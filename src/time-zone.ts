// Days as another place sees them. The library's dates are calendar days: a local Date whose time is ignored.

const formats = new Map<string, Intl.DateTimeFormat>();
function formatIn(timeZone: string) {
  let f = formats.get(timeZone);
  if (!f) {
    f = new Intl.DateTimeFormat("en-US", {
      timeZone, calendar: "gregory", numberingSystem: "latn", hourCycle: "h23",
      year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", second: "numeric",
    });
    formats.set(timeZone, f);
  }
  return f;
}
/** What a clock in the zone shows, as if that were UTC. */
function clockIn(timeZone: string, at: number): number {
  const p = Object.fromEntries(formatIn(timeZone).formatToParts(at).map(({ type, value }) => [type, Number(value)]));
  return Date.UTC(p.year!, p.month! - 1, p.day!, p.hour!, p.minute!, p.second!);
}

/** Today's calendar day in a time zone ("UTC", "Europe/Kyiv"), as a local Date like every date in this library. Default: the user's own zone. */
export function todayIn(timeZone?: string, now: Date = new Date()): Date {
  if (timeZone === undefined) return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const there = new Date(clockIn(timeZone, Math.floor(now.getTime() / 1000) * 1000));
  return new Date(there.getUTCFullYear(), there.getUTCMonth(), there.getUTCDate());
}

/** The moment a calendar day begins in a time zone. */
function dayStart(day: Date, timeZone: string | undefined): Date {
  if (timeZone === undefined) return new Date(day.getFullYear(), day.getMonth(), day.getDate());
  const midnight = Date.UTC(day.getFullYear(), day.getMonth(), day.getDate());
  // The clocks may change that day: try the offset from before, then the one from after.
  const [before, after] = [-864e5, 864e5].map((ms) => midnight - (clockIn(timeZone, midnight + ms) - (midnight + ms))) as [number, number];
  // Where midnight itself is skipped, the day begins when the clocks jump, which is what `before` gives.
  return new Date(clockIn(timeZone, before) !== midnight && clockIn(timeZone, after) === midnight ? after : before);
}

/**
 * The moments a range of days begins and ends in a time zone, for a query: `start <= time && time < end`.
 * `end` is the start of the day after `to`. Both are null for all time.
 */
export function rangeBounds(range: { from: Date; to: Date }, timeZone?: string): { start: Date; end: Date };
export function rangeBounds(range: { from: Date | null; to: Date | null }, timeZone?: string): { start: Date | null; end: Date | null };
export function rangeBounds({ from, to }: { from: Date | null; to: Date | null }, timeZone?: string) {
  return {
    start: from && dayStart(from, timeZone),
    end: to && dayStart(new Date(to.getFullYear(), to.getMonth(), to.getDate() + 1), timeZone),
  };
}
