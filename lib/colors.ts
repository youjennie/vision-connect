import type { NamedColor, PhotoObj } from "./types";

const palette: NamedColor[] = [
  { name: "Ivory Silk", hex: "#f7efe2" },
  { name: "Pearl Cream", hex: "#f1e8d8" },
  { name: "Champagne", hex: "#e8d5b0" },
  { name: "Blush", hex: "#f5d6cd" },
  { name: "Dusty Rose", hex: "#d6a3a3" },
  { name: "Antique Mauve", hex: "#a87f7f" },
  { name: "Burgundy Velvet", hex: "#6e2d3a" },
  { name: "Garden Sage", hex: "#a3b3a0" },
  { name: "Eucalyptus", hex: "#8aa896" },
  { name: "Olive Drab", hex: "#7a6f4f" },
  { name: "Powder Blue", hex: "#cad8e2" },
  { name: "Vintage Blue", hex: "#7c9ab4" },
  { name: "Dusk Lavender", hex: "#aaa1c0" },
  { name: "Plum Wine", hex: "#5a3950" },
  { name: "Honey Beige", hex: "#d8be8b" },
  { name: "Caramel", hex: "#a87648" },
  { name: "Espresso", hex: "#3d2a20" },
  { name: "Onyx Ink", hex: "#1c1c1c" },
  { name: "Misty Gray", hex: "#bbb6b1" },
  { name: "Stone", hex: "#8a847d" },
  { name: "Sand Dune", hex: "#cab791" },
  { name: "Coral Glow", hex: "#e6918e" },
  { name: "Sunset Peach", hex: "#f0b591" },
  { name: "Forest Pine", hex: "#3d5b48" },
  { name: "Midnight Velvet", hex: "#1d2a4a" },
  { name: "Slate Stone", hex: "#5d6770" },
  { name: "Pewter", hex: "#9aa0a6" },
  { name: "Snow", hex: "#fafafa" },
  { name: "Cocoa", hex: "#5b3a29" },
  { name: "Rose Gold", hex: "#d4a39a" },
  { name: "Smokey Lilac", hex: "#bda9bd" },
];

function hexToRgb(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function rgbToHex(r: number, g: number, b: number) {
  return "#" + [r, g, b].map((v) => v.toString(16).padStart(2, "0")).join("");
}

function dist(a: number[], b: number[]) {
  return Math.sqrt((a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2);
}

export function nameColor(hex: string): string {
  const rgb = hexToRgb(hex);
  let best = palette[0];
  let bestD = Infinity;
  for (const p of palette) {
    const d = dist(rgb, hexToRgb(p.hex));
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best.name;
}

export function rgbString(hex: string): string {
  const [r, g, b] = hexToRgb(hex);
  return `rgb(${r}, ${g}, ${b})`;
}

export async function extractColors(src: string, count = 3): Promise<NamedColor[]> {
  return new Promise((resolve) => {
    const img = new window.Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      const w = 64;
      const h = 64;
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d");
      if (!ctx) return resolve([]);
      let data: Uint8ClampedArray;
      try {
        ctx.drawImage(img, 0, 0, w, h);
        data = ctx.getImageData(0, 0, w, h).data;
      } catch {
        return resolve([]);
      }
      const buckets: Record<string, { count: number; r: number; g: number; b: number }> = {};
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];
        if (a < 128) continue;
        const lum = 0.299 * r + 0.587 * g + 0.114 * b;
        if (lum > 245) continue;
        const key = `${r >> 4}-${g >> 4}-${b >> 4}`;
        if (!buckets[key]) buckets[key] = { count: 0, r: 0, g: 0, b: 0 };
        const bucket = buckets[key];
        bucket.count++;
        bucket.r += r;
        bucket.g += g;
        bucket.b += b;
      }
      const sorted = Object.values(buckets).sort((a, b) => b.count - a.count);
      const picked: NamedColor[] = [];
      for (const b of sorted) {
        const r = Math.round(b.r / b.count);
        const g = Math.round(b.g / b.count);
        const bb = Math.round(b.b / b.count);
        const hex = rgbToHex(r, g, bb);
        if (picked.some((p) => dist(hexToRgb(p.hex), [r, g, bb]) < 38)) continue;
        picked.push({ hex, name: nameColor(hex) });
        if (picked.length >= count) break;
      }
      resolve(picked);
    };
    img.onerror = () => resolve([]);
    img.src = src;
  });
}

export function unionColors(allColors: NamedColor[][], count = 3): NamedColor[] {
  const flat: { color: NamedColor; weight: number }[] = [];
  allColors.forEach((set) => {
    set.forEach((c, idx) => flat.push({ color: c, weight: set.length - idx }));
  });
  flat.sort((a, b) => b.weight - a.weight);
  const picked: NamedColor[] = [];
  for (const { color } of flat) {
    if (picked.some((p) => dist(hexToRgb(p.hex), hexToRgb(color.hex)) < 30)) continue;
    picked.push(color);
    if (picked.length >= count) break;
  }
  return picked;
}

export interface PaletteEntry {
  color: NamedColor;
  photoId: string;
  attribution: string;
}

/**
 * Builds a palette by taking each photo's dominant colors, attributing each
 * back to its source photo. Deduplicates near-identical colors across photos,
 * keeping the first occurrence.
 */
export function buildPalette(photos: PhotoObj[], maxEntries = 6): PaletteEntry[] {
  const order = photos
    .map((p, i) => ({ photo: p, index: i + 1 }))
    .sort((a, b) => a.index - b.index);

  // Each photo contributes its top 2 colors, deduplicated against earlier entries.
  const entries: PaletteEntry[] = [];
  const seen: [number, number, number][] = [];
  for (const { photo, index } of order) {
    const top = photo.colors.slice(0, 2);
    const photoName = photo.colors[0]?.name ?? `Photo ${index}`;
    for (const c of top) {
      const rgb = hexToRgb(c.hex);
      if (seen.some((s) => dist(s, rgb) < 28)) continue;
      seen.push(rgb);
      entries.push({
        color: c,
        photoId: photo.id,
        attribution: `From the ${photoName} photo`,
      });
      if (entries.length >= maxEntries) return entries;
    }
  }
  return entries;
}
