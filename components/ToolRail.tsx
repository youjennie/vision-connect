"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { playPaperSound } from "@/lib/audio";
import { asset } from "@/lib/asset";
import type { ShapeKind, TapeStyle, ToolKind } from "@/lib/types";

const TAPE_STYLES: TapeStyle[] = ["polka", "stripe", "vellum", "kraft", "black", "blush"];
const SHAPE_KINDS: ShapeKind[] = ["rect", "circle", "triangle", "heart"];

export const SHAPE_COLORS: string[] = [
  "#6f7a4a", "#a8786b", "#a3b3a0", "#d6a3a3", "#d4a83a", "#2a2620",
];

export const MEMO_COLORS: string[] = [
  "#fff5a8", "#ffc4c4", "#c4eec4", "#c4e2ff", "#ffd9a8",
];

export const EMOJIS: string[] = ["❤️", "✨", "⭐", "🌸", "☕", "📷", "🌿", "💍"];
export const LETTERS: string[] = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");

export const LETTER_BG_COLORS: string[] = [
  "#e63946", "#2a6f97", "#f4a261", "#e76f51", "#fcbf49",
  "#6a994e", "#003049", "#9a6ac8", "#d62828", "#2c1810",
];

export type ArrowMode = "freehand" | "straight" | "curve";

interface ToolDef {
  id: ToolKind;
  icon: string;
  label: string;
  rot: number;
  top: string;
  isFilePicker?: boolean;
}

const LEFT_TOOLS: ToolDef[] = [
  { id: "scissors", icon: "scissor.png", label: "cut", rot: -10, top: "0%" },
  { id: "tape", icon: "rolltape.png", label: "tape", rot: 6, top: "24%" },
  { id: "sticker", icon: "sticker.png", label: "sticker", rot: -4, top: "48%" },
  { id: "memo", icon: "memo.png", label: "memo", rot: 12, top: "72%" },
];

const RIGHT_TOOLS: ToolDef[] = [
  { id: "photo", icon: "folder.png", label: "library", rot: 5, top: "0%", isFilePicker: true },
  { id: "pen", icon: "pencil.png", label: "draw", rot: -14, top: "24%" },
  { id: "pin", icon: "pin.png", label: "pin", rot: -8, top: "50%" },
  { id: "text", icon: "keyboard.png", label: "text", rot: 9, top: "72%" },
];

interface Props {
  armed: ToolKind | null;
  onArm: (t: ToolKind | null) => void;
  onUploadPhotos: (files: FileList) => void;
  tapeStyle: TapeStyle;
  setTapeStyle: (s: TapeStyle) => void;
  shapeKind: ShapeKind;
  setShapeKind: (s: ShapeKind) => void;
  shapeColor: string;
  setShapeColor: (c: string) => void;
  memoColor: string;
  setMemoColor: (c: string) => void;
  stickerVariant: "emoji" | "letter";
  setStickerVariant: (v: "emoji" | "letter") => void;
  stickerChar: string;
  setStickerChar: (c: string) => void;
  arrowMode: ArrowMode;
  setArrowMode: (m: ArrowMode) => void;
}

function ShapeMiniIcon({ kind, color }: { kind: ShapeKind; color: string }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill={color}>
      {kind === "rect" && <rect x="3" y="5" width="18" height="14" />}
      {kind === "circle" && <circle cx="12" cy="12" r="9" />}
      {kind === "triangle" && <polygon points="12,3 22,21 2,21" />}
      {kind === "heart" && (
        <path d="M12 22 C 3 16 -1 9 4 5 C 8 2 12 6 12 9 C 12 6 16 2 20 5 C 25 9 21 16 12 22 Z" />
      )}
    </svg>
  );
}

interface Anchor { x: number; y: number; side: "left" | "right" }

function computeAnchor(el: HTMLElement | null, side: "left" | "right"): Anchor | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  return side === "left"
    ? { x: r.right + 16, y: r.top + r.height / 2, side }
    : { x: r.left - 16, y: r.top + r.height / 2, side };
}

