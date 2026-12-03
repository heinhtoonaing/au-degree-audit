import { describe, it, expect } from "vitest";
import { TEMPLATES } from "../src/data/curriculum.js";
import { buildRows, statusOf, summarize, groupProgress, termSort } from "../src/engine/audit.js";
import { roundGpa } from "../src/engine/gpa.js";
import { normalize, blank } from "../src/services/storage.js";
import { DEMO } from "../src/services/demo-data.js";

const demoState = () => normalize(JSON.parse(JSON.stringify(DEMO)));

describe("curriculum templates", () => {
  it("both concentrations require 132 credits in 33/27/33/15/15/9 groups", () => {
    for (const tid of ["ids", "sed"]) {
      const t = TEMPLATES[tid];
      expect(t.total).toBe(132);
      expect(t.groups.map(g => g.req).reduce((a, b) => a + b, 0)).toBe(132);
      expect(t.groups.map(g => g.req)).toEqual([33, 27, 33, 15, 15, 9]);
    }
  });

  it("concentration pools differ: 10 IDS courses vs 9 SED courses", () => {
    expect(TEMPLATES.ids.groups.find(g => g.key === "concelec").pool.list).toHaveLength(10);
    expect(TEMPLATES.sed.groups.find(g => g.key === "concelec").pool.list).toHaveLength(9);
  });

  it("row counts: 29 fixed + GE/other pools + 8 seeded slots", () => {
    const defs = blank().defs;
    const ids = buildRows("ids", defs);
    const sed = buildRows("sed", defs);
    expect(ids.filter(r => r.kind === "fixed")).toHaveLength(29);
    expect(ids.filter(r => r.kind === "pool")).toHaveLength(39); // 29 GE + 10 IDS
    expect(ids).toHaveLength(29 + 39 + 8);
    expect(sed).toHaveLength(29 + 38 + 8); // 29 GE + 9 SED + 8 slots
  });
});

describe("statusOf", () => {
  it("derives course status from grade/term", () => {
    expect(statusOf({ grade: "TR" })).toBe("tr");
    expect(statusOf({ grade: "B-" })).toBe("done");
    expect(statusOf({ grade: "C-" })).toBe("done");
    expect(statusOf({ grade: "F" })).toBe("fail");
    expect(statusOf({ grade: "W" })).toBe("w");
    expect(statusOf({ term: "1/2026" })).toBe("plan");
    expect(statusOf({})).toBe("none");
    expect(statusOf({ grade: "", term: "   " })).toBe("none");
    expect(statusOf(undefined)).toBe("none");
  });

  it("applies the major required minimum C while keeping lower passing grades earned elsewhere", () => {
    expect(statusOf({ grade: "C" }, { minGrade: "C" })).toBe("done");
    expect(statusOf({ grade: "C-" }, { minGrade: "C" })).toBe("fail");
    expect(statusOf({ grade: "D" }, { minGrade: "C" })).toBe("fail");
    expect(statusOf({ grade: "D" })).toBe("done");
    const S = demoState();
    S.rows["majorreq:CSX3001"] = { grade: "D" };
    const c = summarize(S.template, S.rows, S.defs);
    expect(c.earned).toBe(75);
    expect(c.gcr).toBe(66);
    expect(groupProgress(S.template, S.rows, S.defs, "majorreq").earned).toBe(6);
  });
});

describe("summarize on the shipped demo student", () => {
  const S = demoState();

  it("earns 78/132 credits — including 12 transfer credits", () => {
    const c = summarize(S.template, S.rows, S.defs);
    expect(c.earned).toBe(78);
    expect(c.gcr).toBe(66);          // TR credits excluded from GPA denominator
    expect(c.earned - c.gcr).toBe(12); // 4 TR courses x 3 cr
    expect(c.qp100).toBe(20775);
    expect(c.gpa).toBeCloseTo(3.147727, 5);
    expect(roundGpa(c.gpa)).toBe(3.15);
  });

  it("per-group progress matches the demo fixture", () => {
    const gp = k => groupProgress(S.template, S.rows, S.defs, k);
    expect(gp("ge")).toEqual({ earned: 33, planned: 0 });
    expect(gp("basic")).toEqual({ earned: 21, planned: 3 });
    expect(gp("majorreq")).toEqual({ earned: 9, planned: 3 });
    expect(gp("concelec")).toEqual({ earned: 6, planned: 3 });
    expect(gp("otherelec")).toEqual({ earned: 6, planned: 0 });
    expect(gp("free")).toEqual({ earned: 3, planned: 3 });
  });

  it("an F earns no credits but still counts 0.00 in GPA", () => {
    const S2 = demoState();
    S2.rows["basic:CSX2001"] = { grade: "F" }; // was B+
    const before = summarize(S2.template, S2.rows, S2.defs);
    expect(before.earned).toBe(75);            // -3 credits
    expect(before.gcr).toBe(66);               // still attempted
    expect(before.qp100).toBe(20775 - 975);    // B+ (325*3) removed
    expect(before.gpa).toBeCloseTo(19800 / 6600, 6);
  });

  it("a W removes the course from both credits and GPA", () => {
    const S2 = demoState();
    S2.rows["basic:CSX2001"] = { grade: "W" };
    const c = summarize(S2.template, S2.rows, S2.defs);
    expect(c.earned).toBe(75);
    expect(c.gcr).toBe(63);
    expect(c.qp100).toBe(20775 - 975);
  });
});

describe("termSort", () => {
  it("orders AU terms chronologically, unparseable labels last", () => {
    const sorted = ["2/2024", "S/2023", "1/2024", "2/2023", "1/2023"].sort(termSort);
    expect(sorted).toEqual(["1/2023", "2/2023", "1/2024", "2/2024", "S/2023"]);
  });
});

describe("template switching keeps grades keyed to courses", () => {
  it("IDS grade is preserved in state and absent from the SED row list", () => {
    const S = demoState();
    expect((S.rows["concelec:pool:CSX4201"] || {}).grade).toBe("B+");
    const sedRows = buildRows("sed", S.defs).map(r => r.key);
    expect(sedRows).not.toContain("concelec:pool:CSX4201");
    // ...and a custom concelec course survives the switch
    expect(buildRows("sed", S.defs).some(r => r.key === "c-demo1")).toBe(true);
  });
});
