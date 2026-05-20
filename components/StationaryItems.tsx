"use client";

import { RefObject, useRef } from "react";
import type { TapeObj, PinObj, WaxObj, StickerObj } from "@/lib/types";
import { TransformHandles } from "./TransformHandles";

const TAPE_HEIGHT = 26;
const PIN_SIZE = 14;

function useDrag<T extends { x: number; y: number }>(
  obj: T,
  containerRef: RefObject<HTMLDivElement | null>,
  onUpdate: (patch: Partial<T>) => void,
  onSelect: () => void,
  margin = 8,
) {
  return (e: React.PointerEvent) => {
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
        nx = Math.max(margin, Math.min(containerRect.width - margin, nx));
        ny = Math.max(margin, Math.min(containerRect.height - margin, ny));
      }
      onUpdate({ x: nx, y: ny } as Partial<T>);
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      document.body.classList.remove("dragging");
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };
}

function DeleteBtn({ onDelete, top = -7 }: { onDelete: () => void; top?: number }) {
  return (
    <button
      data-handle="delete"
      onPointerDown={(e) => e.stopPropagation()}
      onClick={(e) => {
        e.stopPropagation();
        onDelete();
      }}
      className="absolute -right-2 bg-white px-1.5 py-0 text-[10px] border border-stone-300 rounded-sm shadow-sm text-rose-700"
      style={{ top }}
    >
      ✕
    </button>
  );
}

export function TapeOverlay({
  obj,
  selected,
  containerRef,
  onUpdate,
  onSelect,
  onDelete,
}: {
  obj: TapeObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<TapeObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onPointerDown = useDrag(obj, containerRef, onUpdate, onSelect);

  const onRotateDown = (e: React.PointerEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!ref.current) return;
    const rect = ref.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const startAngle = Math.atan2(e.clientY - cy, e.clientX - cx);
    const origRot = obj.rotation;
    const onMove = (ev: PointerEvent) => {
      const angle = Math.atan2(ev.clientY - cy, ev.clientX - cx);
      const deg = ((angle - startAngle) * 180) / Math.PI;
      onUpdate({ rotation: origRot + deg });
    };
    const onUp = () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
    };
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  };

  return (
    <div
      ref={ref}
      onPointerDown={onPointerDown}
      className={`absolute tape tape-${obj.style} drop-in ${selected ? "selected-ring" : ""}`}
      style={{
        left: obj.x - obj.length / 2,
        top: obj.y - TAPE_HEIGHT / 2,
        width: obj.length,
        height: TAPE_HEIGHT,
        transform: `rotate(${obj.rotation}deg)`,
        zIndex: obj.zIndex,
        cursor: "grab",
      }}
    >
      {selected && (
        <>
          <div
            data-handle="rotate"
            onPointerDown={onRotateDown}
            className="handle-dot"
            style={{ top: -22, left: "calc(50% - 5px)", cursor: "grab" }}
          />
          <DeleteBtn onDelete={onDelete} />
        </>
      )}
    </div>
  );
}

export function PinOverlay({
  obj,
  selected,
  containerRef,
  onUpdate,
  onSelect,
  onDelete,
}: {
  obj: PinObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<PinObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const onPointerDown = useDrag(obj, containerRef, onUpdate, onSelect, 4);
  return (
    <div
      onPointerDown={onPointerDown}
      className={`absolute drop-in ${selected ? "selected-ring" : ""}`}
      style={{
        left: obj.x - PIN_SIZE / 2,
        top: obj.y - PIN_SIZE / 2,
        width: PIN_SIZE,
        height: PIN_SIZE,
        zIndex: obj.zIndex,
        cursor: "grab",
      }}
    >
      <div className="pearl-pin w-full h-full rounded-full" />
      {selected && <DeleteBtn onDelete={onDelete} />}
    </div>
  );
}

export function WaxSealOverlay({
  obj,
  selected,
  containerRef,
  onUpdate,
  onSelect,
  onDelete,
}: {
  obj: WaxObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<WaxObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onPointerDown = useDrag(obj, containerRef, onUpdate, onSelect, 4);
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
      <div className="wax-seal w-full h-full rounded-full flex items-center justify-center">
        V
      </div>
      {selected && (
        <>
          <TransformHandles
            width={obj.width}
            height={obj.height}
            rotation={obj.rotation}
            cardRef={ref}
            onResize={(p) => onUpdate(p)}
            onRotate={(p) => onUpdate(p)}
            minSize={24}
            maxSize={300}
          />
          <DeleteBtn onDelete={onDelete} top={-34} />
        </>
      )}
    </div>
  );
}

export function StickerOverlay({
  obj,
  selected,
  containerRef,
  onUpdate,
  onSelect,
  onDelete,
}: {
  obj: StickerObj;
  selected: boolean;
  containerRef: RefObject<HTMLDivElement | null>;
  onUpdate: (patch: Partial<StickerObj>) => void;
  onSelect: () => void;
  onDelete: () => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onPointerDown = useDrag(obj, containerRef, onUpdate, onSelect, 4);
  const variant = obj.variant ?? "dot";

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
      {variant === "dot" && (
        <div
          className="sticker-dot w-full h-full rounded-full"
          style={{ pointerEvents: "none" }}
        />
      )}
      {variant === "emoji" && (
        <div
          className="emoji-sticker"
          style={{
            width: "100%",
            height: "100%",
            fontSize: obj.width * 0.85,
            pointerEvents: "none",
          }}
        >
          {obj.char ?? "•"}
        </div>
      )}
      {variant === "letter" && (
        <div
          className="letter-sticker"
          style={{
            width: "100%",
            height: "100%",
            background: obj.bgColor ?? "#e63946",
            fontSize: obj.width * 0.7,
            pointerEvents: "none",
          }}
        >
          {obj.char ?? "A"}
        </div>
      )}
      {selected && (
        <>
          <TransformHandles
            width={obj.width}
            height={obj.height}
            rotation={obj.rotation}
            cardRef={ref}
            onResize={(p) => onUpdate(p)}
            onRotate={(p) => onUpdate(p)}
            minSize={16}
            maxSize={300}
          />
          <DeleteBtn onDelete={onDelete} top={-34} />
        </>
      )}
    </div>
  );
}
