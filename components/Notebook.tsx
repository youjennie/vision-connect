"use client";

import { RefObject } from "react";
import type {
  ArrowObj,
  CanvasObj,
  MemoObj,
  PaperTexture,
  PenObj,
  PhotoObj,
  PinObj,
  Pt,
  ShapeObj,
  StickerObj,
  TapeObj,
  ToolKind,
  WaxObj,
} from "@/lib/types";
import { PhotoCard } from "./PhotoCard";
import { MemoCard } from "./MemoCard";
import { ShapeOverlay } from "./ShapeOverlay";
import {
  PinOverlay,
  StickerOverlay,
  TapeOverlay,
  WaxSealOverlay,
} from "./StationaryItems";
import { ArrowStroke, LivePathPreview, PenStroke, StrokeLayer } from "./Strokes";
import { TextOverlay } from "./TextOverlay";
import type { TextObj } from "@/lib/types";

interface Props {
  paperTexture: PaperTexture;
  title: string;
  setTitle: (t: string) => void;
  objects: CanvasObj[];
  selectedId: string | null;
  containerRef: RefObject<HTMLDivElement | null>;
  width: number;
  height: number;
  armed: ToolKind | null;
  drawPoints: Pt[] | null;
  tapePreview: { start: Pt; end: Pt; style: string } | null;
  shapePreview: { start: Pt; end: Pt; kind: string } | null;
  onSelect: (id: string | null) => void;
  onUpdate: (id: string, patch: Partial<CanvasObj>) => void;
  onDelete: (id: string) => void;
  onFlip: (id: string) => void;
  onArmedPointerDown: (e: React.PointerEvent<HTMLDivElement>) => void;
}

