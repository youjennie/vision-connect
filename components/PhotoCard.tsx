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
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [tempUrl, setTempUrl] = useState(obj.sourceUrl || "");

  useEffect(() => {
    setTempUrl(obj.sourceUrl || "");
  }, [obj.sourceUrl]);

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
      {obj.sourceUrl && !armed && selected && showLinkInput && (
        <a
          href={obj.sourceUrl}
          target="_blank"
          rel="noopener noreferrer"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            if (document.body.classList.contains("dragging")) {
              e.preventDefault();
            }
          }}
          className="absolute bottom-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 backdrop-blur-xs border border-stone-200 shadow-md text-stone-700 hover:text-amber-700 hover:bg-white hover:scale-105 transition-all duration-200"
          title={`Go to link: ${obj.sourceUrl}`}
        >
          <svg
            className="h-3.5 w-3.5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.5}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"
            />
          </svg>
        </a>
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
            <button
              data-handle="link"
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                setShowLinkInput(!showLinkInput);
              }}
              className={`px-2 py-0.5 text-[10px] tracking-widest uppercase border rounded-sm shadow-sm flex items-center gap-1 transition-all duration-150 ${
                showLinkInput || obj.sourceUrl
                  ? "border-amber-600 text-amber-700 bg-amber-50 hover:bg-amber-100/70"
                  : "bg-white border-stone-300 hover:bg-stone-50"
              }`}
            >
              {obj.sourceUrl ? "linked" : "link"}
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

          {showLinkInput && (
            <div
              onPointerDown={(e) => e.stopPropagation()}
              className="absolute right-0 -top-20 z-50 flex items-center gap-1 bg-white p-1.5 border border-stone-300 rounded-sm shadow-lg animate-in fade-in slide-in-from-bottom-2 duration-200"
              style={{ width: "260px" }}
            >
              <input
                type="text"
                placeholder="Enter link URL (e.g. https://...)"
                value={tempUrl}
                onChange={(e) => setTempUrl(e.target.value)}
                onKeyDown={(e) => {
                  e.stopPropagation();
                  if (e.key === "Enter") {
                    e.preventDefault();
                    onUpdate({ sourceUrl: tempUrl.trim() || undefined });
                    setShowLinkInput(false);
                  } else if (e.key === "Escape") {
                    e.stopPropagation();
                    setShowLinkInput(false);
                  }
                }}
                className="flex-1 px-2 py-1 text-[11px] border border-stone-200 rounded-xs focus:border-amber-500 focus:outline-hidden bg-stone-50"
                autoFocus
              />
              <button
                onClick={() => {
                  onUpdate({ sourceUrl: tempUrl.trim() || undefined });
                  setShowLinkInput(false);
                }}
                className="bg-stone-900 text-white px-2 py-1 text-[10px] rounded-xs font-semibold hover:bg-stone-800 transition-colors"
              >
                ✓
              </button>
              <button
                onClick={() => {
                  setTempUrl("");
                  onUpdate({ sourceUrl: undefined });
                  setShowLinkInput(false);
                }}
                className="bg-stone-100 text-stone-600 border border-stone-200 px-2 py-1 text-[10px] rounded-xs hover:bg-stone-200 transition-colors"
                title="Clear link"
              >
                ✕
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