function PortalPicker({
  anchor,
  children,
}: {
  anchor: Anchor | null;
  children: React.ReactNode;
}) {
  if (typeof window === "undefined" || !anchor) return null;
  const style: React.CSSProperties =
    anchor.side === "left"
      ? { left: anchor.x, top: anchor.y, transform: "translateY(-50%)" }
      : { right: window.innerWidth - anchor.x, top: anchor.y, transform: "translateY(-50%)" };
  return createPortal(
    <div className="sub-picker sub-picker-portal" style={style}>
      {children}
    </div>,
    document.body,
  );
}

export function ToolRail({
  armed,
  onArm,
  onUploadPhotos,
  tapeStyle,
  setTapeStyle,
  shapeKind,
  setShapeKind,
  shapeColor,
  setShapeColor,
  memoColor,
  setMemoColor,
  stickerVariant,
  setStickerVariant,
  stickerChar,
  setStickerChar,
  arrowMode,
  setArrowMode,
}: Props) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [stickerTab, setStickerTab] = useState<"shape" | "emoji" | "letter">("shape");

  // Refs per tool button (for portal anchoring)
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});

  // Force-refresh on resize/scroll so the portal sub-pickers track the buttons.
  const [, forceTick] = useReducer((x: number) => x + 1, 0);
  useEffect(() => {
    const onChange = () => forceTick();
    window.addEventListener("resize", onChange);
    window.addEventListener("scroll", onChange, true);
    return () => {
      window.removeEventListener("resize", onChange);
      window.removeEventListener("scroll", onChange, true);
    };
  }, []);

  const handleClick = (t: ToolDef) => {
    if (t.isFilePicker) {
      fileRef.current?.click();
      return;
    }
    playPaperSound("grab");
    onArm(armed === t.id ? null : t.id);
  };

  const renderTool = (t: ToolDef, side: "left" | "right") => {
    const stickerActive = t.id === "sticker" && (armed === "sticker" || armed === "shape");
    const penActive = t.id === "pen" && (armed === "pen" || armed === "arrow");
    const active = stickerActive || penActive || armed === t.id;

    return (
      <div
        key={t.id}
        className="tool-item-wrap"
        style={{ top: t.top, ["--rot" as string]: `${t.rot}deg` }}
      >
        <button
          ref={(el) => {
            refs.current[t.id] = el;
          }}
          type="button"
          className={`tool-item ${active ? "active" : ""}`}
          title={t.label}
          aria-label={t.label}
          onClick={() => handleClick(t)}
        >
          <Image
            src={asset(`/icons/${t.icon}`)}
            alt={t.label}
            width={220}
            height={220}
            className="tool-item-icon png-outline"
            priority={t.id === "scissors"}
          />
        </button>
      </div>
    );
  };

  // Compute portal anchors synchronously each render
  const tapeAnchor = computeAnchor(refs.current["tape"], "left");
  const stickerAnchor = computeAnchor(refs.current["sticker"], "left");
  const memoAnchor = computeAnchor(refs.current["memo"], "left");
  const penAnchor = computeAnchor(refs.current["pen"], "right");

  return (
    <>
      <div className="tool-rail tool-rail-left">
        {LEFT_TOOLS.map((t) => renderTool(t, "left"))}
      </div>
      <div className="tool-rail tool-rail-right">
        {RIGHT_TOOLS.map((t) => renderTool(t, "right"))}
      </div>

      {/* Tape style picker — portal */}
      {armed === "tape" && (
        <PortalPicker anchor={tapeAnchor}>
          {TAPE_STYLES.map((s) => (
            <button
              key={s}
              type="button"
              title={s}
              aria-label={`tape ${s}`}
              className={`tape-swatch tape tape-${s} ${tapeStyle === s ? "active" : ""}`}
              onClick={() => setTapeStyle(s)}
            />
          ))}
        </PortalPicker>
      )}

      {/* Pen / arrow modes — portal */}
      {(armed === "pen" || armed === "arrow") && (
        <PortalPicker anchor={penAnchor}>
          <div className="sub-row">
            <button
              type="button"
              title="freehand"
              className={`sub-pick ${armed === "pen" ? "active" : ""}`}
              onClick={() => {
                setArrowMode("freehand");
                onArm("pen");
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
                <path d="M3 18 Q 8 12 12 14 T 21 6" />
              </svg>
            </button>
            <button
              type="button"
              title="straight arrow"
              className={`sub-pick ${armed === "arrow" && arrowMode === "straight" ? "active" : ""}`}
              onClick={() => {
                setArrowMode("straight");
                onArm("arrow");
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <line x1="4" y1="20" x2="19" y2="6" />
                <polyline points="13 6 19 6 19 12" />
              </svg>
            </button>
            <button
              type="button"
              title="curve arrow"
              className={`sub-pick ${armed === "arrow" && arrowMode === "curve" ? "active" : ""}`}
              onClick={() => {
                setArrowMode("curve");
                onArm("arrow");
              }}
            >
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 19 Q 10 4 19 8" />
                <polyline points="19 8 14 7 16 12" />
              </svg>
            </button>
          </div>
        </PortalPicker>
      )}

      {/* Sticker: tabs (shape/emoji/letter) — portal */}
      {(armed === "sticker" || armed === "shape") && (
        <PortalPicker anchor={stickerAnchor}>
          <div className="sticker-tabs">
            <button
              type="button"
              className={`sticker-tab ${stickerTab === "shape" ? "active" : ""}`}
              onClick={() => {
                setStickerTab("shape");
                onArm("shape");
              }}
            >
              shape
            </button>
            <button
              type="button"
              className={`sticker-tab ${stickerTab === "emoji" ? "active" : ""}`}
              onClick={() => {
                setStickerTab("emoji");
                setStickerVariant("emoji");
                onArm("sticker");
              }}
            >
              emoji
            </button>
            <button
              type="button"
              className={`sticker-tab ${stickerTab === "letter" ? "active" : ""}`}
              onClick={() => {
                setStickerTab("letter");
                setStickerVariant("letter");
                onArm("sticker");
              }}
            >
              letter
            </button>
          </div>

          {stickerTab === "shape" && (
            <>
              <div className="sub-row">
                {SHAPE_KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    title={k}
                    className={`sub-pick ${armed === "shape" && shapeKind === k ? "active" : ""}`}
                    onClick={() => {
                      setShapeKind(k);
                      onArm("shape");
                    }}
                  >
                    <ShapeMiniIcon kind={k} color={shapeColor} />
                  </button>
                ))}
              </div>
              <div className="sub-row color-row">
                {SHAPE_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    title={c}
                    aria-label={`color ${c}`}
                    className={`color-swatch ${shapeColor === c ? "active" : ""}`}
                    style={{ background: c }}
                    onClick={() => setShapeColor(c)}
                  />
                ))}
              </div>
            </>
          )}

          {stickerTab === "emoji" && (
            <div className="sub-grid">
              {EMOJIS.map((e) => (
                <button
                  key={e}
                  type="button"
                  title={e}
                  className={`emoji-pick ${stickerVariant === "emoji" && stickerChar === e ? "active" : ""}`}
                  onClick={() => {
                    setStickerVariant("emoji");
                    setStickerChar(e);
                    onArm("sticker");
                  }}
                >
                  {e}
                </button>
              ))}
            </div>
          )}

          {stickerTab === "letter" && (
            <div className="sub-grid letter-grid">
              {LETTERS.map((l) => (
                <button
                  key={l}
                  type="button"
                  title={l}
                  className={`letter-pick ${stickerVariant === "letter" && stickerChar === l ? "active" : ""}`}
                  onClick={() => {
                    setStickerVariant("letter");
                    setStickerChar(l);
                    onArm("sticker");
                  }}
                >
                  {l}
                </button>
              ))}
            </div>
          )}
        </PortalPicker>
      )}

      {/* Memo color picker — portal */}
      {armed === "memo" && (
        <PortalPicker anchor={memoAnchor}>
          <div className="sub-row">
            {MEMO_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                title={c}
                aria-label={`memo ${c}`}
                className={`color-swatch ${memoColor === c ? "active" : ""}`}
                style={{ background: c }}
                onClick={() => setMemoColor(c)}
              />
            ))}
          </div>
        </PortalPicker>
      )}

      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length) onUploadPhotos(e.target.files);
          e.target.value = "";
        }}
      />
    </>
  );
}
