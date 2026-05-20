"use client";

import { RefObject, useRef, useState } from "react";
import type { MemoObj } from "@/lib/types";

const DEFAULT_COLOR = "#fff5a8";

interface Props {
  obj: MemoObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<MemoObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
}

export function MemoCard({ obj, selected, containerRef, onUpdate, onSelect, onDelete }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(obj.text === "");

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.dataset.handle || target.tagName === "TEXTAREA") return;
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
        nx = Math.max(50, Math.min(containerRect.width - 50, nx));
        ny = Math.max(20, Math.min(containerRect.height - 20, ny));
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

  const color = obj.color ?? DEFAULT_COLOR;
  const SIZE = obj.width;

  return (
    <div
      ref={ref}
      onPointerDown={onPointerDown}
      onDoubleClick={() => setEditing(true)}
      className={`absolute post-it drop-in ${selected ? "selected-ring" : ""}`}
      style={{
        left: obj.x - SIZE / 2,
        top: obj.y - SIZE / 2,
        width: SIZE,
        height: SIZE,
        transform: `rotate(${obj.rotation}deg)`,
        zIndex: obj.zIndex,
        cursor: "grab",
        background: color,
      }}
    >
      {editing ? (
        <textarea
          data-handle="edit"
          autoFocus
          value={obj.text}
          onChange={(e) => onUpdate({ text: e.target.value })}
          onBlur={() => setEditing(false)}
          onPointerDown={(e) => e.stopPropagation()}
          className="post-it-text post-it-edit"
          placeholder="memo..."
        />
      ) : (
        <div className="post-it-text">{obj.text || "double-click to write"}</div>
      )}
      {selected && !editing && (
        <button
          data-handle="delete"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onDelete();
          }}
          className="absolute -top-7 right-0 bg-white px-2 py-0.5 text-[10px] border border-stone-300 rounded-sm shadow-sm text-rose-700 hover:bg-rose-50"
        >
          ✕
        </button>
      )}
    </div>
  );
}
