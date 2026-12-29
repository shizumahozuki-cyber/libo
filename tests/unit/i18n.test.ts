import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";
import { fil } from "@/i18n/fil";
import { sayer, translator } from "@/i18n/translate";
import { computeCheckinXp, DAY_NAMES, DEFAULT_GAME_CONFIG, describeRequirement, describeRequirementShort, explorerTitle, requirementProgress } from "@/lib/game";
import { snackFor } from "@/lib/game/care";
import { SNACK_NAME } from "@/features/kins/care/words";
import { KIN_TEMPLATES } from "@/lib/kin-templates";
import { BADGES, CATEGORIES, KINS, QUESTS, REWARDS, SEASONS } from "../../prisma/seed-data/content";

/** Filipino is only useful when it is complete, so these fail the moment an English sentence slips through. */
const root = path.join(__dirname, "../..");
const walk = (dir: string): string[] => readdirSync(path.join(root, dir), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${dir}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${dir}/${e.name}`] : []));
const parse = (f: string) => ts.createSourceFile(f, readFileSync(path.join(root, f), "utf8"), ts.ScriptTarget.Latest, true, f.endsWith("x") ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
/** LIBO's own staff tools and the developer's mailbox stay in English. */
const screens = walk("src").filter((f) => !/^src\/(app\/(admin|dev|api)|server|i18n)\//.test(f)).map((f) => ({ f, sf: parse(f) }));
const visit = (n: ts.Node, fn: (n: ts.Node) => void) => { fn(n); ts.forEachChild(n, (c) => visit(c, fn)); };
const say = sayer(fil);
/** Same dictionary with every answer marked, to tell "translated the same" from "not known". */
const mark = (d: Record<string, string>) => Object.fromEntries(Object.keys(d).map((k) => [k, `✓${k}`]));
const knows = ((s) => (text: string) => s(text).startsWith("✓"))(sayer({ ui: mark(fil.ui), said: mark(fil.said) }));

describe("sentences in the screens", () => {
  const used = new Map<string, string>();
  for (const { f, sf } of screens)
    visit(sf, (n) => {
      if (!ts.isCallExpression(n) || !ts.isIdentifier(n.expression) || !["t", "msg"].includes(n.expression.text)) return;
      const read = (x: ts.Node) => {
        if (ts.isBinaryExpression(x) && /^[!=]==?$/.test(x.operatorToken.getText(sf))) return;
        if (ts.isStringLiteral(x) || ts.isNoSubstitutionTemplateLiteral(x)) x.text.trim() && used.set(x.text, f);
        else ts.forEachChild(x, read);
      };
      if (n.arguments[0]) read(n.arguments[0]);
    });

  it("all have a Filipino version, with the same blanks to fill in", () => {
    expect([...used].filter(([s]) => !(s in fil.ui)).map(([s, f]) => `${f}: ${s}`)).toEqual([]);
    const blanks = (s: string): string[] => (s.match(/\{\w+\}/g) ?? []).sort();
    for (const dict of [fil.ui, fil.said]) expect(Object.entries(dict).filter(([a, b]) => blanks(b).some((x) => !blanks(a).includes(x))).map(([a]) => a)).toEqual([]);
    expect(Object.entries(fil.ui).filter(([a, b]) => blanks(a).join() !== blanks(b).join()).map(([a]) => a)).toEqual([]);
  });
  it("leave no translation behind that nothing uses", () => {
    expect(Object.keys(fil.ui).filter((s) => !used.has(s) && !(DAY_NAMES as readonly string[]).includes(s))).toEqual([]);
  });
  it("are never written straight onto the page", () => {
    const names = /^(LIBO|XP|Facebook|Instagram|English|Filipino|SEC|DTI|Lv)$/;
    const attrs = new Set(["label", "title", "placeholder", "aria-label", "alt", "hint", "body", "subtitle", "description", "confirmLabel"]);
    const examples = /^(0\d|@|https?:|facebook\.com|you@|K7M2QX)/;
    const found: string[] = [];
    for (const { f, sf } of screens)
      visit(sf, (n) => {
        const text = ts.isJsxText(n) ? n.text : ts.isJsxAttribute(n) && attrs.has(n.name.getText(sf)) && n.initializer && ts.isStringLiteral(n.initializer) ? n.initializer.text : "";
        const s = text.trim();
        if (/\p{L}{2,}/u.test(s) && !names.test(s) && !examples.test(s)) found.push(`${f}:${sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1} ${s}`);
      });
    expect(found).toEqual([]);
  });
});

describe("sentences that arrive ready-made", () => {
  const unknown = (texts: string[]) => texts.filter((s) => !knows(s));

  it("LIBO's own content is translated: quests, badges, Kins, rewards, the season", () => {
    expect(unknown(CATEGORIES.map((c) => c.name))).toEqual([]);
    expect(unknown(QUESTS.flatMap((q) => [q.title, q.description, ...q.requirements.map(describeRequirement)]))).toEqual([]);
    expect(unknown(BADGES.flatMap((b) => [b.name, b.description]))).toEqual([]);
    expect(unknown(KINS.flatMap((k) => [k.personality, k.lore, k.ability.description]))).toEqual([]);
    expect(unknown(KIN_TEMPLATES.flatMap((k) => [k.personality, k.ability.description]))).toEqual([]);
    expect(unknown(SEASONS.flatMap((s) => [s.name, s.tagline, s.story]))).toEqual([]);
    expect(unknown(REWARDS.flatMap((r) => [r.terms, describeRequirementShort(r.requirement), ...requirementProgress(r.requirement, { kinLevel: 2, visits: 1, userLevel: 1, completedQuestIds: [], badgeSlugs: [] } as unknown as Parameters<typeof requirementProgress>[1]).map((p) => p.label)]))).toEqual([]);
    expect(unknown([1, 5, 10, 20, 30, 50].map(explorerTitle))).toEqual([]);
    for (const c of CATEGORIES) expect(fil.ui[SNACK_NAME[snackFor(c.slug)]]).toBeTruthy();
  });

  it("so is every reason for XP", () => {
    const xp = [true, false].flatMap((first) => computeCheckinXp({ businessName: "Moonlight Café", categoryName: "Coffee", isFirstVisit: first, isNewCategory: true, isFirstCheckinToday: true, streakReached: 7 }, DEFAULT_GAME_CONFIG.xp));
    expect(xp.length).toBeGreaterThan(6);
    expect(unknown([...xp.map((a) => a.reason), "Bigbrew is happy", "Together with Bea"])).toEqual([]);
    expect(say("New category discovered · Coffee")).toBe("Bagong klase ng lugar · Kape");
  });

  it("and every message the server can send", () => {
    // Reads them out of the source, so a new one can't be forgotten.
    const texts = new Set<string>();
    const add = (n: ts.Node | undefined, sf: ts.SourceFile) => {
      if (!n) return;
      if (ts.isConditionalExpression(n)) { add(n.whenTrue, sf); add(n.whenFalse, sf); }
      else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) texts.add(n.text);
      else if (ts.isTemplateExpression(n)) texts.add(n.head.text + n.templateSpans.map((s) => `\u0000${s.literal.text}`).join(""));
    };
    for (const f of [...walk("src/server"), "src/lib/game/anticheat.ts", "src/lib/api.ts"]) {
      const sf = parse(f);
      visit(sf, (n) => {
        if (ts.isNewExpression(n) && /^(AppError|ApiError)$/.test(n.expression.getText(sf))) add(n.arguments?.[1], sf);
        if (ts.isCallExpression(n) && /^Errors\.(invalid|conflict)$/.test(n.expression.getText(sf))) add(n.arguments[0], sf);
        if (ts.isCallExpression(n) && n.expression.getText(sf) === "reject") add(n.arguments[1], sf);
        if (ts.isObjectLiteralExpression(n)) {
          const prop = (k: string) => n.properties.find((p): p is ts.PropertyAssignment => ts.isPropertyAssignment(p) && p.name.getText(sf) === k)?.initializer;
          if (prop("type") && prop("title") && prop("body")) for (const k of ["title", "body"]) add(prop(k), sf);
        }
      });
    }
    expect(texts.size).toBeGreaterThan(70);
    const staffOnly = /^(\u0000: \u0000|\u0000)$/; // "Bayanihan Bakery: verified", written for one owner by LIBO staff
    const missing = [...texts].filter((s) => !staffOnly.test(s) && !["7", "Moonlight Café"].some((fill) => knows(s.replaceAll("\u0000", fill))));
    expect(missing).toEqual([]);
  });

  it("an owner's own words are left alone", () => {
    for (const s of ["Slow coffee for late-night wanderers", "Free Moonlight Signature", "Kape't Pandesal", ""]) expect(say(s)).toBe(s);
    expect(sayer(null)("Coffee")).toBe("Coffee");
    expect(translator(fil)("{n} of {max}", { n: 3, max: 5 })).toBe("3 sa 5");
  });
});
