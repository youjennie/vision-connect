"use client";

import { RefObject } from "react";

interface Props {
  width: number;
  height: number;
  rotation: number;
  cardRef: RefObject<HTMLDivElement | null>;
  onResize: (patch: { width: number; height: number }) => void;
  onRotate: (patch: { rotation: number }) => void;
  minSize?: number;
  maxSize?: number;
}

/**
 * Renders 4 corner resize dots + a top rotation handle for any selected object.
 * Resize is uniform scale around the object's center (aspect-ratio locked).
 */
export function TransformHandles({
  width,
  height,
  rotation,
  cardRef,
  onResize,
  onRotate,
  minSize = 24,
  maxSize = 2000,
}: Props) {
  const onCornerDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startDist = Math.max(1, Math.hypot(e.clientX - cx, e.clientY - cy));
    const startW = width;
    const startH = height;
    document.body.classList.add("dragging");
    const onMove = (ev: PointerEvent) => {
      const dist = Math.hypot(ev.clientX - cx, ev.clientY - cy);
      let scale = dist / startDist;
      // Clamp scale so we stay within size bounds
      const minScaleW = minSize / startW;
      const minScaleH = minSize / startH;
      const maxScaleW = maxSize / startW;
      const maxScaleH = maxSize / startH;
      scale = Math.max(minScaleW, minScaleH, Math.min(maxScaleW, maxScaleH, scale));
      onResize({ width: startW * scale, height: startH * scale });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.classList.remove("dragging");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  const onRotateDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!cardRef.current) return;
    const rect = cardRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const origRot = rotation;
    document.body.classList.add("dragging");
    const onMove = (ev: PointerEvent) => {
      const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      const deg = ((angle - startAngle) * 180) / Math.PI;
      onRotate({ rotation: origRot + deg });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.classList.remove("dragging");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <>
      <div className="rotate-line" />
      <div
        data-handle="rotate"
        onPointerDown={onRotateDown}
        className="handle-dot"
        style={{ top: -34, left: "calc(50% - 5px)", cursor: "grab" }}
        title="Rotate"
      />
      <div
        data-handle="resize"
        onPointerDown={onCornerDown}
        className="handle-dot"
        style={{ top: -5, left: -5, cursor: "nwse-resize" }}
      />
      <div
        data-handle="resize"
        onPointerDown={onCornerDown}
        className="handle-dot"
        style={{ top: -5, right: -5, cursor: "nesw-resize" }}
      />
      <div
        data-handle="resize"
        onPointerDown={onCornerDown}
        className="handle-dot"
        style={{ bottom: -5, left: -5, cursor: "nesw-resize" }}
      />
      <div
        data-handle="resize"
        onPointerDown={onCornerDown}
        className="handle-dot"
        style={{ bottom: -5, right: -5, cursor: "nwse-resize" }}
      />
    </>
  );
}
