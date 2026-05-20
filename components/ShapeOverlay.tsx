"use client";

import { RefObject, useRef } from "react";
import type { ShapeObj } from "@/lib/types";
import { TransformHandles } from "./TransformHandles";

interface Props {
  obj: ShapeObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<ShapeObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
}

function ShapeSvg({ obj }: { obj: ShapeObj }) {
  const sw = obj.strokeWidth ?? 0;
  const hasStroke = sw > 0 && obj.stroke && obj.stroke !== "none";
  const commonProps = {
    fill: obj.fill,
    stroke: hasStroke ? obj.stroke : "none",
    strokeWidth: sw,
    vectorEffect: "non-scaling-stroke" as const,
  };
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      style={{ display: "block", pointerEvents: "none" }}
      shapeRendering="geometricPrecision"
    >
      {obj.shape === "rect" && (
        <rect x="0" y="0" width="100" height="100" {...commonProps} />
      )}
      {obj.shape === "circle" && (
        <ellipse cx="50" cy="50" rx="50" ry="50" {...commonProps} />
      )}
      {obj.shape === "triangle" && (
        <polygon points="50,0 100,100 0,100" {...commonProps} />
      )}
      {obj.shape === "heart" && (
        <path
          d="M 50 92 C 14 64 0 38 24 18 C 36 10 50 18 50 30 C 50 18 64 10 76 18 C 100 38 86 64 50 92 Z"
          {...commonProps}
        />
      )}
    </svg>
  );
}

export function ShapeOverlay({
  obj,
  selected,
  containerRef,
  onUpdate,
  onSelect,
  onDelete,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.dataset.handle) return;
    e.preventDefault();
    e.stopPropagation();
    onSelect();
    const startX = e.clientX;
    const startY = e.clientY;
    const origX = obj.x;
    const origY = obj.y;
    const containerRect = containerRef.current?.getBoundingClientRect();
    document.body.classList.add("dragging");
    const onMove = (ev: PointerEvent) => {
      let nx = origX + (ev.clientX - startX);
      let ny = origY + (ev.clientY - startY);
      if (containerRect) {
        const halfW = obj.width / 2;
        const halfH = obj.height / 2;
        nx = Math.max(halfW, Math.min(containerRect.width - halfW, nx));
        ny = Math.max(halfH, Math.min(containerRect.height - halfH, ny));
      }
      onUpdate({ x: nx, y: ny });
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
    <div
      ref={ref}
      onPointerDown={onPointerDown}
      className={`absolute drop-in ${selected ? "selected-ring" : ""}`}
      style={{
        left: obj.x - obj.width / 2,
        top: obj.y - obj.height / 2,
        width: obj.width,
        height: obj.height,
        transform: `rotate(${obj.rotation}deg)`,
        zIndex: obj.zIndex,
        cursor: "grab",
      }}
    >
      <ShapeSvg obj={obj} />
      {selected && (
        <>
          <TransformHandles
            width={obj.width}
            height={obj.height}
            rotation={obj.rotation}
            cardRef={ref}
            onResize={(p) => onUpdate(p)}
            onRotate={(p) => onUpdate(p)}
          />
          <button
            data-handle="delete"
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="absolute -top-9 right-0 bg-white px-2 py-0.5 text-[10px] border border-stone-300 rounded-sm shadow-sm text-rose-700"
          >
            ✕
          </button>
        </>
      )}
    </div>
  );
}
