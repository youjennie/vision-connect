"use client";

import { RefObject, useEffect, useRef, useState } from "react";
import type { TextObj } from "@/lib/types";
import { TransformHandles } from "./TransformHandles";

const TEXT_COLORS = ["#ffffff", "#7a7263", "#1a1a1a"];

interface Props {
  obj: TextObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<TextObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
}

export function TextOverlay({ obj, selected, containerRef, onUpdate, onSelect, onDelete }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const [editing, setEditing] = useState(obj.text === "");
  const fontSizeRef = useRef(obj.fontSize);
  useEffect(() => {
    fontSizeRef.current = obj.fontSize;
  }, [obj.fontSize]);

  const onPointerDown = (e: React.PointerEvent) => {
    const target = e.target as HTMLElement;
    if (target.dataset.handle || target.tagName === "TEXTAREA" || target.tagName === "INPUT") return;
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
        nx = Math.max(20, Math.min(containerRect.width - 20, nx));
        ny = Math.max(10, Math.min(containerRect.height - 10, ny));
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
      onDoubleClick={() => setEditing(true)}
      className={`absolute text-obj drop-in ${selected ? "selected-ring" : ""}`}
      style={{
        left: obj.x - obj.width / 2,
        top: obj.y,
        width: obj.width,
        transform: `rotate(${obj.rotation}deg)`,
        zIndex: obj.zIndex,
        cursor: "grab",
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
          className="text-obj-edit"
          style={{ fontSize: obj.fontSize, color: obj.color }}
          placeholder="type here..."
          rows={2}
        />
      ) : (
        <div
          className={`text-obj-text ${!obj.text ? "is-placeholder" : ""}`}
          style={{ fontSize: obj.fontSize, color: obj.text ? obj.color : undefined }}
        >
          {obj.text || "double-click to edit"}
        </div>
      )}
      {selected && !editing && (
        <>
          <TransformHandles
            width={obj.width}
            height={obj.fontSize * 1.4}
            rotation={obj.rotation}
            cardRef={ref}
            onResize={(p) => onUpdate({ width: p.width, fontSize: obj.fontSize * (p.width / obj.width) })}
            onRotate={(p) => onUpdate(p)}
            minSize={40}
            maxSize={1200}
          />
          <div
            className="absolute -top-10 right-0 flex gap-1 items-center"
            style={{ pointerEvents: "auto", zIndex: 100 }}
          >
            {TEXT_COLORS.map((c) => (
              <button
                key={c}
                data-handle="text-color"
                onPointerDown={(e) => e.stopPropagation()}
                onMouseDown={(e) => e.stopPropagation()}
                onClick={(e) => {
                  e.stopPropagation();
                  onUpdate({ color: c });
                }}
                className="w-5 h-5 rounded-sm shadow-sm"
                style={{
                  background: c,
                  border: `1.5px solid ${obj.color === c ? "#26221b" : "#d8d4ca"}`,
                  boxShadow: obj.color === c ? "0 0 0 1px #ffffff, 0 0 0 2px #26221b" : "0 1px 2px rgba(0,0,0,0.08)",
                }}
                title={c}
                aria-label={`text color ${c}`}
              />
            ))}
            <button
              data-handle="font-down"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onUpdate({ fontSize: Math.max(10, Math.round(fontSizeRef.current - 2)) });
              }}
              className="bg-white px-3 py-1 text-[13px] font-serif border border-stone-300 rounded-sm shadow-sm hover:bg-stone-50"
              title="Smaller"
            >
              A−
            </button>
            <button
              data-handle="font-up"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onUpdate({ fontSize: Math.min(120, Math.round(fontSizeRef.current + 2)) });
              }}
              className="bg-white px-3 py-1 text-[15px] font-serif border border-stone-300 rounded-sm shadow-sm hover:bg-stone-50"
              title="Bigger"
            >
              A+
            </button>
            <button
              data-handle="delete"
              onPointerDown={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onClick={(e) => {
                e.stopPropagation();
                onDelete();
              }}
              className="bg-white px-2 py-1 text-[11px] border border-stone-300 rounded-sm shadow-sm text-rose-700 hover:bg-rose-50"
            >
              ✕
            </button>
          </div>
        </>
      )}
    </div>
  );
}
