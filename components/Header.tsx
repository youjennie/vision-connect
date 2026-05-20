"use client";

import type { PaperTexture } from "@/lib/types";

const PAPERS: { id: PaperTexture; label: string }[] = [
  { id: "blank", label: "blank" },
  { id: "grid", label: "grid" },
  { id: "ruled", label: "ruled" },
  { id: "vintage", label: "vintage" },
];

interface Props {
  paperTexture: PaperTexture;
  setPaperTexture: (p: PaperTexture) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onClearAll: () => void;
  onExportPDF: () => void;
  saved: boolean;
}

export function Header({
  paperTexture,
  setPaperTexture,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onClearAll,
  onExportPDF,
  saved,
}: Props) {
  return (
    <header className="topbar">
      <div className="topbar-spacer" />

      <div className="picker-group">
        <span className="picker-label">paper</span>
        <div className="picker-row">
          {PAPERS.map((p) => (
            <button
              key={p.id}
              type="button"
              className={`paper-swatch paper-swatch-${p.id} ${paperTexture === p.id ? "active" : ""}`}
              title={p.label}
              aria-label={`paper ${p.label}`}
              onClick={() => setPaperTexture(p.id)}
            />
          ))}
        </div>
      </div>

      <div className="topbar-divider" />

      <div className="undo-bar">
        <button type="button" className="icon-btn" title="Undo (⌘Z)" onClick={onUndo} disabled={!canUndo}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 14L4 9l5-5" />
            <path d="M4 9h11a5 5 0 0 1 0 10h-4" />
          </svg>
        </button>
        <button type="button" className="icon-btn" title="Redo (⌘⇧Z)" onClick={onRedo} disabled={!canRedo}>
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M15 14l5-5-5-5" />
            <path d="M20 9H9a5 5 0 0 0 0 10h4" />
          </svg>
        </button>
        <button
          type="button"
          className="icon-btn"
          title="Clear all"
          onClick={() => {
            if (typeof window !== "undefined" && window.confirm("Clear everything on the page?")) onClearAll();
          }}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="3 6 5 6 21 6" />
            <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
            <path d="M10 11v6" />
            <path d="M14 11v6" />
            <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
          </svg>
        </button>
      </div>

      <div className="topbar-divider" />

      <button type="button" className="export-btn" title="Export to PDF" onClick={onExportPDF}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
          <polyline points="7 10 12 15 17 10" />
          <line x1="12" y1="15" x2="12" y2="3" />
        </svg>
        <span>PDF</span>
      </button>

      <div className="save-indicator">
        <span className={`save-dot ${saved ? "save-dot-on" : "save-dot-off"}`} />
        <span className="save-text">{saved ? "saved" : "saving"}</span>
      </div>
    </header>
  );
}
