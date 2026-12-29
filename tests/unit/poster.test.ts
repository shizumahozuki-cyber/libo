import { describe, expect, it } from "vitest";
import { fit } from "@/features/business/poster/fit";
import { fil } from "@/i18n/fil";

/** Rough letter widths are enough here: the point is the box, not the font. */
const measure = (s: string, size: number) => s.length * size * 0.56;

describe("words on the counter poster", () => {
  it("get smaller instead of growing over the Kin, in either language", () => {
    for (const text of ["Raise me!", fil.ui["Raise me!"]!, "Alagaan mo ako araw-araw, pakiusap!"]) {
      const f = fit(text, { width: 1560, lines: 2, from: 370, to: 120, tall: 390, measure });
      expect(f.lines.length * f.size).toBeLessThanOrEqual(390);
      expect(f.lines.join(" ")).toBe(text);
    }
    expect(fit("Raise me!", { width: 1560, lines: 2, from: 370, to: 120, tall: 390, measure }).lines).toHaveLength(1);
  });
  it("keep to their width, and say so when even the smallest size is too long", () => {
    const long = fit("Pneumonoultramicroscopicsilicovolcanoconiosis Café", { width: 600, lines: 1, from: 150, to: 62, measure });
    expect(measure(long.lines[0]!, long.size)).toBeLessThanOrEqual(640);
    expect(long.lines[0]).toMatch(/…$/);
  });
});
