import { useRef, type MouseEvent, type PointerEvent } from "react";

/** How far a finger or mouse has to move sideways to count as a swipe. */
const MIN_SWIPE_PX = 40;

/**
 * Calls onSwipe with 1 for a swipe to the left (next) or -1 to the right (previous).
 * Spread the result on an element. Give it touch-action: pan-y too, so the browser
 * keeps scrolling the page for up and down moves.
 */
export function useSwipe(onSwipe: (direction: 1 | -1) => void) {
  const start = useRef<{ x: number; y: number } | null>(null);
  const hasSwiped = useRef(false);

  return {
    onPointerDown: ({ clientX, clientY }: PointerEvent) => {
      start.current = { x: clientX, y: clientY };
      hasSwiped.current = false;
    },
    onPointerUp: ({ clientX, clientY }: PointerEvent) => {
      if (!start.current) return;
      const across = clientX - start.current.x;
      const down = clientY - start.current.y;
      start.current = null;
      if (Math.abs(across) < MIN_SWIPE_PX || Math.abs(across) < Math.abs(down)) return;
      hasSwiped.current = true;
      onSwipe(across < 0 ? 1 : -1);
    },
    // The browser took over, such as to scroll the page.
    onPointerCancel: () => {
      start.current = null;
    },
    /** Stops a mouse swipe over a link from opening it. Enter on the keyboard has no detail. */
    onClickCapture: (event: MouseEvent) => {
      if (hasSwiped.current && event.detail > 0) event.preventDefault();
      hasSwiped.current = false;
    },
  };
}
