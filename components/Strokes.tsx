"use client";

import type { ArrowObj, PenObj, Pt } from "@/lib/types";

const ALBUM_PADDING = 80;

function pointsToPath(points: Pt[]): string {
  if (points.length < 2) return "";
  return "M " + points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ");
}

/** Outer SVG that fills the album area; can host multiple strokes via children. */
export function StrokeLayer({ width, height, children }: { width: number; height: number; children: React.ReactNode }) {
  return (
    <svg
      className="stroke-svg"
      width={width}
      height={height}
      viewBox={`0 0 ${width} ${height}`}
      style={{ position: "absolute", inset: 0, pointerEvents: "none" }}
    >
      {children}
    </svg>
  );
}

interface PenProps {
  obj: PenObj;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

export function PenStroke({ obj, selected, onSelect, onDelete }: PenProps) {
  if (obj.points.length < 2) return null;
  const d = pointsToPath(obj.points);
  return (
    <g style={{ pointerEvents: "auto", cursor: "pointer" }}>
      <path
        d={d}
        stroke={obj.color}
        strokeWidth={obj.strokeWidth + 6}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      />
      <path
        d={d}
        stroke={obj.color}
        strokeWidth={obj.strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ pointerEvents: "none" }}
        opacity={selected ? 0.95 : 1}
      />
      {selected && <DeleteHandle obj={obj} onDelete={onDelete} />}
    </g>
  );
}

interface ArrowProps {
  obj: ArrowObj;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

export function ArrowStroke({ obj, selected, onSelect, onDelete }: ArrowProps) {
  const pts = obj.points;
  if (pts.length < 2) return null;

  const d = pointsToPath(pts);

  // Arrowhead at the end, in the direction of the last segment.
  const last = pts[pts.length - 1];
  const reference = pts[Math.max(0, pts.length - 6)];
  const angle = Math.atan2(last.y - reference.y, last.x - reference.x);
  const headLen = 14;
  const headSpread = Math.PI / 6;
  const a1 = {
    x: last.x - headLen * Math.cos(angle - headSpread),
    y: last.y - headLen * Math.sin(angle - headSpread),
  };
  const a2 = {
    x: last.x - headLen * Math.cos(angle + headSpread),
    y: last.y - headLen * Math.sin(angle + headSpread),
  };

  return (
    <g style={{ pointerEvents: "auto", cursor: "pointer" }}>
      <path
        d={d}
        stroke={obj.color}
        strokeWidth={obj.strokeWidth + 6}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity={0}
        onPointerDown={(e) => {
          e.stopPropagation();
          onSelect();
        }}
      />
      <path
        d={d}
        stroke={obj.color}
        strokeWidth={obj.strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ pointerEvents: "none" }}
        opacity={selected ? 0.95 : 1}
      />
      <path
        d={`M ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} L ${last.x.toFixed(1)} ${last.y.toFixed(1)} L ${a2.x.toFixed(1)} ${a2.y.toFixed(1)}`}
        stroke={obj.color}
        strokeWidth={obj.strokeWidth}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
        style={{ pointerEvents: "none" }}
      />
      {selected && <DeleteHandle obj={obj} onDelete={onDelete} />}
    </g>
  );
}

function DeleteHandle({
  obj,
  onDelete,
}: {
  obj: PenObj | ArrowObj;
  onDelete: () => void;
}) {
  const last = obj.points[obj.points.length - 1] ?? { x: 0, y: 0 };
  return (
    <foreignObject x={last.x - 14} y={last.y - 32} width={28} height={20}>
      <button
        onPointerDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
        style={{
          width: 24,
          height: 18,
          background: "white",
          border: "1px solid #d6d2c8",
          borderRadius: 2,
          color: "#a8786b",
          fontSize: 11,
          cursor: "pointer",
        }}
      >
        ✕
      </button>
    </foreignObject>
  );
}

/** Live preview while user drags */
export function LivePathPreview({
  points,
  tool,
  color,
  width,
  height,
}: {
  points: Pt[];
  tool: "pen" | "arrow" | "scissors";
  color: string;
  width: number;
  height: number;
}) {
  if (points.length < 2) return null;
  const d = pointsToPath(points);

  if (tool === "scissors") {
    return (
      <StrokeLayer width={width} height={height}>
        <path
          d={d}
          stroke={color}
          strokeWidth={1.5}
          fill="none"
          strokeDasharray="4 4"
          strokeLinecap="round"
        />
      </StrokeLayer>
    );
  }

  if (tool === "arrow") {
    const last = points[points.length - 1];
    const reference = points[Math.max(0, points.length - 6)];
    const angle = Math.atan2(last.y - reference.y, last.x - reference.x);
    const headLen = 14;
    const headSpread = Math.PI / 6;
    const a1 = {
      x: last.x - headLen * Math.cos(angle - headSpread),
      y: last.y - headLen * Math.sin(angle - headSpread),
    };
    const a2 = {
      x: last.x - headLen * Math.cos(angle + headSpread),
      y: last.y - headLen * Math.sin(angle + headSpread),
    };
    return (
      <StrokeLayer width={width} height={height}>
        <path d={d} stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path
          d={`M ${a1.x.toFixed(1)} ${a1.y.toFixed(1)} L ${last.x.toFixed(1)} ${last.y.toFixed(1)} L ${a2.x.toFixed(1)} ${a2.y.toFixed(1)}`}
          stroke={color}
          strokeWidth={1.6}
          fill="none"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </StrokeLayer>
    );
  }

  return (
    <StrokeLayer width={width} height={height}>
      <path d={d} stroke={color} strokeWidth={1.6} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </StrokeLayer>
  );
}

export { ALBUM_PADDING };
