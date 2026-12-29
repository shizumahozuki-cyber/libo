import { describe, expect, it } from "vitest";
import { fil } from "@/i18n/fil";
import { sayer } from "@/i18n/translate";
import { nameFromEmail } from "@/lib/format";
import { FIRST_SUGGESTIONS, isNamed, kindsLike, parseSearch } from "@/lib/search";
import { CATEGORIES } from "../../prisma/seed-data/content";

const say = sayer(fil);

describe("search", () => {
  it("understands kinds of places, towns and wishes", () => {
    expect(parseSearch("cafes in Daet")).toEqual({ text: "", place: "daet", intents: { categories: ["coffee"] } });
    expect(parseSearch("rare kins near me")).toEqual({ text: "", place: null, intents: { nearMe: true, rareKins: true } });
    expect(parseSearch("Live Music")).toEqual({ text: "live music", place: null, intents: {} });
  });

  it("understands the same in Filipino", () => {
    expect(parseSearch("kape")).toEqual(parseSearch("coffee"));
    expect(parseSearch("mga kapihan sa Daet")).toEqual(parseSearch("cafes in Daet"));
    expect(parseSearch("kainan na bukas ngayon")).toEqual(parseSearch("restaurants open now"));
    expect(parseSearch("kainan na may reward malapit sa akin")).toEqual(parseSearch("restaurants with rewards near me"));
  });

  it("finds the same for every suggestion, whichever language it is shown in", () => {
    const labels = [...FIRST_SUGGESTIONS.map((s) => s.label), ...CATEGORIES.map((c) => `${c.name} near me`), "Things to do in Daet Centro"];
    for (const label of labels) {
      expect(say(label), label).not.toBe(label);
      expect(parseSearch(say(label)), say(label)).toEqual(parseSearch(label));
    }
  });

  it("suggests a kind of place from its first letters", () => {
    expect(kindsLike("kap")).toEqual(["coffee"]);
    expect(kindsLike("cof")).toEqual(["coffee"]);
    expect(kindsLike("pasy")).toEqual(["travel"]);
    expect(kindsLike("k")).toEqual([]);
  });

  it("always finds a place by its own name", () => {
    expect(isNamed("Kanto Kape", "kanto kape")).toBe(true);
    expect(isNamed("Moonlight Café", "kape")).toBe(false);
    expect(isNamed("Moonlight Café", " ")).toBe(false);
  });
});

describe("a first guess at someone's name", () => {
  it("reads like a name, not like an address", () => {
    expect(nameFromEmail("lia@example.com")).toBe("Lia");
    expect(nameFromEmail("lia.santos92@example.com")).toBe("Lia");
    expect(nameFromEmail("j_reyes@example.com")).toBe("Reyes");
    expect(nameFromEmail("2024@example.com")).toBe("Explorer");
  });
});
