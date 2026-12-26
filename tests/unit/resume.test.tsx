import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { Resume } from "@/components/Resume";
import { useViewportMode, ViewportMode } from "@/hooks/useViewportMode";

let finishLoading: () => void;

vi.mock("react-pdf", () => ({
  pdfjs: { GlobalWorkerOptions: {}, version: "0.0.0" },
  Document: ({ file, children }: { file: string; children: React.ReactNode }) => (
    <div data-testid="document" data-file={file}>
      {children}
    </div>
  ),
  Page: ({ width, onLoadSuccess }: { width: number; onLoadSuccess: () => void }) => {
    finishLoading = onLoadSuccess;
    return <div data-testid="page" data-width={width} />;
  },
}));
vi.mock("@/hooks/useViewportMode", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/hooks/useViewportMode")>()),
  useViewportMode: vi.fn(),
}));

const setup = async (viewport: ViewportMode, windowWidth: number) => {
  vi.mocked(useViewportMode).mockReturnValue(viewport);
  vi.stubGlobal("innerWidth", windowWidth);
  render(<Resume />);
  // The PDF is a dynamic import.
  const page = await screen.findByTestId("page");
  act(() => finishLoading());
  return { page, section: page.closest("section")! };
};

describe("Resume", () => {
  let downloads: { href: string | null; download: string }[];

  beforeEach(() => {
    downloads = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (this: HTMLAnchorElement) {
      downloads.push({ href: this.getAttribute("href"), download: this.download });
    });
  });

  const expected = [{ href: "/ed-urban-resume.pdf", download: "ed-urban-resume.pdf" }];

  it("renders the resume PDF", async () => {
    await setup(ViewportMode.Desktop, 1440);
    expect(screen.getByTestId("document")).toHaveAttribute("data-file", "/ed-urban-resume.pdf");
  });

  it.each([
    [ViewportMode.Desktop, 1440, 800],
    [ViewportMode.Laptop, 700, 668],
    [ViewportMode.Tablet, 800, 600],
    [ViewportMode.Mobile, 500, 400],
    [ViewportMode.Mobile, 360, 328],
  ])("on %s at %ipx wide, renders the page %ipx wide", async (viewport, windowWidth, pageWidth) => {
    expect((await setup(viewport, windowWidth)).page).toHaveAttribute("data-width", String(pageWidth));
  });

  it("on desktop, downloads on click and shows the save cursor on hover", async () => {
    const { section } = await setup(ViewportMode.Desktop, 1440);
    expect(screen.queryByText("💾")).not.toBeInTheDocument();
    fireEvent.mouseEnter(section);
    expect(screen.getByText("💾")).toBeInTheDocument();
    fireEvent.mouseLeave(section);
    expect(screen.queryByText("💾")).not.toBeInTheDocument();

    fireEvent.click(section);
    expect(downloads).toEqual(expected);
    expect(screen.queryByText("💾 Download")).not.toBeInTheDocument();
  });

  it("downloads with Enter, and with no other key", async () => {
    const { section } = await setup(ViewportMode.Desktop, 1440);
    fireEvent.keyDown(section, { key: "a" });
    expect(downloads).toEqual([]);
    fireEvent.keyDown(section, { key: "Enter" });
    expect(downloads).toEqual(expected);
  });

  it("on mobile, downloads from the button and not from the page", async () => {
    const { section } = await setup(ViewportMode.Mobile, 400);
    fireEvent.click(section);
    expect(downloads).toEqual([]);
    fireEvent.click(screen.getByText("💾 Download"));
    expect(downloads).toEqual(expected);
  });

  it("on mobile, holds back the button until the PDF has loaded", async () => {
    vi.mocked(useViewportMode).mockReturnValue(ViewportMode.Mobile);
    render(<Resume />);
    await screen.findByTestId("page");
    expect(screen.queryByText("💾 Download")).not.toBeInTheDocument();
    act(() => finishLoading());
    expect(screen.getByText("💾 Download")).toBeInTheDocument();
  });
});
