import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { CarouselControls } from "@/components/CarouselControls";

const setup = (props: Partial<React.ComponentProps<typeof CarouselControls>> = {}) => {
  const onNavigate = vi.fn();
  const onGoToIndex = vi.fn();
  const onParentClick = vi.fn();
  render(
    <div onClick={onParentClick}>
      <CarouselControls totalImages={3} currentIndex={1} showControls onNavigate={onNavigate} onGoToIndex={onGoToIndex} {...props} />
    </div>,
  );
  return { onNavigate, onGoToIndex, onParentClick, buttons: screen.queryAllByRole("button") };
};

describe("CarouselControls", () => {
  it("renders nothing for a single image", () => {
    expect(setup({ totalImages: 1 }).buttons).toHaveLength(0);
  });

  it("hides the arrows but keeps the indicators when controls are off", () => {
    expect(setup({ showControls: false }).buttons).toHaveLength(3);
  });

  it("navigates with the arrows and indicators without clicking through to the image", () => {
    const { buttons, onNavigate, onGoToIndex, onParentClick } = setup();
    expect(buttons).toHaveLength(5);
    fireEvent.click(buttons[0]);
    fireEvent.click(buttons[1]);
    expect(onNavigate.mock.calls).toEqual([["left"], ["right"]]);
    fireEvent.click(buttons[4]);
    expect(onGoToIndex).toHaveBeenCalledExactlyOnceWith(2);
    // The image underneath opens fullscreen on click.
    expect(onParentClick).not.toHaveBeenCalled();
  });

  it("highlights the current image's indicator", () => {
    const { buttons } = setup({ showControls: false });
    expect(buttons.map((button) => button.classList.contains("bg-white"))).toEqual([false, true, false]);
  });
});
