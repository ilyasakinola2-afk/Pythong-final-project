export const subjects = [
  {id: "9709", name: "Mathematics", short: "Maths", color: "mint",
    source: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-mathematics-9709/"},
  {id: "9231", name: "Further Mathematics", short: "Further Maths", color: "lavender",
    source: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-mathematics-further-9231/"},
  {id: "9702", name: "Physics", short: "Physics", color: "gold",
    source: "https://www.cambridgeinternational.org/programmes-and-qualifications/cambridge-international-as-and-a-level-physics-9702/"}
];

const catalog = {
  "9709": [
    ["Paper 1 · Pure Mathematics 1", 1, "Quadratic equations and graphs|Functions| Coordinate geometry|Radians and circular measure|Trigonometry|Sequences and series|Differentiation|Integration"],
    ["Paper 2 · Pure Mathematics 2", 2, "Algebra|Logarithms and exponentials|Trigonometry|Differentiation|Integration|Numerical root finding"],
    ["Paper 3 · Pure Mathematics 3", 3, "Algebra|Logarithms and exponentials|Trigonometry|Differentiation|Integration|Numerical root finding|Vectors|Differential equations|Complex numbers"],
    ["Paper 4 · Mechanics", 4, "Forces in equilibrium|Straight-line motion|Linear momentum|Newton’s laws|Work, energy and power"],
    ["Paper 5 · Probability & Statistics 1", 5, "Displaying and summarising data|Permutations and combinations|Probability|Discrete random variables|Normal distribution"],
    ["Paper 6 · Probability & Statistics 2", 6, "Poisson distribution|Linear combinations of random variables|Continuous random variables|Sampling and estimation|Hypothesis testing"]
  ],
  "9231": [
    ["Paper 1 · Further Pure Mathematics 1", 1, "Polynomial roots|Rational graphs|Summing series|Matrices|Polar coordinates|Vectors|Induction proofs"],
    ["Paper 2 · Further Pure Mathematics 2", 2, "Hyperbolic functions|Matrices|Differentiation|Integration|Complex numbers|Differential equations"],
    ["Paper 3 · Further Mechanics", 3, "Projectile motion|Rigid-body equilibrium|Circular motion|Hooke’s law|Straight-line motion with a variable force|Momentum"],
    ["Paper 4 · Further Probability & Statistics", 4, "Continuous random variables|Normal and t inference|Chi-squared tests|Nonparametric tests|Probability generating functions"]
  ],
  "9702": [
    ["AS theory · Papers 1 and 2", "as", "Units, quantities and uncertainties|Kinematics|Dynamics|Forces, density and pressure|Work, energy and power|Deformation of solids|Waves|Superposition|Electricity|Direct-current circuits|Particle physics"],
    ["A Level theory · Paper 4", "a", "Circular motion|Gravitational fields|Temperature|Ideal gases|Thermodynamics|Oscillations|Electric fields|Capacitance|Magnetic fields|Alternating current|Quantum physics|Nuclear physics|Medical physics|Astronomy and cosmology"],
    ["AS practical · Paper 3", "p3", "Apparatus, measurements and observations|Tables, observations and graphs|Analysis, conclusions and evaluation"],
    ["A Level practical · Paper 5", "p5", "Planning an investigation|Analysing data and evaluating an investigation"]
  ]
};

export const mastery = [
  ["unseen", "Unseen", "No evidence recorded"],
  ["learning", "Learning", "Can follow an explanation or worked example"],
  ["guided", "Guided practice", "Can solve a familiar question with prompts"],
  ["independent", "Independent", "Can solve unfamiliar questions and explain the method"],
  ["retained", "Retained", "Repeated independent success after a delay"]
];
export const subjectName = id => subjects.find(s => s.id === id)?.name ?? id;
export const collections = ["topics", "sessions", "mistakes", "assessments", "projects", "engineering", "admissions", "tasks", "rules", "reviews", "goals", "notes"];
export const tracks = ["Python", "C++", "Arduino", "Robotics", "Engineering"];
export const activities = ["Academic study", "Python", "C++", "Arduino", "Robotics", "Engineering", "Admissions", "SAT", "IELTS", "Basketball", "Recovery", "French", "Speedcubing", "Chess", "Personal"];
export const noteFolders = ["Academics/Concepts", "Academics/Derivations", "Academics/Worked examples", "Academics/Mistakes", "Programming/Concepts", "Programming/Snippets", "Engineering/Research", "Engineering/Projects", "Admissions/Scholarships"];
export const noteTemplates = {
  "Concept": "## Idea\n\n## When it applies\n\n## Example\n\n## Retrieval prompt\n",
  "Derivation": "## Given and assumptions\n\n## Derivation\n\n## Check the result\n",
  "Worked example": "## Problem\n\n## Method and solution\n\n## Common pitfall\n",
  "Code snippet": "## Purpose\n\n## Code\n\n~~~\n\n~~~\n\n## Usage and limitations\n",
  "Mistake": "## What happened\n\n## Root cause\n\n## Correct method\n\n## Retest evidence\n",
  "Experiment": "## Question and setup\n\n## Method\n\n## Measurements\n\n## Result and next step\n",
  "Scholarship": "## Eligibility\n\n## Funding and cost\n\n## Deadline and source\n\n## Documents and next action\n"
};

export function seedTopics() {
  return Object.entries(catalog).flatMap(([subject, groups]) =>
    groups.flatMap(([group, paper, names]) => names.split("|").map((title, i) => {
      const code = subject !== "9702" ? paper + "." + (i + 1) :
        paper === "as" ? String(i + 1) : paper === "a" ? String(i + 12) : paper.toUpperCase() + "." + (i + 1);
      return {id: subject + "-" + code, subject, group, paper: String(paper), code, title: title.trim(),
        mastery: "unseen", completed: false, stage: 0, due: "", evidence: "", changedAt: "", history: []};
    })));
}

export function initialState() {
  return {version: 1, settings: {theme: "dark", route: "all"},
    ...Object.fromEntries(collections.map(key => [key, []])), topics: seedTopics()};
}

export function fictionalState(day, shift) {
  const s = initialState();
  const date = n => shift(day, n);
  s.settings.route = "mechanics";
  const examples = {
    "9709-1.1": ["retained", 8], "9709-1.2": ["independent", 3], "9709-1.3": ["guided", 0],
    "9709-1.4": ["learning", -1], "9231-1.1": ["independent", 2], "9231-1.3": ["guided", -2],
    "9231-1.4": ["learning", 0], "9702-2": ["retained", 10], "9702-3": ["independent", 2],
    "9702-7": ["guided", 0], "9702-9": ["learning", -1]
  };
  for (const t of s.topics) {
    if (!examples[t.id]) continue;
    const [level, offset] = examples[t.id];
    Object.assign(t, {mastery: level, completed: level !== "learning", due: date(offset),
      stage: level === "retained" ? 3 : 1, changedAt: date(-7), evidence: "Fictional practice evidence for the demo.",
      history: [{date: date(-22), mastery: "learning"}, {date: date(-14), mastery: "guided"}, {date: date(-7), mastery: level}]});
  }
  s.tasks = [
    {id: "demo-task-1", title: "Physics · wave superposition", category: "Academic study", date: day, time: "16:00", minutes: 45, priority: "High", notes: "Try a mixed set and log the question results.", deadline: "", done: false},
    {id: "demo-task-2", title: "Check motor calibration", category: "Robotics", date: day, time: "17:10", minutes: 30, priority: "Normal", notes: "", deadline: "", done: false},
    {id: "demo-task-3", title: "Basketball drills and cooldown", category: "Basketball", date: day, time: "18:15", minutes: 60, priority: "Normal", notes: "", deadline: "", done: false},
    {id: "demo-task-4", title: "Gather portfolio photos", category: "Admissions", date: date(2), time: "", minutes: 30, priority: "High", notes: "", deadline: date(4), done: false}
  ];
  s.rules = [{id: "demo-rule", title: "French conversation practice", category: "French", start: day, end: "", weekdays: [2,4], time: "19:00", minutes: 25, priority: "Normal", notes: "", exceptions: {}}];
  s.sessions = [
    ["9709-1.2", 0, 45, 8, 10], ["9702-7", -4, 45, 5, 9], ["9231-1.3", -5, 35, 4, 7],
    ["9709-1.1", -7, 45, 11, 12], ["9702-2", -12, 40, 10, 12], ["9709-1.1", -19, 45, 5, 10]
  ].map(([topic, since, minutes, correct, attempted], i) => ({id: "demo-session-" + i, topic,
    date: date(since), minutes, correct, attempted, kind: "Practice", notes: ""}));
  s.mistakes = [
    {id: "demo-m1", topic: "9702-7", title: "Phase difference sign", category: "Concept", status: "Retesting", count: 2, date: date(-4), retest: day, notes: "Sketch both waves before writing the phase relation.", evidence: ""},
    {id: "demo-m2", topic: "9709-1.1", title: "Dropped a negative root", category: "Checking", status: "Resolved", count: 2, date: date(-12), retest: date(-7), notes: "Substitute both candidates.", evidence: "Correct on two delayed mixed questions."}
  ];
  s.assessments = [{id: "demo-test", title: "Practice Paper 1", subject: "9709", paper: "Paper 1", kind: "Past paper", date: date(-6), score: 51, max: 75, grade: "", notes: "Fictional result."}];
  s.projects = [{id: "demo-project", title: "Line-following robot", track: "Robotics", status: "In progress", date: date(22), url: "", notes: "Compare sensor placement and turn response on a taped course."}];
  s.engineering = [
    {id: "demo-eng-1", title: "Validate infrared sensor readings", project: "demo-project", track: "Arduino", kind: "Milestone", status: "Done", date: date(-5), finished: date(-5), deps: [], url: "", notes: "Record readings on light and dark surfaces."},
    {id: "demo-eng-2", title: "Tune turning response", project: "demo-project", track: "Robotics", kind: "Milestone", status: "In progress", date: date(5), finished: "", deps: ["demo-eng-1"], url: "", notes: "Compare three gain settings."},
    {id: "demo-eng-3", title: "Practise input validation with unit tests", project: "", track: "Python", kind: "Exercise", status: "Planned", date: date(8), finished: "", deps: [], url: "", notes: ""}
  ];
  s.admissions = [
    {id: "demo-a1", title: "Engineering application checklist", institution: "Example Institute of Technology", kind: "University", status: "Researching", deadline: date(28), certainty: "Estimated", currency: "USD", cost: "", eligibility: "", documents: "Transcript\nPortfolio summary", contact: "", url: "", notes: "Fictional institution and deadline."},
    {id: "demo-a2", title: "Foundations scholarship", institution: "Example Scholarship Trust", kind: "Scholarship", status: "In progress", deadline: date(13), certainty: "Confirmed", currency: "USD", cost: 250, eligibility: "Fictional eligibility for this demonstration.", documents: "Personal statement", contact: "", url: "", notes: "Fictional, including the confirmation status."},
    {id: "demo-a3", title: "SAT reading practice", institution: "", kind: "SAT", status: "In progress", deadline: date(6), certainty: "Estimated", currency: "", cost: "", eligibility: "", documents: "", contact: "", url: "", notes: "Review the inference items missed in the last set."}
  ];
  s.notes = [
    {id: "demo-note", title: "Checking a quadratic solution", folder: "Academics/Worked examples", tags: "maths, algebra", body: "## Check\n\nSubstitute each candidate into the original equation.\n\n## Retrieval prompt\n\nWhen can rearranging introduce extraneous solutions?", updated: day}
  ];
  s.goals = [{id: "demo-goal", title: "Draft an engineering portfolio", category: "Admissions", date: date(90), status: "In progress", notes: "Keep photos and test evidence for two projects."}];
  s.reviews = [{id: "demo-review", date: date(-7), wins: "Explained sensor calibration without notes.", friction: "Packed two difficult sessions too close together.", next: "Separate practice sessions with a break."}];
  return s;
}
