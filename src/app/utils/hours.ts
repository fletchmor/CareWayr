const DAY_ABBR: Record<string, string> = {
  Monday: "Mon", Tuesday: "Tue", Wednesday: "Wed", Thursday: "Thu",
  Friday: "Fri", Saturday: "Sat", Sunday: "Sun",
};

const normalizeHours = (s: string) =>
  s.replace(/\p{Dash_Punctuation}/gu, "-").replace(/[\p{Z}\s]+/gu, " ").trim();

export const compressHours = (hoursString: string, separator = "\n"): string => {
  const lines = hoursString.split("\n").map((l) => l.trim()).filter(Boolean);
  if (lines.length <= 1) return hoursString;

  const parsed = lines.map((line) => {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) return null;
    return { day: line.slice(0, colonIdx).trim(), hours: normalizeHours(line.slice(colonIdx + 1)) };
  });

  if (parsed.some((p) => p === null)) return hoursString;

  const groups: { days: string[]; hours: string }[] = [];
  for (const { day, hours } of parsed as { day: string; hours: string }[]) {
    const last = groups[groups.length - 1];
    if (last && last.hours === hours) {
      last.days.push(day);
    } else {
      groups.push({ days: [day], hours });
    }
  }

  return groups
    .map((g) => {
      const first = DAY_ABBR[g.days[0]] ?? g.days[0];
      const last = DAY_ABBR[g.days[g.days.length - 1]] ?? g.days[g.days.length - 1];
      const dayLabel = g.days.length === 1 ? first : `${first}–${last}`;
      return `${dayLabel}: ${g.hours}`;
    })
    .join(separator);
};

// ---------------------------------------------------------------------------
// Hours matching — filters search results against the needs-form schedule.
// Permissive by design: only centers whose *known* hours conflict with a
// requested window are excluded; missing or unparseable hours always match.
// ---------------------------------------------------------------------------

export interface RequestedDaySchedule {
  dayId: string;      // "monday" ... "sunday" (needs-form day ids)
  startTime: string;  // 24h "HH:MM"
  endTime: string;    // 24h "HH:MM"
}

interface ParsedDayHours {
  closed: boolean;
  open24: boolean;
  ranges: Array<{ start: number; end: number }>; // minutes since midnight
}

const toMinutes = (hour: number, minute: number, meridiem: string): number | null => {
  if (hour < 1 || hour > 12 || minute < 0 || minute > 59) return null;
  const h = meridiem === "AM" ? hour % 12 : (hour % 12) + 12;
  return h * 60 + minute;
};

const RANGE_RE =
  /^(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?\s*-\s*(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?$/i;

// Returns null when the text isn't a recognizable hours entry.
const parseDayHours = (text: string): ParsedDayHours | null => {
  const normalized = normalizeHours(text);
  if (/^closed$/i.test(normalized)) return { closed: true, open24: false, ranges: [] };
  if (/^open 24 hours$/i.test(normalized)) return { closed: false, open24: true, ranges: [] };

  const ranges: Array<{ start: number; end: number }> = [];
  for (const part of normalized.split(",").map((p) => p.trim())) {
    const m = part.match(RANGE_RE);
    if (!m) return null;
    // Google omits a meridiem when both times share it: "7:00 – 11:00 AM"
    const startMeridiem = (m[3] ?? m[6])?.toUpperCase();
    const endMeridiem = (m[6] ?? m[3])?.toUpperCase();
    if (!startMeridiem || !endMeridiem) return null;
    const start = toMinutes(parseInt(m[1], 10), parseInt(m[2] ?? "0", 10), startMeridiem);
    let end = toMinutes(parseInt(m[4], 10), parseInt(m[5] ?? "0", 10), endMeridiem);
    if (start === null || end === null) return null;
    if (end <= start) end += 24 * 60; // overnight range, e.g. "6:00 PM – 2:00 AM"
    ranges.push({ start, end });
  }
  return ranges.length ? { closed: false, open24: false, ranges } : null;
};

const parseRequestedTime = (t: string): number | null => {
  const m = t.match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hour = parseInt(m[1], 10);
  const minute = parseInt(m[2], 10);
  if (hour > 23 || minute > 59) return null;
  return hour * 60 + minute;
};

export const matchesRequestedHours = (
  hoursString: string | null | undefined,
  schedules: RequestedDaySchedule[]
): boolean => {
  if (!hoursString) return true;

  const byDay = new Map<string, string>();
  for (const line of hoursString.split("\n")) {
    const colonIdx = line.indexOf(":");
    if (colonIdx === -1) continue;
    byDay.set(line.slice(0, colonIdx).trim().toLowerCase(), line.slice(colonIdx + 1).trim());
  }

  for (const schedule of schedules) {
    const dayText = byDay.get(schedule.dayId.toLowerCase());
    if (dayText === undefined) continue; // day not listed → unknown → keep

    const reqStart = parseRequestedTime(schedule.startTime);
    const reqEnd = parseRequestedTime(schedule.endTime);
    if (reqStart === null || reqEnd === null || reqEnd <= reqStart) continue; // invalid request → keep

    const parsed = parseDayHours(dayText);
    if (parsed === null) continue; // unparseable → unknown → keep
    if (parsed.open24) continue;
    if (parsed.closed) return false;
    if (!parsed.ranges.some((r) => r.start <= reqStart && r.end >= reqEnd)) return false;
  }
  return true;
};
