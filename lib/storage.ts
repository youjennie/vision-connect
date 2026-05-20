import type { AppState, CanvasObj, StickerObj, WaxObj } from "./types";

const KEY = "vision-connect:state:v3";

function migrate(objects: CanvasObj[]): CanvasObj[] {
  return objects.map((o) => {
    if (o.type === "sticker") {
      const s = o as Partial<StickerObj>;
      return {
        ...o,
        width: s.width ?? 30,
        height: s.height ?? 30,
        rotation: s.rotation ?? 0,
      } as StickerObj;
    }
    if (o.type === "wax") {
      const w = o as Partial<WaxObj>;
      return {
        ...o,
        width: w.width ?? 48,
        height: w.height ?? 48,
        rotation: w.rotation ?? 0,
      } as WaxObj;
    }
    return o;
  });
}

interface LegacyPage {
  title?: string;
  objects?: CanvasObj[];
}

export function loadState(): AppState | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AppState> & {
      pages?: LegacyPage[];
      currentPageIndex?: number;
    };

    // Forward-compat: collapse old multi-page format to first page
    let title = parsed.title ?? "";
    let objects = parsed.objects ?? [];
    if (Array.isArray(parsed.pages) && parsed.pages.length > 0) {
      title = parsed.pages[0]?.title ?? title;
      objects = parsed.pages[0]?.objects ?? objects;
    }

    let bg = parsed.background ?? "plain";
    if (bg !== "plain" && bg !== "bed") bg = "plain";

    return {
      paperTexture: parsed.paperTexture ?? "blank",
      background: bg,
      title,
      objects: migrate(objects),
    };
  } catch {
    return null;
  }
}

export function saveState(state: AppState) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // ignore
  }
}
