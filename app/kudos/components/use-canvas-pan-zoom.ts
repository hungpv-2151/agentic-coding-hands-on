"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PointerEvent as ReactPointerEvent } from "react";

/**
 * Pan and zoom for the SPOTLIGHT canvas (spec B.7, MoMorph test case cac4b7a3).
 *
 * One transform, applied to a single SVG `<g>` — deliberately not d3-zoom. The
 * behaviour needed here is a drag and a wheel, which is a dozen lines of state; the
 * dependency would bring an event-handling model of its own that has to be
 * reconciled with React's.
 *
 * `mode` is what the B.7.2 button toggles: the wheel always zooms, but a pointer
 * drag either pans or zooms depending on it.
 */

export type PanZoomMode = "pan" | "zoom";

export interface CanvasTransform {
  x: number;
  y: number;
  k: number;
}

const MIN_SCALE = 0.5;
const MAX_SCALE = 3;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function useCanvasPanZoom() {
  const [mode, setMode] = useState<PanZoomMode>("pan");
  const [transform, setTransform] = useState<CanvasTransform>({ x: 0, y: 0, k: 1 });
  const dragging = useRef(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  /**
   * WHEEL ZOOM MUST BE A NATIVE, NON-PASSIVE LISTENER.
   *
   * React's `onWheel` cannot work here. React attaches its root `wheel` listener with
   * `{ passive: true }` — verified in the installed build, `react-dom-client.development.js`
   * around the `"wheel" !== domEventName` guard — and `preventDefault()` inside a passive
   * listener is ignored, with a browser console warning. The observable effect is that
   * zooming appears to do nothing while the PAGE scrolls underneath the canvas.
   *
   * Registering directly on the element with `{ passive: false }` is the only way to
   * claim the gesture. Hence the ref: the component must attach `svgRef`, not an
   * `onWheel` prop.
   */
  useEffect(() => {
    const node = svgRef.current;
    if (!node) return;

    function handleWheel(event: WheelEvent) {
      event.preventDefault();
      const delta = -event.deltaY * 0.001;
      setTransform((prev) => ({
        ...prev,
        k: clamp(prev.k * (1 + delta), MIN_SCALE, MAX_SCALE),
      }));
    }

    node.addEventListener("wheel", handleWheel, { passive: false });
    return () => node.removeEventListener("wheel", handleWheel);
  }, []);

  const toggleMode = useCallback(
    () => setMode((prev) => (prev === "pan" ? "zoom" : "pan")),
    [],
  );

  const onPointerDown = useCallback((event: ReactPointerEvent<SVGSVGElement>) => {
    dragging.current = true;
    // Capture, so a drag that leaves the canvas keeps tracking rather than sticking
    // mid-gesture — the usual failure when a pointer exits the element.
    event.currentTarget.setPointerCapture(event.pointerId);
  }, []);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent<SVGSVGElement>) => {
      if (!dragging.current) return;

      setTransform((prev) =>
        mode === "pan"
          ? { ...prev, x: prev.x + event.movementX, y: prev.y + event.movementY }
          : {
              ...prev,
              // Dragging UP zooms in, matching how a map behaves.
              k: clamp(prev.k * (1 - event.movementY * 0.005), MIN_SCALE, MAX_SCALE),
            },
      );
    },
    [mode],
  );

  const onPointerUp = useCallback((event: ReactPointerEvent<SVGSVGElement>) => {
    dragging.current = false;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }, []);

  return {
    mode,
    toggleMode,
    transform,
    /**
     * MUST be attached to the same `<svg>` the handlers go on — the wheel listener
     * is registered natively against this node (see the effect above).
     */
    svgRef,
    /** Spread straight onto the `<svg>`. Wheel is deliberately absent. */
    handlers: {
      onPointerDown,
      onPointerMove,
      onPointerUp,
      // Ending the drag on leave as well, so releasing the button outside the
      // window does not leave the canvas convinced it is still being dragged.
      onPointerLeave: onPointerUp,
    },
  };
}
