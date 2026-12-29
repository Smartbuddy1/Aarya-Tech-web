import React, { useCallback, useEffect, useRef, useState } from "react";
import { RotateCcw, ZoomIn, ZoomOut } from "lucide-react";

const INITIAL_TRANSFORM = { scale: 1, x: 0, y: 0 };
const MAX_SCALE = 4;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function getPointerMetrics(pointers) {
  const [first, second = first] = pointers.values();
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
    distance: Math.hypot(second.x - first.x, second.y - first.y),
  };
}

/**
 * Anchor wrapper that invokes an SPA navigation/modal callback on unmodified left-clicks.
 */
export function PhotoLink({ href, onNavigate, children, ...props }) {
  const handleClick = (event) => {
    if (
      !onNavigate ||
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }
    event.preventDefault();
    onNavigate();
  };

  return (
    <a href={href} onClick={handleClick} {...props}>
      {children}
    </a>
  );
}

/**
 * Image surface supporting pinch/wheel/keyboard zoom and drag panning inside the media viewer.
 */
export function ZoomablePhoto({ src, alt, loading = "lazy", viewer = false }) {
  const surfaceRef = useRef(null);
  const imgRef = useRef(null);
  const pointersRef = useRef(new Map());
  const gestureRef = useRef(null);
  const draggedRef = useRef(false);
  const transformRef = useRef(INITIAL_TRANSFORM);
  const [transform, setTransform] = useState(INITIAL_TRANSFORM);

  const applyTransform = useCallback((base, targetScale, origin, focal = origin) => {
    const img = imgRef.current;
    const surface = surfaceRef.current;
    if (!img?.naturalWidth || !surface) return;

    const { left, top, width, height } = surface.getBoundingClientRect();
    const centerX = left + width / 2;
    const centerY = top + height / 2;
    const fitRatio = Math.min(width / img.naturalWidth, height / img.naturalHeight);

    const nextScale = clamp(targetScale, 1, MAX_SCALE);
    const scaleFactor = nextScale / base.scale;
    const maxOffsetX = Math.max(0, (fitRatio * img.naturalWidth * nextScale - width) / 2);
    const maxOffsetY = Math.max(0, (fitRatio * img.naturalHeight * nextScale - height) / 2);

    const originX = origin?.x ?? centerX;
    const originY = origin?.y ?? centerY;
    const focalX = focal?.x ?? centerX;
    const focalY = focal?.y ?? centerY;

    const next = {
      scale: nextScale,
      x: clamp(focalX - centerX + (centerX + base.x - originX) * scaleFactor, -maxOffsetX, maxOffsetX),
      y: clamp(focalY - centerY + (centerY + base.y - originY) * scaleFactor, -maxOffsetY, maxOffsetY),
    };

    transformRef.current = next;
    setTransform(next);
  }, []);

  useEffect(() => {
    const surface = surfaceRef.current;
    if (!surface) return undefined;

    const dialog = viewer ? surface.closest('[role="dialog"]') : null;
    const wheelTarget = dialog || surface;
    const keyTarget = dialog || surface.closest("a");

    const onWheel = (event) => {
      if (!event.ctrlKey && !event.metaKey && !(viewer && surface.contains(event.target))) {
        return;
      }
      event.preventDefault();
      const deltaMultiplier = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? surface.clientHeight : 1;
      const factor = Math.exp(-clamp(event.deltaY * deltaMultiplier, -300, 300) * 0.005);
      applyTransform(transformRef.current, transformRef.current.scale * factor, {
        x: event.clientX,
        y: event.clientY,
      });
    };

    const onKeyDown = (event) => {
      const currentScale = transformRef.current.scale;
      let nextScale;
      if (event.key === "+" || event.key === "=") {
        nextScale = currentScale * 1.5;
      } else if (event.key === "-") {
        nextScale = currentScale / 1.5;
      } else if (event.key === "0") {
        nextScale = 1;
      } else {
        return;
      }
      event.preventDefault();
      applyTransform(transformRef.current, nextScale);
    };

    const onResize = () => {
      if (transformRef.current.scale !== 1) {
        applyTransform(transformRef.current, 1);
      }
    };

    wheelTarget.addEventListener("wheel", onWheel, { passive: false });
    keyTarget?.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onResize);

    return () => {
      wheelTarget.removeEventListener("wheel", onWheel);
      keyTarget?.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onResize);
    };
  }, [viewer, applyTransform]);

  const onPointerDown = (event) => {
    if (event.button !== 0 || pointersRef.current.size >= 2) return;
    if (!pointersRef.current.size) {
      draggedRef.current = false;
    }
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });
    event.currentTarget.setPointerCapture(event.pointerId);
    gestureRef.current = {
      start: transformRef.current,
      origin: getPointerMetrics(pointersRef.current),
    };
    if (pointersRef.current.size === 2) {
      draggedRef.current = true;
    }
  };

  const onPointerMove = (event) => {
    if (!pointersRef.current.has(event.pointerId) || !gestureRef.current) return;
    pointersRef.current.set(event.pointerId, { x: event.clientX, y: event.clientY });

    const { start, origin } = gestureRef.current;
    const current = getPointerMetrics(pointersRef.current);

    if (!draggedRef.current && Math.hypot(current.x - origin.x, current.y - origin.y) < 4) {
      return;
    }
    draggedRef.current = true;
    if (!origin.distance && start.scale === 1) return;

    const nextScale = origin.distance ? (start.scale * current.distance) / origin.distance : start.scale;
    applyTransform(start, nextScale, origin, current);
  };

  const onPointerEnd = (event) => {
    if (!pointersRef.current.delete(event.pointerId)) return;
    gestureRef.current = pointersRef.current.size
      ? { start: transformRef.current, origin: getPointerMetrics(pointersRef.current) }
      : null;
  };

  const onSurfaceClick = (event) => {
    if (draggedRef.current && event.detail !== 0) {
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    if (viewer) {
      applyTransform(
        transformRef.current,
        transformRef.current.scale > 1 ? 1 : 2,
        event.detail ? { x: event.clientX, y: event.clientY } : undefined
      );
    }
  };

  const isTransformed = transform.scale !== 1 || transform.x !== 0 || transform.y !== 0;
  const SurfaceTag = viewer ? "button" : "span";
  const surfaceProps = viewer
    ? { type: "button", "aria-label": transform.scale > 1 ? "Fit photo" : "Enlarge photo" }
    : {};

  return (
    <>
      <SurfaceTag
        ref={surfaceRef}
        className={`photo-zoom-surface${transform.scale > 1 ? " is-zoomed" : ""}`}
        {...surfaceProps}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onLostPointerCapture={onPointerEnd}
        onClick={onSurfaceClick}
      >
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          loading={loading}
          decoding={viewer ? "sync" : "async"}
          draggable={false}
          style={isTransformed ? { transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})` } : undefined}
        />
      </SurfaceTag>

      {viewer && (
        <div className="photo-zoom-controls" role="group" aria-label="Photo zoom">
          <button
            type="button"
            aria-label="Zoom out"
            disabled={transform.scale <= 1}
            onClick={() => applyTransform(transformRef.current, transform.scale / 1.5)}
          >
            <ZoomOut size={18} />
          </button>
          <output aria-label="Photo magnification">{Math.round(transform.scale * 100)}%</output>
          <button
            type="button"
            aria-label="Zoom in"
            disabled={transform.scale >= MAX_SCALE}
            onClick={() => applyTransform(transformRef.current, transform.scale * 1.5)}
          >
            <ZoomIn size={18} />
          </button>
          <button
            type="button"
            aria-label="Reset photo zoom"
            disabled={transform.scale <= 1}
            onClick={() => applyTransform(transformRef.current, 1)}
          >
            <RotateCcw size={17} />
          </button>
        </div>
      )}
    </>
  );
}
