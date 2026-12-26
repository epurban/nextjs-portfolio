import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AppStoreLink } from "@/components/AppStoreLink";
import { APP_STORE_URL, getAppStats } from "@/lib/app-store";

const APP = { artworkUrl100: "https://is1-ssl.mzstatic.com/image/thumb/a.png", averageUserRating: 4.82124, userRatingCount: 1445128 };
const entry = (id: string) => ({ id: { attributes: { "im:id": id } } });

/** Each answer is a body, or null for an error. */
const stubApple = (lookup: unknown, chart: unknown) =>
  vi.stubGlobal("fetch", async (url: string) => {
    const body = url.includes("/lookup") ? lookup : chart;
    return new Response(JSON.stringify(body), { status: body ? 200 : 503 });
  });

describe("getAppStats", () => {
  it("reads the rating and the place in the Sports chart", async () => {
    stubApple({ results: [APP] }, { feed: { entry: [entry("1"), entry("1375031369")] } });
    expect(await getAppStats()).toEqual({ icon: APP.artworkUrl100, stars: "4.8", ratings: "1.4M", rank: 2 });
  });

  it("leaves the place out when the app isn't in the chart, or the chart fails", async () => {
    stubApple({ results: [APP] }, { feed: { entry: [entry("1")] } });
    expect(await getAppStats()).toMatchObject({ stars: "4.8", rank: null });
    stubApple({ results: [APP] }, null);
    expect(await getAppStats()).toMatchObject({ stars: "4.8", rank: null });
  });

  it("is null when the app can't be read, so that the build still passes", async () => {
    stubApple(null, null);
    expect(await getAppStats()).toBeNull();
    stubApple({ results: [] }, null);
    expect(await getAppStats()).toBeNull();
  });
});

describe("AppStoreLink", () => {
  const stats = { icon: APP.artworkUrl100, stars: "4.8", ratings: "1.4M", rank: 2 };
  const open = async () => {
    fireEvent.focus(screen.getByRole("link", { name: "DraftKings Sports app" }));
    return screen.findByRole("tooltip");
  };

  it("shows the numbers in a popup that links to the same place", async () => {
    render(<AppStoreLink stats={stats} />);
    expect(await open()).toHaveTextContent("4.8 stars from 1.4M ratings, #2 free app in Sports");
    expect(screen.getByRole("link", { name: /DraftKings Sports on the App Store/ })).toHaveAttribute("href", APP_STORE_URL);
  });

  it("leaves out a place it doesn't have", async () => {
    render(<AppStoreLink stats={{ ...stats, rank: null }} />);
    expect(await open()).toHaveTextContent(/ratings$/);
  });

  it("is only a link without numbers", () => {
    render(<AppStoreLink stats={null} />);
    const link = screen.getByRole("link");
    fireEvent.focus(link);
    expect(link).toHaveAttribute("href", APP_STORE_URL);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});
