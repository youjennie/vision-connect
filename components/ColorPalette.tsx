"use client";

import { rgbString, type PaletteEntry } from "@/lib/colors";

interface Props {
  entries: PaletteEntry[];
}

export function ColorPalette({ entries }: Props) {
  return (
    <div className="palette-strip">
      <div className="palette-strip-label">palette</div>
      {entries.length === 0 ? (
        <div className="palette-strip-empty">
          drop a photo to extract its tones
        </div>
      ) : (
        <div className="palette-strip-chips">
          {entries.map((e, i) => (
            <div key={`${e.color.hex}-${i}`} className="palette-strip-row">
              <div className="palette-strip-chip" style={{ background: e.color.hex }} />
              <div className="palette-strip-meta">
                <div className="palette-strip-name">{e.color.name}</div>
                <div className="palette-strip-rgb">{rgbString(e.color.hex)}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
