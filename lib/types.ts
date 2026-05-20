export type PaperTexture = "blank" | "grid" | "ruled" | "vintage";
export type BackgroundKind = "plain" | "bed";

export type TapeStyle = "polka" | "stripe" | "vellum" | "kraft" | "black" | "blush";

export type ShapeKind = "rect" | "circle" | "triangle" | "heart";

export interface NamedColor {
  hex: string;
  name: string;
}

export interface Pt {
  x: number;
  y: number;
}

export interface PhotoObj {
  id: string;
  type: "photo";
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  flipX: boolean;
  zIndex: number;
  colors: NamedColor[];
  /** Optional clip-path; only applied when user explicitly uses scissors */
  fringe?: string;
  cutPath?: string;
  /** Source URL (e.g., from paste); embedded as clickable link in PDF */
  sourceUrl?: string;
}

export interface MemoObj {
  id: string;
  type: "memo";
  text: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  zIndex: number;
  /** Post-it color (hex). Random on creation. */
  color?: string;
}

export interface TapeObj {
  id: string;
  type: "tape";
  x: number;
  y: number;
  length: number;
  rotation: number;
  style: TapeStyle;
  zIndex: number;
}

export interface PinObj {
  id: string;
  type: "pin";
  x: number;
  y: number;
  zIndex: number;
}

export interface WaxObj {
  id: string;
  type: "wax";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
}

export type StickerVariant = "dot" | "emoji" | "letter";

export interface StickerObj {
  id: string;
  type: "sticker";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  zIndex: number;
  /** dot (default), emoji char, or alphabet letter */
  variant?: StickerVariant;
  /** character payload for emoji/letter variants */
  char?: string;
  /** background color for letter stickers (random pastel) */
  bgColor?: string;
}

export interface ShapeObj {
  id: string;
  type: "shape";
  shape: ShapeKind;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  stroke: string;
  fill: string;
  strokeWidth: number;
  zIndex: number;
}

export interface TextObj {
  id: string;
  type: "text";
  text: string;
  x: number;
  y: number;
  width: number;
  rotation: number;
  fontSize: number;
  color: string;
  zIndex: number;
}

export interface PenObj {
  id: string;
  type: "pen";
  points: Pt[];
  color: string;
  strokeWidth: number;
  zIndex: number;
}

export interface ArrowObj {
  id: string;
  type: "arrow";
  points: Pt[];
  color: string;
  strokeWidth: number;
  zIndex: number;
}

export type CanvasObj =
  | PhotoObj
  | MemoObj
  | TapeObj
  | PinObj
  | WaxObj
  | StickerObj
  | ShapeObj
  | TextObj
  | PenObj
  | ArrowObj;

export type ToolKind =
  | "photo"
  | "memo"
  | "text"
  | "pin"
  | "wax"
  | "sticker"
  | "tape"
  | "pen"
  | "arrow"
  | "shape"
  | "scissors";

export interface AppState {
  paperTexture: PaperTexture;
  background: BackgroundKind;
  title: string;
  objects: CanvasObj[];
}
