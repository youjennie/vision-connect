"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CarryGhost } from "@/components/CarryGhost";
import { ColorPalette } from "@/components/ColorPalette";
import { Header } from "@/components/Header";
import { Notebook } from "@/components/Notebook";
import { PaperDefs } from "@/components/PaperDefs";
import { LETTER_BG_COLORS, MEMO_COLORS, SHAPE_COLORS, ToolRail, type ArrowMode } from "@/components/ToolRail";
import { buildPalette, extractColors } from "@/lib/colors";
import { loadState, saveState } from "@/lib/storage";
import type {
  AppState,
  ArrowObj,
  BackgroundKind,
  CanvasObj,
  MemoObj,
  PaperTexture,
  PenObj,
  PhotoObj,
  PinObj,
  Pt,
  ShapeKind,
  ShapeObj,
  StickerObj,
  TapeObj,
  TapeStyle,
  TextObj,
  ToolKind,
  WaxObj,
} from "@/lib/types";

const PHOTO_DEFAULT_W = 220;
const TAPE_MIN_LEN = 24;
const SHAPE_DEFAULT_SIZE = 100;
const SHAPE_MIN_DRAG = 12;
const STROKE_MIN_PTS = 4;
const ARROW_MIN_LEN = 16;
const UNDO_MAX = 50;
const STICKER_DEFAULT_SIZE = 60;

interface PendingPhoto {
  src: string;
  width: number;
  height: number;
  colors: { hex: string; name: string }[];
  sourceUrl?: string;
}

function uid() {
  return Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
}

function readFileAsDataURL(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

function getImageDims(src: string): Promise<{ w: number; h: number }> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve({ w: 1, h: 1 });
    img.src = src;
  });
}

function computeNotebookSize(): { w: number; h: number } {
  if (typeof window === "undefined") return { w: 1200, h: 760 };
  const availableW = Math.max(360, window.innerWidth - 48);
  const availableH = Math.max(300, window.innerHeight - 220);
  const targetW = Math.round(window.innerWidth * 0.8);
  let w = Math.max(560, Math.min(1500, targetW));
  let h = Math.round(w / 1.55);
  if (w > availableW) {
    w = availableW;
    h = Math.round(w / 1.55);
  }
  if (h > availableH) {
    h = availableH;
    w = Math.round(h * 1.55);
  }
  return { w, h };
}

