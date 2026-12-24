export interface ContributionDay {
  /** YYYY-MM-DD */
  date: string;
  count: number;
  /** GitHub's own shading, from 0 (none) to 4 (most). */
  level: number;
}

const ONE_DAY = 60 * 60 * 24;

/** Reads the calendar GitHub draws on a profile. Returns null if it no longer looks the way this expects. */
export function parseContributions(html: string): ContributionDay[] | null {
  const counts = new Map(
    Array.from(html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions?\b/g), ([, id, count]) => [
      id,
      count === "No" ? 0 : Number(count.replaceAll(",", "")),
    ]),
  );
  const days: ContributionDay[] = [];
  for (const [cell] of html.matchAll(/<td[^>]*\bdata-date="[^>]*>/g)) {
    const date = cell.match(/\bdata-date="(\d{4}-\d{2}-\d{2})"/)?.[1];
    const level = cell.match(/\bdata-level="([0-4])"/)?.[1];
    const count = counts.get(cell.match(/\bid="([^"]+)"/)?.[1] ?? "");
    if (!date || !level || count === undefined) return null;
    days.push({ date, count, level: Number(level) });
  }
  // The page lists every Sunday, then every Monday, and so on.
  return days.length ? days.sort((a, b) => a.date.localeCompare(b.date)) : null;
}

/**
 * The last year of GitHub contributions, refreshed daily. This is the public profile's calendar, because
 * GitHub's API needs a token even for public data. Returns null when it can't be read, and the page leaves the graph out.
 */
export async function getContributions(username: string) {
  try {
    const response = await fetch(`https://github.com/users/${username}/contributions`, { next: { revalidate: ONE_DAY } });
    if (!response.ok) throw new Error(`GitHub answered ${response.status}`);
    const days = parseContributions(await response.text());
    if (!days) throw new Error("GitHub's calendar markup has changed");
    return days;
  } catch (error) {
    console.error("Leaving out the contribution graph:", error);
    return null;
  }
}
