import { describe, it, expect } from "vitest";
import { esc, gradeOptions, rowHTML } from "../src/components/ui.js";
import { fmtGpa } from "../src/engine/gpa.js";

describe("esc — every user-controlled string must pass through this", () => {
  it("escapes markup, quotes and ampersands", () => {
    expect(esc('<img src=x onerror=alert(1)>')).toBe("&lt;img src=x onerror=alert(1)&gt;");
    expect(esc('"')).toBe("&quot;");
    expect(esc("'")).toBe("&#39;");
    expect(esc("a&b")).toBe("a&amp;b");
    expect(esc(null)).toBe("");
    expect(esc(42)).toBe("42");
  });
});

describe("gradeOptions", () => {
  it("marks the selected grade and offers the full list", () => {
    const html = gradeOptions("A-");
    expect(html).toContain('<option value="A-" selected>');
    expect(html).toContain('<option value="TR">TR</option>');
    expect(html).toContain('<option value="">— grade —</option>');
  });
});

describe("rowHTML", () => {
  it("renders a fixed row with code, title, credits and controls", () => {
    const html = rowHTML({ key: "majorreq:CSX3006", group: "majorreq", code: "CSX3006", name: "Database Systems", credits: 3, kind: "fixed" }, { "majorreq:CSX3006": { grade: "B-" } });
    expect(html).toContain('data-k="majorreq:CSX3006"');
    expect(html).toContain("Database Systems");
    expect(html).toContain('<option value="B-" selected>');
    expect(html).toContain('class="dot done"');
  });

  it("renders a failed course with the fail dot and no earned credit assumptions", () => {
    const html = rowHTML({ key: "basic:CSX2001", group: "basic", code: "CSX2001", name: "Intro", credits: 3, kind: "fixed" }, { "basic:CSX2001": { grade: "F" } });
    expect(html).toContain('class="dot fail"');
  });

  it("renders custom rows with editable fields and a remove button", () => {
    const html = rowHTML({ key: "c-abc", group: "free", code: "ITX1", name: "My Course", credits: 3, kind: "custom" }, {});
    expect(html).toContain('data-rm="c-abc"');
    expect(html).toContain('data-d="code"');
    expect(html).toContain('placeholder="Course title"');
  });

  it("escapes user-entered slot content", () => {
    const html = rowHTML({ key: "c-abc", group: "free", code: "<x>", name: "<script>alert(1)</script>", credits: 3, kind: "custom" }, {});
    expect(html).not.toContain("<script>alert");
    expect(html).toContain("&lt;script&gt;");
  });
});

describe("fmtGpa (re-exported check via ui consumers)", () => {
  it("formats as expected", () => {
    expect(fmtGpa(2.78)).toBe("2.78");
    expect(fmtGpa(null)).toBe("—");
  });
});
