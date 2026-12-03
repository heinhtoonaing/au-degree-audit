import { describe, it, expect } from "vitest";
import { assessGraduation } from "../src/engine/eligibility.js";
import { buildRows, statusOf } from "../src/engine/audit.js";
import { normalize, blank } from "../src/services/storage.js";
import { DEMO } from "../src/services/demo-data.js";

const demoState = () => normalize(JSON.parse(JSON.stringify(DEMO)));
const groupOf = (a, key) => a.groups.find(g => g.key === key);

describe("assessGraduation on a fresh template", () => {
  const S = blank();
  const a = assessGraduation(S.template, S.rows, S.defs);

  it("is 'gaps' with every group at zero and all slots unfilled", () => {
    expect(a.status).toBe("gaps");
    expect(a.earned).toBe(0);
    expect(a.totalRemaining).toBe(132);
    expect(a.groups.map(g => g.remaining)).toEqual([33, 27, 33, 15, 15, 9]);
    expect(a.groups.reduce((n, g) => n + g.unfilledSlots.length, 0)).toBe(8);
    expect(a.groups.reduce((n, g) => n + g.outstanding.length, 0)).toBe(29); // every fixed course outstanding
    expect(a.actions.filter(x => x.kind === "pool")).toHaveLength(2);         // GE pool + concentration pool
    expect(a.actions.filter(x => x.kind === "take")).toHaveLength(29);
  });
});

describe("minimum grade retakes", () => {
  it("requires a major required course below C again without counting it as earned", () => {
    const S = normalize(JSON.parse(JSON.stringify(DEMO)));
    S.rows["majorreq:CSX3001"] = { grade: "D" };
    const a = assessGraduation(S.template, S.rows, S.defs);
    expect(groupOf(a, "majorreq").earned).toBe(6);
    expect(a.actions.filter(x => x.code === "CSX3001")).toHaveLength(1);
    expect(a.actions.find(x => x.code === "CSX3001")).toMatchObject({ kind: "retake" });
  });
});

describe("assessGraduation on the demo student", () => {
  const S = demoState();
  const a = assessGraduation(S.template, S.rows, S.defs);

  it("overall: gaps — 54 cr still required, 12 cr planned", () => {
    expect(a.status).toBe("gaps");
    expect(a.earned).toBe(78);
    expect(a.totalRemaining).toBe(54);
    expect(a.plannedTotal).toBe(12);
  });

  it("per-group gaps match the checklist math", () => {
    expect(groupOf(a, "ge")).toMatchObject({ satisfied: true, earned: 33, remaining: 0 });
    expect(groupOf(a, "basic")).toMatchObject({ satisfied: false, earned: 21, remaining: 6, planned: 3, onTrack: false });
    expect(groupOf(a, "basic").outstanding.map(r => r.code)).toEqual(["CSX2009"]);
    expect(groupOf(a, "majorreq")).toMatchObject({ satisfied: false, earned: 9, remaining: 24, planned: 3, onTrack: false });
    expect(groupOf(a, "majorreq").outstanding).toHaveLength(7);
    expect(groupOf(a, "concelec")).toMatchObject({ satisfied: false, earned: 6, remaining: 9, planned: 3, openPool: 8 });
    expect(groupOf(a, "otherelec")).toMatchObject({ satisfied: false, earned: 6, remaining: 9, unfilledSlotCr: 9 });
    expect(groupOf(a, "otherelec").unfilledSlots).toHaveLength(3);
    expect(groupOf(a, "free")).toMatchObject({ satisfied: false, earned: 3, remaining: 6 });
    expect(groupOf(a, "free").unfilledSlots).toHaveLength(1);
  });

  it("action list: 8 outstanding courses, no retakes, pool + slot reminders", () => {
    const kinds = a.actions.map(x => x.kind);
    expect(kinds.filter(k => k === "take")).toHaveLength(8);
    expect(kinds.filter(k => k === "retake" || k === "reenter")).toHaveLength(0);
    expect(kinds.filter(k => k === "pool")).toHaveLength(1);
    expect(kinds.filter(k => k === "slots")).toHaveLength(2);
    expect(a.actions.filter(x => x.kind === "take").every(x => x.text.startsWith("Complete ") && x.text.includes(" — "))).toBe(true);
  });
});

