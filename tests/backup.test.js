import { describe, it, expect } from "vitest";
import { exportBackup, sanitizeBackup } from "../src/services/backup.js";
import { normalize, blank } from "../src/services/storage.js";
import { DEMO } from "../src/services/demo-data.js";

const demoState = () => normalize(JSON.parse(JSON.stringify(DEMO)));

describe("export → import round trip", () => {
  it("restores rows, defs and template exactly", () => {
    const S = demoState();
    const parsed = JSON.parse(exportBackup(S));
    const res = sanitizeBackup(parsed);
    expect(res.ok).toBe(true);
    expect(res.dropped).toBe(0);
    expect(res.value.rows).toEqual(S.rows);
    expect(res.value.defs).toEqual(S.defs);
    expect(res.value.template).toBe("ids");
    expect(res.value.v).toBe(1);
    expect(parsed.exportedAt).toBeTruthy();
  });
});

describe("sanitizeBackup rejects malformed input", () => {
  it("non-objects, arrays and missing maps are rejected", () => {
    expect(sanitizeBackup("x").ok).toBe(false);
    expect(sanitizeBackup([1]).ok).toBe(false);
    expect(sanitizeBackup({}).ok).toBe(false);
    expect(sanitizeBackup({ rows: [], defs: {} }).ok).toBe(false);
    expect(sanitizeBackup({ rows: {}, defs: [] }).ok).toBe(false);
  });

  it("backups from a newer schema are rejected", () => {
    expect(sanitizeBackup({ v: 99, rows: {}, defs: {} }).ok).toBe(false);
  });
});

describe("sanitizeBackup neutralizes hostile or broken records", () => {
  it("drops entries whose keys are not safe identifiers (attribute/selector injection)", () => {
    const res = sanitizeBackup({ rows: { "evil\"><img src=x onerror=alert(1)>": { grade: "A" }, "ge:BG1001": { grade: "B" } }, defs: {} });
    expect(res.ok).toBe(true);
    expect(res.value.rows["ge:BG1001"].grade).toBe("B");
    expect(res.value.rows).not.toHaveProperty("evil\"><img src=x onerror=alert(1)>");
    expect(res.dropped).toBe(1);
  });

  it("drops unknown grades but keeps the term", () => {
    const res = sanitizeBackup({ rows: { "ge:BG1001": { grade: "Z+", term: "1/2023" } }, defs: {} });
    expect(res.value.rows["ge:BG1001"].grade).toBeUndefined();
    expect(res.value.rows["ge:BG1001"].term).toBe("1/2023");
  });

  it("drops defs with unknown groups and clamps credits", () => {
    const res = sanitizeBackup({ rows: {}, defs: {
      "c-1": { group: "nope", code: "X" },
      "c-2": { group: "free", code: "ITX9000", name: "Padding", credits: 99 }
    } });
    expect(res.ok).toBe(true);
    expect(res.value.defs["c-1"]).toBeUndefined();
    expect(res.value.defs["c-2"].credits).toBe(30);
    expect(res.dropped).toBe(1);
  });

  it("clamps oversized strings and out-of-range settings", () => {
    const res = sanitizeBackup({ rows: {}, defs: {}, name: "a".repeat(500), target: 7, cap: 0, template: "bogus" });
    expect(res.value.name).toHaveLength(80);
    expect(res.value.target).toBe(4);
    expect(res.value.cap).toBe(18);
    expect(res.value.template).toBe("ids");
  });

  it("ignores unexpected extra fields on records", () => {
    const res = sanitizeBackup({ rows: { "ge:BG1001": { grade: "A", hack: "<script>" } }, defs: {} });
    expect(res.value.rows["ge:BG1001"]).toEqual({ grade: "A" });
  });
});

describe("storage.normalize", () => {
  it("fills defaults for an empty state and seeds elective slots", () => {
    const s = normalize({});
    expect(s.template).toBe("ids");
    expect(s.v).toBe(1);
    expect(Object.keys(s.defs)).toEqual(expect.arrayContaining(["otherelec:slot:1", "otherelec:slot:5", "free:slot:3"]));
    expect(s.defs["free:slot:3"]).toEqual({ group: "free", code: "", name: "", credits: 3, custom: false });
  });

  it("blank() starts clean and seedSlots never overwrites filled slots", () => {
    const s = blank();
    s.defs["free:slot:1"] = { group: "free", code: "ITX4504", name: "Digital Marketing", credits: 3, custom: false };
    const s2 = normalize(JSON.parse(JSON.stringify(s)));
    expect(s2.defs["free:slot:1"].code).toBe("ITX4504");
    expect(s2.defs["free:slot:2"]).toEqual({ group: "free", code: "", name: "", credits: 3, custom: false });
  });

  it("drops non-object row entries", () => {
    const s = normalize({ rows: { "ge:BG1001": "A", "ge:BG1002": { grade: "B" } }, defs: {} });
    expect(s.rows).toEqual({ "ge:BG1002": { grade: "B" } });
  });
});
