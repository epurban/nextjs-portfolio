import { render, screen } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { describe, expect, it, vi } from "vitest";
import { Navbar } from "@/components/Nav";

vi.mock("next/navigation", () => ({ usePathname: vi.fn() }));
vi.mock("next-view-transitions", () => ({ Link: (props: React.ComponentProps<"a">) => <a {...props} /> }));

describe("Navbar", () => {
  it.each([
    ["/", "home"],
    ["/experience", "experience"],
    ["/education", "education"],
    ["/resume", "resume"],
    ["/missing", undefined],
  ])("on %s highlights %s", (pathname, active) => {
    vi.mocked(usePathname).mockReturnValue(pathname);
    render(<Navbar />);
    const links = screen.getAllByRole("link");
    expect(links.map((link) => [link.textContent, link.getAttribute("href")])).toEqual([
      ["home", "/"],
      ["experience", "/experience"],
      ["education", "/education"],
      ["resume", "/resume"],
    ]);
    expect(links.filter((link) => link.classList.contains("font-medium")).map((link) => link.textContent)).toEqual(active ? [active] : []);
  });
});