describe("planning everything switches the status to on-track", () => {
  const S = demoState();
  Object.keys(S.rows).forEach(k => { if (!S.rows[k].grade && !S.rows[k].term) S.rows[k].term = "1/2027"; });
  const a0 = assessGraduation(S.template, S.rows, S.defs);
  a0.groups.forEach(g => {
    g.outstanding.forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
    g.unfilledSlots.forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
    if (g.isPool) buildRows(S.template, S.defs)
      .filter(r => r.group === g.key && r.kind === "pool" && statusOf(S.rows[r.key]) === "none")
      .forEach(r => { S.rows[r.key] = { term: "1/2027" }; });
  });
  const a = assessGraduation(S.template, S.rows, S.defs);

  it("after scheduling every untouched course, status is on-track", () => {
    expect(a.status).toBe("on-track");
    expect(a.groups.every(g => g.satisfied || g.onTrack)).toBe(true);
    expect(a.groups.filter(g => !g.satisfied).every(g => g.planned >= g.remaining)).toBe(true);
  });
});

describe("passing everything makes the student eligible", () => {
  const S = demoState();
  buildRows(S.template, S.defs).forEach(r => {
    if (statusOf(S.rows[r.key]) !== "done" && statusOf(S.rows[r.key]) !== "tr") S.rows[r.key] = { grade: "A" };
  });
  const a = assessGraduation(S.template, S.rows, S.defs);

  it("status is eligible with every group satisfied and no actions", () => {
    expect(a.status).toBe("eligible");
    expect(a.groups.every(g => g.satisfied)).toBe(true);
    expect(a.actions).toHaveLength(0);
    expect(a.totalRemaining).toBe(0);
  });
});

describe("failed and withdrawn courses stay on the eligibility debt", () => {
  it("an F in a passed course creates a retake action and reopens the gap", () => {
    const S = demoState();
    S.rows["basic:CSX2001"] = { grade: "F" };
    const a = assessGraduation(S.template, S.rows, S.defs);
    expect(groupOf(a, "basic").remaining).toBe(9);
    expect(groupOf(a, "basic").retakes.map(r => r.code)).toContain("CSX2001");
    expect(a.actions.some(x => x.kind === "retake" && x.text.startsWith("Retake CSX2001"))).toBe(true);
  });

  it("a W creates a re-complete action (kind reenter)", () => {
    const S = demoState();
    S.rows["majorreq:CSX3003"] = { grade: "W" };
    const a = assessGraduation(S.template, S.rows, S.defs);
    expect(a.actions.some(x => x.kind === "reenter" && x.text.startsWith("Re-complete CSX3003"))).toBe(true);
    expect(groupOf(a, "majorreq").remaining).toBe(27);
  });

  it("an F in a pool course still counts as a retakeable open option, not a dead end", () => {
    const S = demoState();
    S.rows["concelec:pool:CSX4202"] = { grade: "F" };
    const a = assessGraduation(S.template, S.rows, S.defs);
    const g = groupOf(a, "concelec");
    expect(g.retakes).toHaveLength(0);        // pool failures roll into the pool reminder
    expect(g.openPool).toBe(8);               // 8 remaining options incl. the failed one
    expect(g.remaining).toBe(9);
  });
});

describe("over-earning a group never blocks eligibility", () => {
  it("extra passed custom credits keep the group satisfied", () => {
    const S = demoState();
    S.defs["c-extra"] = { group: "ge", code: "GE9999", name: "Extra GE", credits: 3, custom: true };
    S.rows["c-extra"] = { grade: "A" };
    const a = assessGraduation(S.template, S.rows, S.defs);
    expect(groupOf(a, "ge").earned).toBe(36);
    expect(groupOf(a, "ge").satisfied).toBe(true);
    expect(a.earned).toBe(81);
    expect(a.status).toBe("gaps"); // other groups still open
  });
});
