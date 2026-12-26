import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ProjectCard, type ProjectCardProps } from "@/components/ProjectCard";

vi.mock("next/image", () => import("./next-image-mock"));

const base: ProjectCardProps = {
  title: "Pick6",
  description: "A fantasy game",
  logo: { url: "/logo.png", alt: "Pick6 logo" },
  images: [
    { url: "/one.jpg", alt: "Shot one" },
    { url: "/two.jpg", alt: "Shot two" },
    { url: "/three.jpg", alt: "Shot three" },
  ],
};

const opener = () => screen.getByRole("button", { name: /in fullscreen$/ });
const modal = () => document.querySelector<HTMLElement>(".fixed.inset-0");
const settle = () => act(() => new Promise((resolve) => setTimeout(resolve, 360)));

describe("ProjectCard", () => {
  it("shows the title, description, logo and first image", () => {
    render(<ProjectCard {...base} />);
    expect(screen.getByText("Pick6")).toBeVisible();
    expect(screen.getByText("A fantasy game")).toBeVisible();
    expect(screen.getByAltText("Pick6 logo")).toHaveAttribute("src", "/logo.png");
    expect(screen.getByAltText("Shot one")).toHaveAttribute("src", "/one.jpg");
    expect(screen.queryByAltText("Shot two")).not.toBeInTheDocument();
  });

  it("links out in a new tab only when it has both a text and a URL", () => {
    const { rerender } = render(<ProjectCard {...base} linkText="Visit Site" linkUrl="https://example.com" />);
    const link = screen.getByRole("link", { name: "Visit Site" });
    expect(link).toHaveAttribute("href", "https://example.com");
    expect(link).toHaveAttribute("target", "_blank");

    rerender(<ProjectCard {...base} linkText="Visit Site" />);
    expect(screen.queryByRole("link")).not.toBeInTheDocument();
  });

  it("has no carousel or fullscreen opener without images", () => {
    render(<ProjectCard {...base} images={[]} />);
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("keeps the image transparent until it loads, then fades it in", () => {
    render(<ProjectCard {...base} />);
    const image = screen.getByAltText("Shot one");
    expect(image).toHaveClass("opacity-0", "transition-opacity");
    fireEvent.load(image);
    expect(image).toHaveClass("opacity-100");
    expect(image).not.toHaveClass("opacity-0");
  });

  it.each([
    [true, "object-bottom"],
    [false, "object-top"],
  ])("cutoffAtTop=%s anchors the image with %s", (cutoffAtTop, className) => {
    render(<ProjectCard {...base} cutoffAtTop={cutoffAtTop} />);
    expect(screen.getByAltText("Shot one")).toHaveClass(className);
  });

  it.each(["{Enter}", " "])("opens fullscreen from the keyboard with %j", async (key) => {
    render(<ProjectCard {...base} />);
    expect(modal()).toBeNull();
    act(() => opener().focus());
    await userEvent.keyboard(key);
    expect(within(modal()!).getByAltText("Shot one")).toBeInTheDocument();
  });

  it("opens fullscreen on the image the card is showing", async () => {
    render(<ProjectCard {...base} />);
    // The indicators are the card's only buttons with no accessible name.
    const indicators = screen.getAllByRole("button", { name: "" });
    fireEvent.click(indicators[2]);
    expect(opener()).toHaveAccessibleName("Open Pick6 image 3 of 3 in fullscreen");
    await settle();
    fireEvent.click(opener());
    expect(within(modal()!).getByAltText("Shot three")).toBeInTheDocument();
  });

  it("closes on the backdrop and the close button, but not on the image", async () => {
    render(<ProjectCard {...base} />);
    fireEvent.click(opener());
    fireEvent.click(within(modal()!).getByAltText("Shot one"));
    await settle();
    expect(modal()).not.toBeNull();

    fireEvent.click(modal()!);
    await waitFor(() => expect(modal()).toBeNull());

    fireEvent.click(opener());
    const close = modal()!.querySelector("svg.lucide-x")!.closest("button")!;
    fireEvent.click(close);
    await waitFor(() => expect(modal()).toBeNull());
  });
});
