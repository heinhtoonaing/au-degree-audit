import { describe, it, expect } from "vitest";
import { nextTermLabel, suggestNextTerm, forecastGraduation } from "../src/engine/suggest.js";
import { buildRows, statusOf } from "../src/engine/audit.js";
import { assessGraduation } from "../src/engine/eligibility.js";
import { normalize, blank } from "../src/services/storage.js";
import { DEMO } from "../src/services/demo-data.js";

const demoState = () => normalize(JSON.parse(JSON.stringify(DEMO)));

describe("nextTermLabel", () => {
  it("increments the latest term (1/2026 -> 2/2026) and rolls 3 -> 1 next year", () => {
    const S = demoState();
    expect(nextTermLabel(buildRows(S.template, S.defs), S.rows)).toBe("2/2026");
    S.rows["free:slot:3"] = { term: "3/2026" };
    expect(nextTermLabel(buildRows(S.template, S.defs), S.rows)).toBe("1/2027");
  });
  it("is empty for a fresh student (UI shows a placeholder instead)", () => {
    const S = blank();
    expect(nextTermLabel(buildRows(S.template, S.defs), S.rows)).toBe("");
  });
});

describe("suggestNextTerm on the demo student (18 cr line)", () => {
  const S = demoState();
  const sug = suggestNextTerm(S.template, S.rows, S.defs, 18);

  it("fills the budget with outstanding required courses first, in template order", () => {
    expect(sug.items.map(i => i.code)).toEqual(["CSX2009", "CSX3005", "CSX3006", "CSX3007", "CSX3008", "CSX3009"]);
    expect(sug.credits).toBe(18);
    expect(sug.items.every(i => i.kind === "take")).toBe(true);
    expect(sug.items[0].why).toMatch(/Basic Courses requirement$/);
  });

  it("reports 24 cr of requirements still needing later terms (already-planned excluded)", () => {
    expect(sug.stillNeeded).toBe(24); // majorreq 6 + concelec 6 + otherelec 9 + free 3
    expect(sug.done).toBe(false);
  });
});

describe("retakes come first and the budget always caps the suggestion", () => {
  const S = demoState();
  S.rows["basic:CSX2001"] = { grade: "F" };
  const sug = suggestNextTerm(S.template, S.rows, S.defs, 18);

  it("puts the failed course at the top with kind retake", () => {
    expect(sug.items[0]).toMatchObject({ code: "CSX2001", kind: "retake" });
    expect(sug.items.map(i => i.code)).toContain("CSX2009");
  });

  it("never exceeds the credit-load line", () => {
    expect(sug.credits).toBe(18);
  });

  it("with a tiny cap, only the retake fits", () => {
    const tiny = suggestNextTerm(S.template, S.rows, S.defs, 3);
    expect(tiny.items.map(i => i.code)).toEqual(["CSX2001"]);
    expect(tiny.credits).toBe(3);
  });
});

describe("a fully planned student gets no suggestions and no nagging", () => {
  const S = demoState();
  Object.keys(S.rows).forEach(k => { if (!S.rows[k].grade) S.rows[k].term = "1/2027"; });
  const a0 = assessGraduation(S.template, S.rows, S.defs);
  a0.groups.forEach(g => {
    g.outstanding.forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
    g.unfilledSlots.forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
    if (g.isPool) buildRows(S.template, S.defs)
      .filter(r => r.group === g.key && r.kind === "pool" && statusOf(S.rows[r.key]) === "none")
      .forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
  });
  const sug = suggestNextTerm(S.template, S.rows, S.defs, 18);

  it("items are empty and stillNeeded is 0 (everything is scheduled)", () => {
    expect(sug.items).toHaveLength(0);
    expect(sug.stillNeeded).toBe(0);
    expect(sug.done).toBe(false); // planned, not yet passed
  });
});

describe("suggestNextTerm picks pool courses and slots once fixed courses are done", () => {
  const S = demoState();
  S.rows["basic:CSX2009"] = { term: "2/2026" };
  ["CSX3005", "CSX3006", "CSX3007", "CSX3008", "CSX3009", "CSX3010", "CSX3011"]
    .forEach(c => { S.rows["majorreq:" + c] = { term: "2/2026" }; });
  const sug = suggestNextTerm(S.template, S.rows, S.defs, 18);

  it("moves on to pool picks and then slot fills", () => {
    const kinds = sug.items.map(i => i.kind);
    expect(kinds.filter(k => k === "pool")).toHaveLength(3);  // concelec: 9 cr of picks (its other 3 cr already planned)
    expect(kinds.filter(k => k === "slot")).toHaveLength(3);  // all three otherelec slots fit the 18-cr budget
    expect(kinds.filter(k => k === "take")).toHaveLength(0);
    expect(sug.credits).toBe(18);
    expect(sug.stillNeeded).toBe(3); // free electives: 3 cr beyond the planned slot
  });
});

describe("forecastGraduation", () => {
  it("demo: one planned term of 12 cr, checklist not complete, 42 cr still unplanned", () => {
    const S = demoState();
    const fc = forecastGraduation(S.template, S.rows, S.defs);
    expect(fc.steps).toEqual([{ name: "1/2026", load: 12, cum: 90, completes: false }]);
    expect(fc.done).toBe(null);
    expect(fc.stillUnplanned).toBe(42);
    expect(fc.total).toBe(132);
    expect(fc.earnedNow).toBe(78);
  });

  it("planning exactly what's missing: completes in that term at exactly 132", () => {
    const S = demoState();
    const a0 = assessGraduation(S.template, S.rows, S.defs);
    a0.groups.forEach(g => {
      g.outstanding.forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
      g.unfilledSlots.forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
      if (g.isPool) {
        const uncovered = Math.max(0, g.remaining - g.planned);   // planned pool credit already covers part
        buildRows(S.template, S.defs)
          .filter(r => r.group === g.key && r.kind === "pool" && statusOf(S.rows[r.key]) === "none")
          .slice(0, Math.ceil(uncovered / 3))
          .forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
      }
    });
    const fc = forecastGraduation(S.template, S.rows, S.defs);
    expect(fc.done).toBe("1/2027");
    expect(fc.stillUnplanned).toBe(0);
    expect(fc.steps.map(s => s.name)).toEqual(["1/2026", "1/2027"]);
    expect(fc.steps[1].load).toBe(42);   // 8 fixed courses + 4 slots + 2 pool picks
    expect(fc.steps[1].cum).toBe(132);
    expect(fc.steps[1].completes).toBe(true);
  });

  it("fresh student: no steps, 132 cr unplanned", () => {
    const S = blank();
    const fc = forecastGraduation(S.template, S.rows, S.defs);
    expect(fc.steps).toEqual([]);
    expect(fc.done).toBe(null);
    expect(fc.stillUnplanned).toBe(132);
  });
});
