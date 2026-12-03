/* Fictional demo student — loaded on demand from the Data tab.
 * All data here is invented; it exists so first-time visitors can see the
 * tool filled in without entering their own grades. Expected numbers
 * (asserted by tests): 78/132 credits earned, GPA 3.15 (66 graded credits,
 * 207.75 quality points — 12 TR credits earn degrees, not GPA).
 */
export const DEMO = {
  template: "ids", name: "Demo Student", target: 2, cap: 18,
  rows: {
    "ge:BG1001": { grade: "TR", term: "1/2023" }, "ge:BG1002": { grade: "B+", term: "1/2023" },
    "ge:BG2000": { grade: "A-", term: "2/2023" }, "ge:BG2001": { grade: "B", term: "1/2024" },
    "ge:LAW1201": { grade: "TR", term: "1/2023" }, "ge:GE2202": { grade: "A", term: "1/2023" },
    "ge:BBA1001": { grade: "TR", term: "1/2023" }, "ge:BAC1602": { grade: "TR", term: "1/2023" },
    "ge:CSX1001": { grade: "B+", term: "1/2023" },
    "ge:pool:GE1405": { grade: "A-", term: "2/2023" }, "ge:pool:GE1302": { grade: "B", term: "1/2024" },
    "basic:CSX2001": { grade: "B+", term: "1/2023" }, "basic:CSX2002": { grade: "B", term: "1/2023" },
    "basic:CSX2003": { grade: "C+", term: "2/2023" }, "basic:CSX2004": { grade: "A-", term: "2/2023" },
    "basic:CSX2005": { grade: "B+", term: "2/2023" }, "basic:CSX2006": { grade: "C", term: "1/2024" },
    "basic:CSX2007": { grade: "B-", term: "1/2024" }, "basic:CSX2008": { term: "1/2026" },
    "majorreq:CSX3001": { grade: "B", term: "1/2024" }, "majorreq:CSX3002": { grade: "B-", term: "1/2024" },
    "majorreq:CSX3003": { grade: "C+", term: "2/2024" }, "majorreq:CSX3004": { term: "1/2026" },
    "concelec:pool:CSX4201": { grade: "B+", term: "2/2024" }, "concelec:pool:CSX4203": { grade: "A-", term: "1/2025" },
    "otherelec:slot:1": { grade: "B", term: "1/2025" }, "otherelec:slot:2": { grade: "A-", term: "2/2024" },
    "free:slot:1": { grade: "B+", term: "1/2025" }, "free:slot:2": { term: "1/2026" },
    "c-demo1": { term: "1/2026" }
  },
  defs: {
    "otherelec:slot:1": { group: "otherelec", code: "CSX4107", name: "Web Application Development", credits: 3, custom: false },
    "otherelec:slot:2": { group: "otherelec", code: "CSX4601", name: "Selected Topic in Data Visualization", credits: 3, custom: false },
    "free:slot:1": { group: "free", code: "ITX4504", name: "Digital Marketing", credits: 3, custom: false },
    "free:slot:2": { group: "free", code: "ITX3007", name: "Software Engineering", credits: 3, custom: false },
    "c-demo1": { group: "concelec", code: "ITX4207", name: "Decision Support and Recommender Systems", credits: 3, custom: true }
  }
};
