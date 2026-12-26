const APP_ID = "1375031369";

export const APP_STORE_URL = `https://apps.apple.com/us/app/draftkings-sports-casino/id${APP_ID}`;

export interface AppStats {
  icon: string;
  stars: string;
  ratings: string;
  /** Its place among the free apps in the Sports category, if it is in the top ten. */
  rank: number | null;
}

/** Apple updates both feeds about once a day. */
const getJson = async (url: string) => {
  const response = await fetch(url, { next: { revalidate: 86_400 }, signal: AbortSignal.timeout(5000) });
  if (!response.ok) throw new Error(`${url} answered ${response.status}`);
  return response.json();
};

const getRank = async () => {
  const { feed } = await getJson("https://itunes.apple.com/us/rss/topfreeapplications/limit=10/genre=6004/json");
  const index = feed.entry.findIndex((entry: { id: { attributes: Record<string, string> } }) => entry.id.attributes["im:id"] === APP_ID);
  return index === -1 ? null : index + 1;
};

/** The DraftKings Sports app's public App Store numbers, or null if Apple can't be reached. */
export const getAppStats = async (): Promise<AppStats | null> => {
  try {
    const [{ results }, rank] = await Promise.all([getJson(`https://itunes.apple.com/lookup?id=${APP_ID}&country=us`), getRank().catch(() => null)]);
    const { artworkUrl100, averageUserRating, userRatingCount } = results[0];
    return {
      icon: artworkUrl100,
      stars: averageUserRating.toFixed(1),
      ratings: new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 }).format(userRatingCount),
      rank,
    };
  } catch {
    return null;
  }
};