function sanitizeFilename(name: string): string {
  const cleaned = name.trim().replace(/[\\/:*?"<>|]/g, "").replace(/\s+/g, "-");
  return cleaned || "vision-connect";
}

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export default function Home() {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [paperTexture, setPaperTexture] = useState<PaperTexture>("blank");
  const [title, setTitle] = useState<string>("");
  const [objects, setObjects] = useState<CanvasObj[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [armed, setArmed] = useState<ToolKind | null>(null);
  const [tapeStyle, setTapeStyle] = useState<TapeStyle>("polka");
  const [shapeKind, setShapeKind] = useState<ShapeKind>("rect");
  const [shapeColor, setShapeColor] = useState<string>(SHAPE_COLORS[0]);
  const [memoColor, setMemoColor] = useState<string>(MEMO_COLORS[0]);
  const [stickerVariant, setStickerVariant] = useState<"emoji" | "letter">("emoji");
  const [stickerChar, setStickerChar] = useState<string>("❤️");
  const [arrowMode, setArrowMode] = useState<ArrowMode>("freehand");
  const [photoQueue, setPhotoQueue] = useState<PendingPhoto[]>([]);
  const photoQueueRef = useRef<PendingPhoto[]>([]);
  useEffect(() => {
    photoQueueRef.current = photoQueue;
  }, [photoQueue]);
  const [drawPoints, setDrawPoints] = useState<Pt[] | null>(null);
  const [tapePreview, setTapePreview] = useState<{ start: Pt; end: Pt; style: TapeStyle } | null>(null);
  const [shapePreview, setShapePreview] = useState<{ start: Pt; end: Pt; kind: ShapeKind } | null>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 1200, h: 760 });
  const [loaded, setLoaded] = useState(false);
  const [saved, setSaved] = useState(true);

  const undoStack = useRef<CanvasObj[][]>([]);
  const redoStack = useRef<CanvasObj[][]>([]);
  const lastCommitted = useRef<CanvasObj[]>([]);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  useEffect(() => {
    const upd = () => setSize(computeNotebookSize());
    upd();
    window.addEventListener("resize", upd);
    return () => window.removeEventListener("resize", upd);
  }, []);

  useEffect(() => {
    const s = loadState();
    if (s) {
      setPaperTexture(s.paperTexture);
      setTitle(s.title);
      setObjects(s.objects);
      lastCommitted.current = s.objects;
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    setSaved(false);
    const t = setTimeout(() => {
      const state: AppState = { paperTexture, background: "plain", title, objects };
      saveState(state);
      setSaved(true);
    }, 350);
    return () => clearTimeout(t);
  }, [paperTexture, title, objects, loaded]);

  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => {
      if (objects === lastCommitted.current) return;
      undoStack.current.push(lastCommitted.current);
      if (undoStack.current.length > UNDO_MAX) undoStack.current.shift();
      redoStack.current = [];
      lastCommitted.current = objects;
      setCanUndo(undoStack.current.length > 0);
      setCanRedo(false);
    }, 400);
    return () => clearTimeout(t);
  }, [objects, loaded]);

  const doUndo = useCallback(() => {
    if (undoStack.current.length === 0) return;
    const prev = undoStack.current.pop();
    if (prev === undefined) return;
    redoStack.current.push(lastCommitted.current);
    lastCommitted.current = prev;
    setObjects(prev);
    setCanUndo(undoStack.current.length > 0);
    setCanRedo(redoStack.current.length > 0);
  }, []);

  const doRedo = useCallback(() => {
    if (redoStack.current.length === 0) return;
    const next = redoStack.current.pop();
    if (next === undefined) return;
    undoStack.current.push(lastCommitted.current);
    lastCommitted.current = next;
    setObjects(next);
    setCanUndo(undoStack.current.length > 0);
    setCanRedo(redoStack.current.length > 0);
  }, []);

  const clearAll = useCallback(() => {
    setObjects([]);
    setSelectedId(null);
    setArmed(null);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const inEditable =
        target?.tagName === "INPUT" ||
        target?.tagName === "TEXTAREA" ||
        target?.isContentEditable;

      if (e.key === "Escape") {
        setArmed(null);
        setPhotoQueue([]);
        setDrawPoints(null);
        setTapePreview(null);
        setShapePreview(null);
        return;
      }

      const mod = e.metaKey || e.ctrlKey;
      if (mod && e.key.toLowerCase() === "z" && !e.shiftKey) {
        if (inEditable) return;
        e.preventDefault();
        doUndo();
      } else if (mod && (e.key === "Z" || (e.key.toLowerCase() === "z" && e.shiftKey))) {
        if (inEditable) return;
        e.preventDefault();
        doRedo();
      } else if (mod && e.key.toLowerCase() === "y") {
        if (inEditable) return;
        e.preventDefault();
        doRedo();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [doUndo, doRedo]);

  const select = useCallback((id: string | null) => {
    setSelectedId(id);
    if (!id) return;
    setObjects((prev) => {
      const maxZ = prev.reduce((m, o) => Math.max(m, o.zIndex), 0);
      return prev.map((o) => (o.id === id ? { ...o, zIndex: maxZ + 1 } : o));
    });
  }, []);

  const update = useCallback((id: string, patch: Partial<CanvasObj>) => {
    setObjects((prev) =>
      prev.map((o) => (o.id === id ? ({ ...o, ...patch } as CanvasObj) : o)),
    );
  }, []);

  const remove = useCallback((id: string) => {
    setObjects((prev) => prev.filter((o) => o.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  }, []);

  const flipPhoto = useCallback((id: string) => {
    setObjects((prev) =>
      prev.map((o) =>
        o.id === id && o.type === "photo" ? { ...o, flipX: !o.flipX } : o,
      ),
    );
  }, []);

  const nextZ = (prev: CanvasObj[]) =>
    prev.reduce((m, o) => Math.max(m, o.zIndex), 0) + 1;

  const queueUpload = useCallback(async (files: FileList | File[]) => {
    const arr = Array.from(files);
    const addedPhotos: PhotoObj[] = [];
    
    for (const file of arr) {
      if (!file.type.startsWith("image/")) continue;
      try {
        const src = await readFileAsDataURL(file);
        const { w, h } = await getImageDims(src);
        const colors = await extractColors(src, 3);
        const ratio = h / w;
        
        const offset = addedPhotos.length * 15;
        const cx = size.w / 2 + offset;
        const cy = size.h / 2 + offset;
        
        const newPhoto: PhotoObj = {
          id: uid(),
          type: "photo",
          src,
          x: cx,
          y: cy,
          width: PHOTO_DEFAULT_W,
          height: PHOTO_DEFAULT_W * ratio,
          rotation: Math.random() * 8 - 4,
          flipX: false,
          zIndex: 0,
          colors,
        };
        addedPhotos.push(newPhoto);
      } catch (err) {
        console.error("Failed to load pasted/uploaded photo", err);
      }
    }
    
    if (addedPhotos.length > 0) {
      setObjects((prev) => {
        let maxZ = prev.reduce((m, o) => Math.max(m, o.zIndex), 0);
        const finalized = addedPhotos.map((photo, index) => ({
          ...photo,
          zIndex: maxZ + 1 + index,
        }));
        return [...prev, ...finalized];
      });
    }
  }, [size.w, size.h]);

  /* Place an image directly from an external URL (no fetch — uses URL as <img src>) */
  const queueUploadFromUrl = useCallback(async (url: string) => {
    try {
      const { w, h } = await getImageDims(url);
      if (w < 2 || h < 2) return;
      const colors = await extractColors(url, 3); // may return [] if CORS-tainted
      const ratio = h / w;
      
      const newPhoto: PhotoObj = {
        id: uid(),
        type: "photo",
        src: url,
        x: size.w / 2,
        y: size.h / 2,
        width: PHOTO_DEFAULT_W,
        height: PHOTO_DEFAULT_W * ratio,
        rotation: Math.random() * 8 - 4,
        flipX: false,
        zIndex: 0,
        colors,
      };
      
      setObjects((prev) => {
        let maxZ = prev.reduce((m, o) => Math.max(m, o.zIndex), 0);
        return [...prev, { ...newPhoto, zIndex: maxZ + 1 }];
      });
    } catch (err) {
      console.error("Failed to load photo from URL", err);
    }
  }, [size.w, size.h]);

  /* Paste from clipboard — image data, OR image URL (fetched) */
  useEffect(() => {
    const onPaste = async (e: ClipboardEvent) => {
      const cd = e.clipboardData;
      if (!cd) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.isContentEditable)
      ) {
        return; // let text editing take the paste
      }

      // Try to extract source URL from clipboard
      let sourceUrl: string | undefined;
      const html = cd.getData("text/html");
      if (html) {
        const m = html.match(/<img[^>]+src=["']([^"']+)["']/i);
        if (m) sourceUrl = m[1];
      }
      if (!sourceUrl) {
        const uri = cd.getData("text/uri-list") || cd.getData("text/plain");
        if (uri && /^https?:\/\//i.test(uri.trim())) sourceUrl = uri.trim();
      }

      // (1) Direct image data in clipboard
      const files: File[] = [];
      for (const item of Array.from(cd.items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) files.push(file);
        }
      }
      if (files.length) {
        e.preventDefault();
        await queueUpload(files);
        return;
      }

      // (2) URL-only paste — try fetch first, fall back to direct URL
      const looksLikeImageUrl = sourceUrl && (
        /\.(png|jpe?g|gif|webp|bmp|svg)(\?|$|#)/i.test(sourceUrl) ||
        /pinimg|imgur|cloudinary|unsplash|googleusercontent|gstatic/.test(sourceUrl)
      );
      if (sourceUrl && looksLikeImageUrl) {
        e.preventDefault();
        // Try CORS fetch to get a clean file
        let placed = false;
        try {
          const res = await fetch(sourceUrl, { mode: "cors" });
          if (res.ok) {
            const blob = await res.blob();
            if (blob.type.startsWith("image/")) {
              const ext = (blob.type.split("/")[1] || "png").split("+")[0];
              const file = new File([blob], `pasted.${ext}`, { type: blob.type });
              await queueUpload([file]);
              placed = true;
            }
          }
        } catch {
          // CORS / network failure — fall through
        }
        if (!placed) {
          // Fallback: load image directly via URL (no color extraction if tainted)
          await queueUploadFromUrl(sourceUrl);
        }
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [queueUpload, queueUploadFromUrl]);

  const onDragOver = useCallback((e: React.DragEvent) => {
    if (e.dataTransfer.types.includes("Files")) e.preventDefault();
  }, []);

  const onDropFiles = useCallback(
    async (e: React.DragEvent) => {
      if (!e.dataTransfer.files?.length) return;
      e.preventDefault();
      await queueUpload(e.dataTransfer.files);
    },
    [queueUpload],
  );

  const onArmedPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!armed) return;
      const rect = containerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const startX = e.clientX - rect.left;
      const startY = e.clientY - rect.top;

      if (armed === "photo") {
        e.preventDefault();
        e.stopPropagation();
        const q = photoQueueRef.current;
        if (q.length === 0) { setArmed(null); return; }
        const next = q[0];
        const tilt = Math.random() * 5 - 2;
        const halfW = next.width / 2;
        const halfH = next.height / 2;
        const cx = Math.max(halfW, Math.min(size.w - halfW, startX));
        const cy = Math.max(halfH, Math.min(size.h - halfH, startY));
        const newPhoto: PhotoObj = {
          id: uid(),
          type: "photo",
          src: next.src,
          x: cx,
          y: cy,
          width: next.width,
          height: next.height,
          rotation: tilt,
          flipX: false,
          zIndex: 0,
          colors: next.colors,
        };
        setObjects((prev) => [...prev, { ...newPhoto, zIndex: nextZ(prev) }]);
        const rest = q.slice(1);
        photoQueueRef.current = rest;
        setPhotoQueue(rest);
        if (rest.length === 0) setArmed(null);
        return;
      }

      if (armed === "memo") {
        e.preventDefault();
        e.stopPropagation();
        setObjects((prev) => [
          ...prev,
          {
            id: uid(),
            type: "memo",
            text: "",
            x: startX,
            y: startY,
            width: 180,
            rotation: Math.random() * 6 - 3,
            zIndex: nextZ(prev),
            color: memoColor,
          } as MemoObj,
        ]);
        setArmed(null);
        return;
      }

      if (armed === "text") {
        e.preventDefault();
        e.stopPropagation();
        setObjects((prev) => [
          ...prev,
          {
            id: uid(),
            type: "text",
            text: "",
            x: startX,
            y: startY,
            width: 240,
            rotation: 0,
            fontSize: 18,
            color: "#7a7263",
            zIndex: nextZ(prev),
          } as TextObj,
        ]);
        setArmed(null);
        return;
      }

      if (armed === "pin") {
        e.preventDefault();
        e.stopPropagation();
        setObjects((prev) => [
          ...prev,
          { id: uid(), type: "pin", x: startX, y: startY, zIndex: nextZ(prev) } as PinObj,
        ]);
        setArmed(null);
        return;
      }

      if (armed === "wax") {
        e.preventDefault();
        e.stopPropagation();
        setObjects((prev) => [
          ...prev,
          {
            id: uid(),
            type: "wax",
            x: startX,
            y: startY,
            width: 56,
            height: 56,
            rotation: 0,
            zIndex: nextZ(prev),
          } as WaxObj,
        ]);
        setArmed(null);
        return;
      }

      if (armed === "sticker") {
        e.preventDefault();
        e.stopPropagation();
        const size = STICKER_DEFAULT_SIZE;
        setObjects((prev) => [
          ...prev,
          {
            id: uid(),
            type: "sticker",
            x: startX,
            y: startY,
            width: size,
            height: size,
            rotation: Math.random() * 16 - 8,
            zIndex: nextZ(prev),
            variant: stickerVariant,
            char: stickerChar,
            bgColor: stickerVariant === "letter" ? pickRandom(LETTER_BG_COLORS) : undefined,
          } as StickerObj,
        ]);
        setArmed(null);
        return;
      }

      if (armed === "tape") {
        e.preventDefault();
        e.stopPropagation();
        const start = { x: startX, y: startY };
        setTapePreview({ start, end: start, style: tapeStyle });
        const onMove = (ev: PointerEvent) => {
          const r = containerRef.current?.getBoundingClientRect();
          if (!r) return;
          setTapePreview({ start, end: { x: ev.clientX - r.left, y: ev.clientY - r.top }, style: tapeStyle });
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          const r = containerRef.current?.getBoundingClientRect();
          if (!r) { setTapePreview(null); setArmed(null); return; }
          const endX = ev.clientX - r.left;
          const endY = ev.clientY - r.top;
          const dx = endX - start.x;
          const dy = endY - start.y;
          const len = Math.sqrt(dx * dx + dy * dy);
          const finalLen = len < TAPE_MIN_LEN ? 110 : len;
          const finalRot = len < TAPE_MIN_LEN ? Math.random() * 30 - 15 : (Math.atan2(dy, dx) * 180) / Math.PI;
          const cx = len < TAPE_MIN_LEN ? start.x : (start.x + endX) / 2;
          const cy = len < TAPE_MIN_LEN ? start.y : (start.y + endY) / 2;
          setObjects((prev) => [
            ...prev,
            {
              id: uid(),
              type: "tape",
              x: cx,
              y: cy,
              length: finalLen,
              rotation: finalRot,
              style: tapeStyle,
              zIndex: nextZ(prev),
            } as TapeObj,
          ]);
          setTapePreview(null);
          setArmed(null);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        return;
      }

      if (armed === "shape") {
        e.preventDefault();
        e.stopPropagation();
        const start = { x: startX, y: startY };
        setShapePreview({ start, end: start, kind: shapeKind });
        const onMove = (ev: PointerEvent) => {
          const r = containerRef.current?.getBoundingClientRect();
          if (!r) return;
          setShapePreview({ start, end: { x: ev.clientX - r.left, y: ev.clientY - r.top }, kind: shapeKind });
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          const r = containerRef.current?.getBoundingClientRect();
          if (!r) { setShapePreview(null); setArmed(null); return; }
          const endX = ev.clientX - r.left;
          const endY = ev.clientY - r.top;
          const dx = endX - start.x;
          const dy = endY - start.y;
          const len = Math.max(Math.abs(dx), Math.abs(dy));
          let w: number, h: number, cx: number, cy: number;
          if (len < SHAPE_MIN_DRAG) {
            w = SHAPE_DEFAULT_SIZE; h = SHAPE_DEFAULT_SIZE; cx = start.x; cy = start.y;
          } else {
            w = Math.max(24, Math.abs(dx)); h = Math.max(24, Math.abs(dy));
            cx = (start.x + endX) / 2; cy = (start.y + endY) / 2;
          }
          setObjects((prev) => [
            ...prev,
            {
              id: uid(),
              type: "shape",
              shape: shapeKind,
              x: cx,
              y: cy,
              width: w,
              height: h,
              rotation: 0,
              stroke: "none",
              fill: shapeColor,
              strokeWidth: 0,
              zIndex: nextZ(prev),
            } as ShapeObj,
          ]);
          setShapePreview(null);
          setArmed(null);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        return;
      }

      if (armed === "pen") {
        e.preventDefault();
        e.stopPropagation();
        const points: Pt[] = [{ x: startX, y: startY }];
        setDrawPoints([...points]);
        const onMove = (ev: PointerEvent) => {
          const r = containerRef.current?.getBoundingClientRect();
          if (!r) return;
          const p = { x: ev.clientX - r.left, y: ev.clientY - r.top };
          const last = points[points.length - 1];
          if (Math.hypot(p.x - last.x, p.y - last.y) > 2) {
            points.push(p);
            setDrawPoints([...points]);
          }
        };
        const onUp = () => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          if (points.length >= STROKE_MIN_PTS) {
            setObjects((prev) => [
              ...prev,
              { id: uid(), type: "pen", points: [...points], color: "#2a2620", strokeWidth: 1.8, zIndex: nextZ(prev) } as PenObj,
            ]);
          }
          setDrawPoints(null);
          // Pencil stays armed — user disarms manually
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        return;
      }

      if (armed === "arrow") {
        e.preventDefault();
        e.stopPropagation();
        const start = { x: startX, y: startY };
        const pathPts: Pt[] = [start];
        setDrawPoints([start, start]);
        const onMove = (ev: PointerEvent) => {
          const r = containerRef.current?.getBoundingClientRect();
          if (!r) return;
          const p = { x: ev.clientX - r.left, y: ev.clientY - r.top };
          if (arrowMode === "straight") {
            setDrawPoints([start, p]);
          } else {
            const last = pathPts[pathPts.length - 1];
            if (Math.hypot(p.x - last.x, p.y - last.y) > 3) {
              pathPts.push(p);
              setDrawPoints([...pathPts]);
            }
          }
        };
        const onUp = (ev: PointerEvent) => {
          window.removeEventListener("pointermove", onMove);
          window.removeEventListener("pointerup", onUp);
          const r = containerRef.current?.getBoundingClientRect();
          if (!r) { setDrawPoints(null); setArmed(null); return; }
          const endX = ev.clientX - r.left;
          const endY = ev.clientY - r.top;
          const dist = Math.hypot(endX - start.x, endY - start.y);
          if (dist >= ARROW_MIN_LEN) {
            const finalPts =
              arrowMode === "straight" ? [start, { x: endX, y: endY }] : [...pathPts, { x: endX, y: endY }];
            setObjects((prev) => [
              ...prev,
              { id: uid(), type: "arrow", points: finalPts, color: "#2a2620", strokeWidth: 1.8, zIndex: nextZ(prev) } as ArrowObj,
            ]);
          }
          setDrawPoints(null);
          // Pencil/arrow stays armed — user disarms manually
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
        return;
      }
    },
    [armed, tapeStyle, shapeKind, shapeColor, memoColor, stickerVariant, stickerChar, arrowMode, size.w, size.h],
  );

  const armTool = useCallback((t: ToolKind | null) => setArmed(t), []);

  const palette = useMemo(() => {
    const photos = objects.filter((o): o is PhotoObj => o.type === "photo");
    return buildPalette(photos, 3);
  }, [objects]);

  const pendingPhotoSrc = photoQueue[0]?.src ?? null;

  const onExportPDF = useCallback(async () => {
    try {
      const [html2canvasMod, jspdfMod] = await Promise.all([
        import("html2canvas"),
        import("jspdf"),
      ]);
      const html2canvas = html2canvasMod.default;
      const { jsPDF } = jspdfMod;

      const root = document.querySelector(".atelier") as HTMLElement | null;
      if (!root) return;

      setSelectedId(null);
      await new Promise((r) => requestAnimationFrame(() => r(null)));

      const atelierRect = root.getBoundingClientRect();
      const canvas = await html2canvas(root, {
        scale: 2,
        backgroundColor: null,
        useCORS: true,
        ignoreElements: (el) =>
          el.matches(".topbar, .bottom-bar, .tool-rail, .carry-ghost"),
      });
      const imgData = canvas.toDataURL("image/png");

      const pdfW = canvas.width / 2;
      const pdfH = canvas.height / 2;
      const pdf = new jsPDF({
        orientation: pdfW >= pdfH ? "landscape" : "portrait",
        unit: "pt",
        format: [pdfW, pdfH],
      });
      pdf.addImage(imgData, "PNG", 0, 0, pdfW, pdfH);

      // Clickable links over photos with sourceUrl
      const scaleX = pdfW / atelierRect.width;
      const scaleY = pdfH / atelierRect.height;
      objects.forEach((obj) => {
        if (obj.type !== "photo" || !obj.sourceUrl) return;
        const el = document.querySelector(
          `[data-photo-id="${obj.id}"]`,
        ) as HTMLElement | null;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const x = (rect.left - atelierRect.left) * scaleX;
        const y = (rect.top - atelierRect.top) * scaleY;
        const w = rect.width * scaleX;
        const h = rect.height * scaleY;
        pdf.link(x, y, w, h, { url: obj.sourceUrl });
      });

      pdf.save(`${sanitizeFilename(title)}.pdf`);
    } catch (err) {
      console.error("PDF export failed", err);
    }
  }, [title]);

  return (
    <div
      className={`atelier bg-plain ${armed ? "has-armed" : ""} ${armed === "scissors" ? "cursor-scissors" : ""}`}
      onDragOver={onDragOver}
      onDrop={onDropFiles}
    >
      <PaperDefs />

      <Header
        paperTexture={paperTexture}
        setPaperTexture={setPaperTexture}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={doUndo}
        onRedo={doRedo}
        onClearAll={clearAll}
        onExportPDF={onExportPDF}
        saved={saved}
      />

      <ToolRail
        armed={armed}
        onArm={armTool}
        onUploadPhotos={queueUpload}
        tapeStyle={tapeStyle}
        setTapeStyle={setTapeStyle}
        shapeKind={shapeKind}
        setShapeKind={setShapeKind}
        shapeColor={shapeColor}
        setShapeColor={setShapeColor}
        memoColor={memoColor}
        setMemoColor={setMemoColor}
        stickerVariant={stickerVariant}
        setStickerVariant={setStickerVariant}
        stickerChar={stickerChar}
        setStickerChar={setStickerChar}
        arrowMode={arrowMode}
        setArrowMode={setArrowMode}
      />

      <main className="stage">
        <Notebook
          paperTexture={paperTexture}
          title={title}
          setTitle={setTitle}
          objects={objects}
          selectedId={selectedId}
          containerRef={containerRef}
          width={size.w}
          height={size.h}
          armed={armed}
          drawPoints={drawPoints}
          tapePreview={tapePreview}
          shapePreview={shapePreview}
          onSelect={select}
          onUpdate={update}
          onDelete={remove}
          onFlip={flipPhoto}
          onArmedPointerDown={onArmedPointerDown}
        />
      </main>

      <footer className="bottom-bar">
        <ColorPalette entries={palette} />
      </footer>

      <CarryGhost tool={armed} tapeStyle={tapeStyle} pendingPhotoSrc={pendingPhotoSrc} />
    </div>
  );
}
