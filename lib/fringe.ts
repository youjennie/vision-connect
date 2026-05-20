/** Generates a clip-path polygon string that mimics scissor-cut paper edges. */
export function makeFringePolygon(seed?: number): string {
  let s = seed ?? Math.floor(Math.random() * 1e9);
  const rand = () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
  const segs = 26;
  const noise = 1.4; // % of bounding box
  const points: string[] = [];

  // top edge: left → right
  for (let i = 0; i <= segs; i++) {
    const x = (i / segs) * 100;
    const y = (rand() - 0.5) * noise * 2;
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  // right edge: top → bottom
  for (let i = 1; i <= segs; i++) {
    const y = (i / segs) * 100;
    const x = 100 + (rand() - 0.5) * noise * 2;
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  // bottom edge: right → left
  for (let i = 1; i <= segs; i++) {
    const x = (1 - i / segs) * 100;
    const y = 100 + (rand() - 0.5) * noise * 2;
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }
  // left edge: bottom → top
  for (let i = 1; i < segs; i++) {
    const y = (1 - i / segs) * 100;
    const x = (rand() - 0.5) * noise * 2;
    points.push(`${x.toFixed(2)}% ${y.toFixed(2)}%`);
  }

  return `polygon(${points.join(", ")})`;
}
