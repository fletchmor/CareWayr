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
