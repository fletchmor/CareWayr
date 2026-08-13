import { describe, expect, test } from "vitest";
import { matchesRequestedHours } from "./hours";

// Google weekday_text format, as stored in facility_hours
const WEEKDAY_HOURS = [
  "Monday: 9:00 AM – 4:00 PM",
  "Tuesday: 9:00 AM – 4:00 PM",
  "Wednesday: 9:00 AM – 4:00 PM",
  "Thursday: 9:00 AM – 4:00 PM",
  "Friday: 9:00 AM – 4:00 PM",
  "Saturday: Closed",
  "Sunday: Closed",
].join("\n");

const day = (dayId: string, startTime: string, endTime: string) => ({
  dayId,
  startTime,
  endTime,
});

describe("matchesRequestedHours", () => {
  test("includes centers with no hours data", () => {
    expect(matchesRequestedHours(null, [day("monday", "08:00", "17:00")])).toBe(true);
    expect(matchesRequestedHours(undefined, [day("monday", "08:00", "17:00")])).toBe(true);
    expect(matchesRequestedHours("", [day("monday", "08:00", "17:00")])).toBe(true);
  });

  test("includes when no days are requested", () => {
    expect(matchesRequestedHours(WEEKDAY_HOURS, [])).toBe(true);
  });

  test("includes a center whose hours cover the requested window", () => {
    expect(matchesRequestedHours(WEEKDAY_HOURS, [day("monday", "09:30", "15:00")])).toBe(true);
  });

  test("excludes a center whose hours end before the requested window", () => {
    // The Our Savior Lutheran case: open 9-4, care needed 5pm-8pm
    expect(matchesRequestedHours(WEEKDAY_HOURS, [day("monday", "17:00", "20:00")])).toBe(false);
  });

  test("excludes a center that only partially covers the requested window", () => {
    // Drop-off at 8:00 needed but center opens at 9:00
    expect(matchesRequestedHours(WEEKDAY_HOURS, [day("monday", "08:00", "15:00")])).toBe(false);
  });

  test("excludes a center closed on a requested day", () => {
    expect(matchesRequestedHours(WEEKDAY_HOURS, [day("saturday", "09:00", "12:00")])).toBe(false);
  });

  test("excludes when any one requested day is not covered", () => {
    const schedules = [day("monday", "09:00", "15:00"), day("saturday", "09:00", "12:00")];
    expect(matchesRequestedHours(WEEKDAY_HOURS, schedules)).toBe(false);
  });

  test("includes for any window when open 24 hours", () => {
    const hours = "Monday: Open 24 hours";
    expect(matchesRequestedHours(hours, [day("monday", "00:00", "23:59")])).toBe(true);
  });

  test("includes when the requested day is missing from the hours string", () => {
    const hours = "Monday: 9:00 AM – 4:00 PM";
    expect(matchesRequestedHours(hours, [day("tuesday", "09:00", "15:00")])).toBe(true);
  });

  test("includes when the requested day's hours are unparseable", () => {
    const hours = "Monday: call for hours";
    expect(matchesRequestedHours(hours, [day("monday", "09:00", "15:00")])).toBe(true);
  });

  test("includes when the overall string is not weekday-text format", () => {
    expect(matchesRequestedHours("8:00 AM - 6:00 PM", [day("monday", "09:00", "15:00")])).toBe(true);
  });

  test("includes when the requested range is inverted (invalid input)", () => {
    // 5:00 PM to 12:00 PM — nonsensical, so don't exclude anything on it
    expect(matchesRequestedHours(WEEKDAY_HOURS, [day("monday", "17:00", "12:00")])).toBe(true);
  });

  test("handles narrow no-break spaces as Google formats them", () => {
    const hours = "Monday: 7:30 AM – 6:00 PM";
    expect(matchesRequestedHours(hours, [day("monday", "08:00", "17:30")])).toBe(true);
    expect(matchesRequestedHours(hours, [day("monday", "07:00", "17:30")])).toBe(false);
  });

  test("handles split shifts: matches only within a single range", () => {
    const hours = "Monday: 7:00 – 11:00 AM, 1:00 – 5:00 PM";
    expect(matchesRequestedHours(hours, [day("monday", "08:00", "10:00")])).toBe(true);
    expect(matchesRequestedHours(hours, [day("monday", "08:00", "15:00")])).toBe(false);
  });

  test("handles 12:00 PM as noon and 12:00 AM as midnight", () => {
    const hours = "Monday: 12:00 AM – 12:00 PM";
    expect(matchesRequestedHours(hours, [day("monday", "00:00", "11:00")])).toBe(true);
    expect(matchesRequestedHours(hours, [day("monday", "11:00", "13:00")])).toBe(false);
  });

  test("matches day names case-insensitively against form day ids", () => {
    expect(matchesRequestedHours(WEEKDAY_HOURS, [day("Friday", "10:00", "15:00")])).toBe(true);
  });
});