export function Notebook({
  paperTexture,
  title,
  setTitle,
  objects,
  selectedId,
  containerRef,
  width,
  height,
  armed,
  drawPoints,
  tapePreview,
  shapePreview,
  onSelect,
  onUpdate,
  onDelete,
  onFlip,
  onArmedPointerDown,
}: Props) {
  const sorted = [...objects].sort((a, b) => a.zIndex - b.zIndex);

  const cursorClass =
    armed === null
      ? ""
      : armed === "scissors"
        ? "cursor-scissors"
        : armed === "pen" || armed === "arrow" || armed === "tape" || armed === "shape"
          ? "cursor-cross"
          : "cursor-none";

  return (
    <div
      className={`notebook paper-${paperTexture}`}
      style={{ width, height }}
      data-export-root
    >
      <div
        ref={containerRef}
        onPointerDown={(e) => {
          if (e.target === e.currentTarget) onSelect(null);
        }}
        className="notebook-canvas"
        style={{ width: "100%", height: "100%" }}
      >
        {/* Title bar at top of notebook */}
        <div className="title-bar">
          <input
            type="text"
            className="title-input"
            placeholder="Untitled Moodboard"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onPointerDown={(e) => e.stopPropagation()}
            maxLength={80}
          />
        </div>

        <StrokeLayer width={width} height={height}>
          {sorted.map((obj) => {
            if (obj.type === "pen") {
              return (
                <PenStroke
                  key={obj.id}
                  obj={obj as PenObj}
                  selected={selectedId === obj.id}
                  onSelect={() => onSelect(obj.id)}
                  onDelete={() => onDelete(obj.id)}
                />
              );
            }
            if (obj.type === "arrow") {
              return (
                <ArrowStroke
                  key={obj.id}
                  obj={obj as ArrowObj}
                  selected={selectedId === obj.id}
                  onSelect={() => onSelect(obj.id)}
                  onDelete={() => onDelete(obj.id)}
                />
              );
            }
            return null;
          })}
        </StrokeLayer>

        {sorted.map((obj) => {
          if (obj.type === "photo") {
            return (
              <PhotoCard
                key={obj.id}
                obj={obj as PhotoObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
                onFlip={() => onFlip(obj.id)}
                armed={armed}
              />
            );
          }
          if (obj.type === "shape") {
            return (
              <ShapeOverlay
                key={obj.id}
                obj={obj as ShapeObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
              />
            );
          }
          if (obj.type === "memo") {
            return (
              <MemoCard
                key={obj.id}
                obj={obj as MemoObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
              />
            );
          }
          if (obj.type === "tape") {
            return (
              <TapeOverlay
                key={obj.id}
                obj={obj as TapeObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
              />
            );
          }
          if (obj.type === "pin") {
            return (
              <PinOverlay
                key={obj.id}
                obj={obj as PinObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
              />
            );
          }
          if (obj.type === "wax") {
            return (
              <WaxSealOverlay
                key={obj.id}
                obj={obj as WaxObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
              />
            );
          }
          if (obj.type === "text") {
            return (
              <TextOverlay
                key={obj.id}
                obj={obj as TextObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
              />
            );
          }
          if (obj.type === "sticker") {
            return (
              <StickerOverlay
                key={obj.id}
                obj={obj as StickerObj}
                selected={selectedId === obj.id}
                containerRef={containerRef}
                onSelect={() => onSelect(obj.id)}
                onUpdate={(patch) => onUpdate(obj.id, patch as Partial<CanvasObj>)}
                onDelete={() => onDelete(obj.id)}
              />
            );
          }
          return null;
        })}

        {/* Tape preview */}
        {tapePreview &&
          (() => {
            const dx = tapePreview.end.x - tapePreview.start.x;
            const dy = tapePreview.end.y - tapePreview.start.y;
            const len = Math.sqrt(dx * dx + dy * dy);
            if (len < 4) return null;
            const cx = (tapePreview.start.x + tapePreview.end.x) / 2;
            const cy = (tapePreview.start.y + tapePreview.end.y) / 2;
            const angle = (Math.atan2(dy, dx) * 180) / Math.PI;
            const H = 26;
            return (
              <div
                className={`absolute tape tape-${tapePreview.style}`}
                style={{
                  left: cx - len / 2,
                  top: cy - H / 2,
                  width: len,
                  height: H,
                  transform: `rotate(${angle}deg)`,
                  zIndex: 9998,
                  opacity: 0.9,
                  pointerEvents: "none",
                  outline: "1px dashed rgba(60,50,30,0.45)",
                  outlineOffset: "1px",
                }}
              />
            );
          })()}

        {/* Shape preview while drag-sizing */}
        {shapePreview &&
          (() => {
            const sx = shapePreview.start.x;
            const sy = shapePreview.start.y;
            const ex = shapePreview.end.x;
            const ey = shapePreview.end.y;
            const w = Math.abs(ex - sx);
            const h = Math.abs(ey - sy);
            if (w < 6 && h < 6) return null;
            const left = Math.min(sx, ex);
            const top = Math.min(sy, ey);
            return (
              <div
                className="absolute"
                style={{
                  left,
                  top,
                  width: w,
                  height: h,
                  zIndex: 9998,
                  pointerEvents: "none",
                  border: "1px dashed rgba(60, 50, 30, 0.55)",
                  background: "rgba(120, 100, 60, 0.06)",
                }}
              />
            );
          })()}

        {drawPoints && drawPoints.length > 1 && armed && (
          <LivePathPreview
            points={drawPoints}
            tool={
              armed === "scissors" ? "scissors" : armed === "arrow" ? "arrow" : "pen"
            }
            color={armed === "scissors" ? "#a8786b" : "#3a2f24"}
            width={width}
            height={height}
          />
        )}

        <div className="notebook-spine" aria-hidden />

        {armed && armed !== "scissors" && (
          <div
            className={`absolute inset-0 ${cursorClass}`}
            style={{ zIndex: 9999 }}
            onPointerDown={onArmedPointerDown}
          />
        )}
        {armed === "scissors" && (
          <div
            className={`absolute inset-0 ${cursorClass}`}
            style={{ zIndex: 1, pointerEvents: "none" }}
          />
        )}
      </div>
    </div>
  );
}
