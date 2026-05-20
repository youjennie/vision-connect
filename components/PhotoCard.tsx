"use client";

import { RefObject, useEffect, useRef, useState } from "react";
import type { PhotoObj, Pt, ToolKind } from "@/lib/types";
import { TransformHandles } from "./TransformHandles";

interface Props {
  obj: PhotoObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<PhotoObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
  onFlip: () => void;
  armed: ToolKind | null;
}

function toPhotoLocal(
  albumPt: Pt,
  photo: { x: number; y: number; width: number; height: number; rotation: number },
): Pt {
  const dx = albumPt.x - photo.x;
  const dy = albumPt.y - photo.y;
  const θ = (-photo.rotation * Math.PI) / 180;
  const rx = dx * Math.cos(θ) - dy * Math.sin(θ);
  const ry = dx * Math.sin(θ) + dy * Math.cos(θ);
  return { x: rx + photo.width / 2, y: ry + photo.height / 2 };
}

export function PhotoCard({
  obj,
  selected,
  containerRef,
  onUpdate,
  onSelect,
  onDelete,
  onFlip,
  armed,
}: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [cutPreview, setCutPreview] = useState<Pt[] | null>(null);

  useEffect(() => {
    if (!cutPreview) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setCutPreview(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [cutPreview]);

  const onCardPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.dataset.handle) return;

    /* Scissors cut */
    if (armed === "scissors") {
      e.preventDefault();
      e.stopPropagation();
      const containerRect = containerRef.current?.getBoundingClientRect();
      if (!containerRect) return;
      const localStart = toPhotoLocal(
        { x: e.clientX - containerRect.left, y: e.clientY - containerRect.top },
        obj,
      );
      const points: Pt[] = [localStart];
      setCutPreview(points);
      document.body.classList.add("dragging");

      const onMove = (ev: PointerEvent) => {
        const rectNow = containerRef.current?.getBoundingClientRect();
        if (!rectNow) return;
        const local = toPhotoLocal(
          { x: ev.clientX - rectNow.left, y: ev.clientY - rectNow.top },
          obj,
        );
        const last = points[points.length - 1];
        if (!last || Math.hypot(local.x - last.x, local.y - last.y) > 3) {
          points.push(local);
          setCutPreview([...points]);
        }
      };
      const onUp = () => {
        window.removeEventListener("pointermove", onMove);
        window.removeEventListener("pointerup", onUp);
        document.body.classList.remove("dragging");
        if (points.length >= 4) {
          // Normalize to 0–1 relative to current photo size so the cut
          // stays correct when the photo is resized later.
          const d =
            "M " +
            points
              .map((p) => `${(p.x / obj.width).toFixed(4)} ${(p.y / obj.height).toFixed(4)}`)
              .join(" L ") +
            " Z";
          onUpdate({ cutPath: d });
        }
        setCutPreview(null);
      };
      window.addEventListener("pointermove", onMove);
      window.addEventListener("pointerup", onUp);
      return;
    }

    if (armed) return;

    /* Default drag */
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

  // Photo clipping via SVG clipPath in objectBoundingBox units
  // — the cut auto-scales when the photo is resized.
  const clipId = `cut-${obj.id}`;
  const clipStyle: React.CSSProperties = obj.cutPath
    ? {
        clipPath: `url(#${clipId})`,
        WebkitClipPath: `url(#${clipId})`,
      }
    : {};

  return (
    <div
      ref={ref}
      data-photo-id={obj.id}
      onPointerDown={onCardPointerDown}
      className={`absolute photo-cutout drop-in ${selected ? "selected-ring" : ""}`}
      style={{
        left: obj.x - obj.width / 2,
        top: obj.y - obj.height / 2,
        width: obj.width,
        height: obj.height,
        transform: `rotate(${obj.rotation}deg)`,
        zIndex: obj.zIndex,
        cursor: armed === "scissors" ? "crosshair" : armed ? "default" : "grab",
      }}
    >
      {obj.cutPath && (
        <svg
          width="0"
          height="0"
          style={{ position: "absolute", pointerEvents: "none" }}
          aria-hidden
        >
          <defs>
            <clipPath id={clipId} clipPathUnits="objectBoundingBox">
              <path d={obj.cutPath} />
            </clipPath>
          </defs>
        </svg>
      )}
      <img
        src={obj.src}
        alt=""
        draggable={false}
        style={{
          transform: obj.flipX ? "scaleX(-1)" : undefined,
          ...clipStyle,
        }}
      />
      {cutPreview && cutPreview.length > 1 && (
        <svg
          width={obj.width}
          height={obj.height}
          style={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            zIndex: 100,
            mixBlendMode: "difference",
          }}
        >
          <path
            d={"M " + cutPreview.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ")}
            stroke="#ffffff"
            strokeWidth={1.8}
            fill="none"
            strokeDasharray="5 4"
            strokeLinecap="round"
          />
        </svg>
      )}
      {selected && !armed && (
        <>
          <TransformHandles
            width={obj.width}
            height={obj.height}
            rotation={obj.rotation}
            cardRef={ref}
            onResize={(p) => onUpdate(p)}
            onRotate={(p) => onUpdate(p)}
          />
          <div className="absolute -top-9 right-0 flex gap-1" style={{ pointerEvents: "auto" }}>
            <button
              data-handle="flip"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onFlip();
              }}
              className="bg-white px-2 py-0.5 text-[10px] tracking-widest uppercase border border-stone-300 rounded-sm shadow-sm hover:bg-stone-50"
            >
              flip
            </button>
            {obj.cutPath && (
              <button
                data-handle="uncut"
                onPointerDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate({ cutPath: undefined });
                }}
                className="bg-white px-2 py-0.5 text-[10px] tracking-widest uppercase border border-stone-300 rounded-sm shadow-sm hover:bg-stone-50"
              >
                uncut
              </button>
            )}
            <button
              data-handle="delete"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="bg-white px-2 py-0.5 text-[10px] border border-stone-300 rounded-sm shadow-sm text-rose-700 hover:bg-rose-50"
            >
              ✕
            </button>
          </div>
        </>
      )}
    </div>
  );
}
