"use client";

let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (ctx) return ctx;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  ctx = new Ctx();
  return ctx;
}

export type PaperSoundKind = "open" | "close" | "grab" | "snip";

export function playPaperSound(kind: PaperSoundKind) {
  const c = getCtx();
  if (!c) return;
  if (c.state === "suspended") c.resume().catch(() => {});
  const dur = kind === "snip" ? 0.06 : kind === "grab" ? 0.12 : 0.32;
  const buf = c.createBuffer(1, Math.max(1, Math.floor(c.sampleRate * dur)), c.sampleRate);
  const data = buf.getChannelData(0);
  const amp = kind === "grab" ? 0.05 : kind === "snip" ? 0.18 : 0.08;
  for (let i = 0; i < data.length; i++) {
    const t = i / data.length;
    const env = Math.sin(t * Math.PI);
    data[i] = (Math.random() * 2 - 1) * env * amp;
  }
  const src = c.createBufferSource();
  src.buffer = buf;
  const filter = c.createBiquadFilter();
  filter.type = "highpass";
  filter.frequency.value =
    kind === "open" ? 1500 : kind === "close" ? 800 : kind === "snip" ? 3000 : 2400;
  const gain = c.createGain();
  gain.gain.value = 0.6;
  src.connect(filter).connect(gain).connect(c.destination);
  src.start();
}
