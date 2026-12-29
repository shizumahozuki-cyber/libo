/** Fits words into a box: the biggest size that works, on as few lines as needed. Uses the page's real fonts. */
let ctx: CanvasRenderingContext2D | null = null;
export const FONT = '"Fredoka Variable", "Fredoka", sans-serif';

function width(text: string, size: number, weight: number) {
  ctx ??= document.createElement("canvas").getContext("2d")!;
  ctx.font = `${weight} ${size}px ${FONT}`;
  return ctx.measureText(text).width;
}

export function wrap(text: string, max: number, measure: (s: string) => number): string[] {
  const lines: string[] = [];
  let line = "";
  for (const word of text.trim().split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (!line || measure(next) <= max) line = next;
    else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}

/** `tall` limits all lines together, so a longer language or name gets smaller letters instead of a bigger box. */
export function fit(text: string, o: { width: number; lines: number; from: number; to: number; tall?: number; weight?: number; measure?: (s: string, size: number) => number }): { size: number; lines: string[] } {
  const measure = o.measure ?? ((s, size) => width(s, size, o.weight ?? 600));
  for (let size = o.from; size > o.to; size *= 0.95) {
    const lines = wrap(text, o.width, (s) => measure(s, size));
    if (lines.length <= o.lines && lines.length * size <= (o.tall ?? Infinity) && lines.every((l) => measure(l, size) <= o.width)) return { size, lines };
  }
  // Even the smallest size is too long (a 60-letter word, say): keep what fits and show that there was more.
  const lines = wrap(text, o.width, (s) => measure(s, o.to));
  const kept = lines.slice(0, o.lines).map((l) => {
    let s = l;
    while (s.length > 1 && measure(s, o.to) > o.width) s = s.slice(0, -1);
    return s;
  });
  if (lines.length > kept.length || kept.some((l, i) => l !== lines[i])) kept[kept.length - 1] = `${kept.at(-1)!.replace(/.\s*$/, "")}…`;
  return { size: o.to, lines: kept };
}
