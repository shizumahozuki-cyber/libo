import { describe, expect, it } from "vitest";
import { applyQuestEvent, isoWeekKey, periodKeyFor, questRatio, questRequirementsSchema, type QuestEvent } from "@/lib/game";

const visit = (o: Partial<Extract<QuestEvent, { kind: "checkin" }>> = {}): QuestEvent => ({
  kind: "checkin", businessId: "b1", category: "coffee", city: "makati", isFirstVisit: true, isHiddenGem: false, collectedKin: false, xp: 100, eventIds: [], ...o,
});

describe("quest progress", () => {
  it("counts repeat visits to one business", () => {
    const reqs = questRequirementsSchema.parse([{ type: "visit_business", businessId: "b1", count: 3 }]);
    let s = {};
    for (let i = 0; i < 2; i++) s = applyQuestEvent(reqs, s, visit({ isFirstVisit: i === 0 })).state;
    expect(questRatio(reqs, s)).toBeCloseTo(2 / 3);
    const r = applyQuestEvent(reqs, s, visit({ isFirstVisit: false }));
    expect(r.completed).toBe(true);
  });

  it("counts distinct cafés only once each", () => {
    const reqs = questRequirementsSchema.parse([{ type: "visit_category", category: "coffee", count: 2 }]);
    let r = applyQuestEvent(reqs, {}, visit());
    r = applyQuestEvent(reqs, r.state, visit());
    expect(r.completed).toBe(false);
    r = applyQuestEvent(reqs, r.state, visit({ businessId: "b2" }));
    expect(r.completed).toBe(true);
  });

  it("ignores non-matching events", () => {
    const reqs = questRequirementsSchema.parse([{ type: "visit_hidden_gem", count: 1 }]);
    const r = applyQuestEvent(reqs, {}, visit());
    expect(r.changed).toBe(false);
  });

  it("requires every requirement for multi-step quests", () => {
    const reqs = questRequirementsSchema.parse([{ type: "visit_new", count: 1 }, { type: "earn_xp", amount: 300 }]);
    let r = applyQuestEvent(reqs, {}, visit({ xp: 150 }));
    expect(r.completed).toBe(false);
    r = applyQuestEvent(reqs, r.state, visit({ businessId: "b2", xp: 150 }));
    expect(r.completed).toBe(true);
  });

  it("never exceeds the target", () => {
    const reqs = questRequirementsSchema.parse([{ type: "earn_xp", amount: 100 }]);
    const r = applyQuestEvent(reqs, {}, visit({ xp: 1000 }));
    expect(r.state["0"]?.count).toBe(100);
  });

  it("derives period keys", () => {
    const d = new Date("2026-11-28T20:00:00Z"); // 4 AM Nov 29 in Manila
    expect(periodKeyFor("DAILY", d, "Asia/Manila")).toBe("2026-11-29");
    expect(periodKeyFor("MONTHLY", d, "Asia/Manila")).toBe("2026-11");
    expect(periodKeyFor("SPECIAL", d, "Asia/Manila")).toBe("all");
    expect(isoWeekKey(new Date("2026-01-01T12:00:00Z"), "UTC")).toBe("2026-W01");
  });
});
