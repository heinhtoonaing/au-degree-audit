/* Curriculum data — generated from the official BSCS 2019 graduation checklist
 * (v1.2, Sep 2025) for both concentrations. Cross-checked automatically against
 * the source workbook (see README "Testing & verification").
 *
 * Template shape: groups of requirements; each group has
 *   fixed  — courses every student must take (3 credits each)
 *   pool   — choose `pool.need` credits from `pool.list`
 *   slots  — N fillable course rows (code/name/credits editable by the student)
 */

export const GE_FIXED = [
  ["BG1001", "English I"], ["BG1002", "English II"], ["BG2000", "English III"], ["BG2001", "English IV"],
  ["LAW1201", "Business Laws for Entrepreneurs"], ["GE2202", "Ethics"], ["BBA1001", "Business Exploration"],
  ["BAC1602", "Fundamentals of Financial Accounting I"], ["CSX1001", "Basic Mathematics and Statistics"]
];

export const GE_POOL = [
  ["BBA2001", "Human Behavior"], ["BEC2200", "Introduction to Economics"], ["GE1102", "Introduction to Philosophy"],
  ["GE1103", "Historical Perspectives on Thailand"], ["GE1203", "Society, Politics and Economics"], ["GE1205", "ASEAN Ways"],
  ["GE1206", "Philosophy of Sufficiency Economy"], ["GE1207", "Fundamental Psychology"], ["GE1302", "Ecology and Sustainability"],
  ["GE1403", "Communication in Thai"], ["GE1405", "Thai Language and Culture"], ["GE1406", "Burmese Language"],
  ["GE1407", "Russian Language"], ["GE2102", "Human Heritage and Globalization"], ["GE2103", "Art of Reasoning"],
  ["GE2104", "Thai Buddhism"], ["GE2105", "Introduction to World Religion"], ["GE2106", "Logical Thinking and Application"],
  ["GE2107", "Applied Philosophy in Social Sciences and Humanities"], ["GE2203", "Art of Living"],
  ["GE2205", "Communication and Multicultural Society"], ["GE2206", "Personality Development"],
  ["GE2207", "Sport, Health and Wellness Development"], ["GE2208", "Thai Politics and Government"],
  ["GE2301", "Lifestyles in Dynamic World"], ["GE2302", "Climate Change and Human Life"],
  ["GE2303", "Building Brilliant Brain"], ["GE3401", "Public Speaking in Thai"], ["MA1200", "Mathematics for Business"]
];

export const BASIC = [
  ["CSX2001", "Introduction to Information Technology"], ["CSX2002", "Calculus"], ["CSX2003", "Principles of Statistics"],
  ["CSX2004", "UI/UX Design and Prototyping"], ["CSX2005", "Design Thinking"],
  ["CSX2006", "Mathematics and Statistics for Data Science"], ["CSX2007", "Data Science"],
  ["CSX2008", "Mathematics Foundation for Computer Science"], ["CSX2009", "Cloud Computing"]
];

export const MAJOR_REQ = [
  ["CSX3001", "Fundamentals of Computer Programming"], ["CSX3002", "Object-Oriented Concepts and Programming"],
  ["CSX3003", "Data Structure and Algorithms"], ["CSX3004", "Programming Languages"], ["CSX3005", "Computer Networks"],
  ["CSX3006", "Database Systems"], ["CSX3007", "Computer Architecture"], ["CSX3008", "Operating Systems"],
  ["CSX3009", "Algorithm Design"], ["CSX3010", "Senior Project I"], ["CSX3011", "Senior Project II"]
];

/** Group 1B — Informatics and Data Science */
export const ELEC_IDS = [
  ["CSX4201", "Artificial Intelligence Concepts"], ["CSX4202", "Data Mining"], ["CSX4203", "Machine Learning"],
  ["CSX4204", "Biometrics"], ["CSX4205", "Big Data Analytics"], ["CSX4206", "Data Warehousing and Business Intelligence"],
  ["CSX4207", "Decision Support and Recommender Systems"], ["CSX4208", "Deep Learning"],
  ["CSX4209", "Intelligent System Development"], ["CSX4210", "Natural Language Processing and Social Interactions"]
];

/** Group 1A — Software Engineering and Development */
export const ELEC_SED = [
  ["CSX4101", "Information System Analysis and Design"], ["CSX4102", "Software Engineering"],
  ["CSX4103", "Requirement Engineering"], ["CSX4104", "Software Testing"], ["CSX4105", "IT Project Management"],
  ["CSX4106", "Enterprise Architecture"], ["CSX4107", "Web Application Development"],
  ["CSX4108", "iOS Application Development"], ["CSX4109", "Android Application Development"]
];

export const GROUP_KEYS = ["ge", "basic", "majorreq", "concelec", "otherelec", "free"];
export const SLOT_GROUPS = { otherelec: 5, free: 3 };

export const CURRICULUM_META = {
  curriculumYear: "2019",
  checklistVersion: "v1.2 (Sep 2025)",
  source: "BSCS Graduation Checklist, Assumption University"
};

function groupsFor(conc) {
  const isIDS = conc === "ids";
  return [
    { key: "ge", name: "A. General Education", req: 33, fixed: GE_FIXED,
      pool: { need: 6, list: GE_POOL },
      note: "9 fixed courses + 6 credits (usually 2 courses) chosen from the university GE pool." },
    { key: "basic", name: "B. Specialized — Basic Courses", req: 27, fixed: BASIC,
      note: "All 9 courses are required." },
    { key: "majorreq", name: "Major Required Courses", req: 33, fixed: MAJOR_REQ, minGrade: "C",
      note: "All 11 courses are required, including Senior Project I & II. Each requires at least a C." },
    { key: "concelec", name: "Major Electives — Group " + (isIDS ? "1B (Informatics and Data Science)" : "1A (Software Engineering and Development)"),
      req: 15, fixed: [], pool: { need: 15, list: isIDS ? ELEC_IDS : ELEC_SED },
      note: "15 credits (usually 5 courses) from your concentration group. Took one under a different code? Add it below." },
    { key: "otherelec", name: "Other Major Elective Courses", req: 15, fixed: [], slots: 5,
      note: "15 credits of major electives outside the concentration group — fill the slots with your courses." },
    { key: "free", name: "C. Free Elective Courses", req: 9, fixed: [], slots: 3,
      note: "9 credits of anything that counts toward the degree." }
  ];
}

export const TEMPLATES = {
  ids: { id: "ids", label: "Informatics & Data Science", total: 132, groups: groupsFor("ids") },
  sed: { id: "sed", label: "Software Engineering & Development", total: 132, groups: groupsFor("sed") }
};
