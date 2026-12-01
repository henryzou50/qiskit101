// Build slides/qiskit_101.pptx (the Qiskit 101 part of the session).
//
//   python scripts/export_slide_images.py      # 1) regenerate figures from notebook 01's code
//   npm install pptxgenjs@3.12.0               # 2) once, anywhere on your NODE_PATH
//   node scripts/build_slides.js               # 3) writes slides/qiskit_101.pptx
//
// Optional: set APPLY_THEME_JS to a theme-writer module exposing applyTheme(file, THEME)
// to write the palette below into the deck's theme part (the committed deck has it applied).

const path = require("path");
const pptxgen = require("pptxgenjs");

const ROOT = path.resolve(__dirname, "..");
const IMG = (f) => path.join(ROOT, "slides", "images", f);
const OUT = process.env.SLIDES_OUT || path.join(ROOT, "slides", "qiskit_101.pptx");
const STATS = require(path.join(ROOT, "slides", "images", "stats.json")); // written by export_slide_images.py

// Image aspect ratios (width / height), from scripts/export_slide_images.py output
const AR = {
  "bloch_plus.png": 0.943, "bloch_zero.png": 0.943, "circuit_bell.png": 1.972,
  "circuit_ghz.png": 1.979, "circuit_ghz_isa.png": 3.368, "circuit_h.png": 1.966,
  "circuit_x.png": 1.966, "estimator_bell.png": 1.477, "hist_bell.png": 1.458,
  "hist_ghz_noisy.png": 1.923, "hist_h.png": 1.358, "hist_x.png": 1.192,
  "shot_noise.png": 1.615, "qr_repo.png": 1.0,
};

const THEME = {
  name: "Qiskit 101 MRS",
  headFontFace: "Cambria",
  bodyFontFace: "Calibri",
  colors: {
    dk1: "1E1B2E", lt1: "FFFFFF", dk2: "231B5C", lt2: "F2F1FA",
    accent1: "4B3FB5", accent2: "00A39A", accent3: "E0A100", accent4: "9A97A8",
    accent5: "7A6FE0", accent6: "C0392B", hlink: "4B3FB5", folHlink: "6D2E46",
  },
};
const HEX = THEME.colors;
const MONO = "Consolas";

const pres = new pptxgen();
pres.layout = "LAYOUT_16x9"; // 10 x 5.625 in
pres.title = "Qiskit 101";
pres.author = "MRS Fall 2026 hands-on session";
pres.theme = { headFontFace: THEME.headFontFace, bodyFontFace: THEME.bodyFontFace };
const C = pres.SchemeColor;

// ---------------------------------------------------------------- layouts
pres.defineSlideMaster({
  title: "DARK_TITLE",
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.6, y: 1.35, w: 8.8, h: 1.2,
      fontFace: THEME.headFontFace, fontSize: 48, bold: true, color: C.background1, valign: "bottom", margin: 0 },
      text: "" } },
    { placeholder: { options: { name: "body", type: "body", x: 0.6, y: 2.7, w: 8.8, h: 2.2,
      fontFace: THEME.bodyFontFace, fontSize: 18, color: C.background2, valign: "top", margin: 0 },
      text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "DARK_CLOSING",
  background: { color: HEX.dk2 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.35, w: 9.0, h: 0.85,
      fontFace: THEME.headFontFace, fontSize: 40, bold: true, color: C.background1, valign: "middle", margin: 0 },
      text: "" } },
  ],
});
pres.defineSlideMaster({
  title: "CONTENT",
  background: { color: HEX.lt1 },
  objects: [
    { placeholder: { options: { name: "title", type: "title", x: 0.5, y: 0.28, w: 9.0, h: 0.75,
      fontFace: THEME.headFontFace, fontSize: 30, bold: true, color: C.text2, valign: "middle", margin: 0 },
      text: "" } },
    { text: { text: "Qiskit 101 · MRS Fall 2026", options: { x: 0.5, y: 5.25, w: 4, h: 0.25,
      fontFace: THEME.bodyFontFace, fontSize: 10, color: C.accent4, margin: 0 } } },
  ],
  slideNumber: { x: 8.9, y: 5.2, w: 0.6, h: 0.3, fontFace: THEME.bodyFontFace, fontSize: 10, color: C.accent4, align: "right" },
});

// ---------------------------------------------------------------- helpers
let objCount = 0;
const nm = (s) => `${s}_${++objCount}`;

function contentSlide(title, section) {
  const s = pres.addSlide({ masterName: "CONTENT", sectionTitle: section });
  s.addText(title, { placeholder: "title" });
  return s;
}

// Place an image inside a box, preserving aspect ratio; align: "c" | "l" | "t"
function img(slide, file, box, align = "c", alt = "") {
  const ar = AR[file];
  let w = box.w, h = box.w / ar;
  if (h > box.h) { h = box.h; w = box.h * ar; }
  let x = box.x + (box.w - w) / 2, y = box.y + (box.h - h) / 2;
  if (align === "l") x = box.x;
  if (align === "t") y = box.y;
  slide.addImage({ path: IMG(file), x, y, w, h, altText: alt || file, objectName: nm("img") });
  return { x, y, w, h };
}

// Calibri/Cambria/Consolas lack these glyphs; render them in Cambria Math instead of relying on fallback.
const MATH_CHARS = /([⟨⟩∝]+)/;
function mathify(runs) {
  const arr = typeof runs === "string" ? [{ text: runs, options: {} }] : runs;
  const out = [];
  for (const r of arr) {
    const parts = r.text.split(MATH_CHARS).filter((p) => p.length);
    if (parts.length <= 1 && !MATH_CHARS.test(r.text)) { out.push(r); continue; }
    parts.forEach((p, i) => {
      const o = { ...(r.options || {}) };
      if (i < parts.length - 1) delete o.breakLine;
      if (i > 0) delete o.bullet;
      if (MATH_CHARS.test(p)) o.fontFace = "Cambria Math";
      out.push({ text: p, options: o });
    });
  }
  return out;
}

// Numbered-circle motif
function badge(slide, n, x, y, d = 0.42, fill = C.accent1) {
  slide.addShape(pres.shapes.OVAL, { x, y, w: d, h: d, fill: { color: fill }, line: { type: "none" }, objectName: nm("badge") });
  slide.addText(String(n), { x, y, w: d, h: d, align: "center", valign: "middle", fontSize: 16, bold: true,
    color: C.background1, margin: 0, isTextBox: true, objectName: nm("badgeText") });
}

function card(slide, x, y, w, h, fill = C.background2) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.12, fill: { color: fill },
    line: { type: "none" }, objectName: nm("card") });
}

function codeBox(slide, code, x, y, w, h, fontSize = 13) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y, w, h, rectRadius: 0.08, fill: { color: C.text1 },
    line: { type: "none" }, objectName: nm("codeBg") });
  slide.addText(code, { x: x + 0.15, y: y + 0.1, w: w - 0.3, h: h - 0.2, fontFace: MONO, fontSize,
    color: C.background1, valign: "top", margin: 0, isTextBox: true, objectName: nm("code") });
}

function text(slide, runs, opts) {
  slide.addText(mathify(runs), { margin: 0, isTextBox: true, valign: "top", fontSize: 16, color: C.text1,
    objectName: nm("text"), ...opts });
}

function takeaway(slide, msg, y = 4.55) {
  slide.addShape(pres.shapes.ROUNDED_RECTANGLE, { x: 0.5, y, w: 9.0, h: 0.55, rectRadius: 0.1,
    fill: { color: C.background2 }, line: { type: "none" }, objectName: nm("takeawayBg") });
  slide.addText(mathify(msg), { x: 0.75, y, w: 8.5, h: 0.55, fontSize: 16, color: C.text2, valign: "middle",
    margin: 0, isTextBox: true, objectName: nm("takeaway") });
}

const bullets = (items, extra = {}) =>
  items.map((t, i) => ({ text: t, options: { bullet: true, breakLine: i < items.length - 1, paraSpaceAfter: 6, ...extra } }));

// ================================================================= slides
// 1. Title
pres.addSection({ title: "Welcome" });
let s = pres.addSlide({ masterName: "DARK_TITLE", sectionTitle: "Welcome" });
s.addText("Qiskit 101", { placeholder: "title" });
s.addText([
  { text: "Your first quantum circuits", options: { fontSize: 24, bold: true, color: C.background1, breakLine: true } },
  { text: " ", options: { fontSize: 10, breakLine: true } },
  { text: "MRS Fall Meeting 2026 · Quantum Computing for Materials Science", options: { breakLine: true } },
  { text: "Hands-on session · Tuesday, December 1, 2026 · 3:50–5:30 pm" },
], { placeholder: "body" });
s.addNotes(
  "Welcome everyone. In the next 30 minutes we'll go from 'what is a qubit?' to running circuits on a simulator of a real IBM quantum computer. " +
  "No quantum background is assumed, just some Python. After the break, we'll use exactly these ideas to compute the energy of a nitrogen molecule with real hardware data. " +
  "Please open the repo link on the next slides now so your install can run while I talk."
);

// 2. Agenda
s = contentSlide("Today's plan", "Welcome");
const agenda = [
  ["3:50", "Qiskit 101", "Qubits, superposition, entanglement, running circuits, primitives, the Qiskit patterns workflow", "notebooks/01_qiskit_101.ipynb"],
  ["4:20", "Break", "Finish your setup and grab a coffee. Helpers are around.", ""],
  ["4:30", "SQD walkthrough", "Ground-state energy of N₂ from real ibm_pittsburgh samples", "notebooks/02_sqd_tutorial.ipynb"],
  ["Early?", "SKQD follow-up", "Krylov variant on a magnetic-impurity model (advanced)", "notebooks/03_skqd_tutorial.ipynb"],
];
agenda.forEach(([t, h, d, f], i) => {
  const y = 1.25 + i * 0.95;
  badge(s, i + 1, 0.5, y + 0.06, 0.46, i === 1 ? C.accent4 : i === 3 ? C.accent2 : C.accent1);
  text(s, t, { x: 1.15, y: y + 0.02, w: 1.0, h: 0.5, fontSize: 18, bold: true, color: C.text2, valign: "middle" });
  text(s, [
    { text: h, options: { bold: true, fontSize: 18, breakLine: true } },
    { text: d, options: { fontSize: 14, color: C.text1 } },
  ], { x: 2.2, y, w: 4.25, h: 0.8 });
  if (f) text(s, f, { x: 6.55, y: y + 0.1, w: 2.95, h: 0.4, fontFace: MONO, fontSize: 11, color: C.accent1, valign: "middle" });
});
s.addNotes(
  "Here's the plan. First 30 minutes: Qiskit 101, which is this deck plus notebook 01. Then a 10-minute break, which is also the time to fix any install problems. " +
  "From 4:30 to 5:30 we'll walk through the sample-based quantum diagonalization tutorial (SQD) together. " +
  "If you finish early, notebook 03 is an advanced follow-up called SKQD. It uses the same post-processing on a model of a magnetic impurity in a metal."
);

// 3. Set up your environment
s = contentSlide("Set up your environment", "Welcome");
const opts3 = [
  ["A", "Your laptop", "Python 3.12 → venv → pip install -r requirements.txt", C.accent1],
  ["B", "Windows + WSL", "If the Windows install fails: Ubuntu inside Windows", C.accent5],
  ["C", "Google Colab", "Nothing to install: click the badge in the README", C.accent2],
];
opts3.forEach(([l, h, d, col], i) => {
  const y = 1.2 + i * 0.95;
  card(s, 0.5, y, 5.6, 0.8);
  badge(s, l, 0.68, y + 0.19, 0.42, col);
  text(s, [
    { text: h, options: { bold: true, fontSize: 17, breakLine: true } },
    { text: d, options: { fontSize: 13 } },
  ], { x: 1.28, y: y + 0.08, w: 4.7, h: 0.66, valign: "middle" });
});
codeBox(s, "python scripts/verify_install.py", 0.5, 4.13, 5.6, 0.45, 14);
img(s, "qr_repo.png", { x: 6.75, y: 1.2, w: 2.3, h: 2.3 }, "c", "QR code linking to github.com/henryzou50/qiskit101");
text(s, [
  { text: "github.com/henryzou50/qiskit101", options: { bold: true, fontSize: 14, color: C.accent1, breakLine: true } },
  { text: "Step-by-step guide: SETUP.md", options: { fontSize: 13 } },
], { x: 6.3, y: 3.6, w: 3.2, h: 0.7, align: "center" });
text(s, "No IBM Quantum account needed today", { x: 6.3, y: 4.3, w: 3.2, h: 0.3, align: "center", fontSize: 13, italic: true, color: C.accent2 });
s.addNotes(
  "Scan the QR code or type the URL. SETUP.md has step-by-step instructions. " +
  "Option A: on your laptop with Python 3.12 and a virtual environment. This works on Apple-Silicon Macs, Linux, and normal 64-bit Windows. " +
  "Option B: if the Windows install fails, WSL gives you Linux inside Windows. " +
  "Option C: Google Colab, with nothing to install. Use this if you're on an Intel Mac, a Windows-on-ARM laptop, or a locked-down work machine. " +
  "Then run verify_install.py; it should print OK for each package and run a tiny circuit. " +
  "You do not need an IBM Quantum account: everything runs locally, and the SQD notebook loads precomputed hardware results."
);

// 4. Why materials scientists care
pres.addSection({ title: "Quantum basics" });
s = contentSlide("Why should a materials scientist care?", "Quantum basics");
text(s, "4 billion", { x: 0.5, y: 1.35, w: 4.3, h: 1.1, fontFace: THEME.headFontFace, fontSize: 60, bold: true, color: C.accent1 });
text(s, "ways to place N₂'s 10 active electrons in 26 orbitals: the problem in today's SQD tutorial", {
  x: 0.5, y: 2.45, w: 4.1, h: 0.9, fontSize: 15, color: C.text1 });
text(s, bullets([
  "Electrons are correlated: where one is affects where the others go",
  "Exact classical methods track every configuration, so their cost grows exponentially",
  "Qubits can represent correlated electrons natively, using superposition and entanglement",
  "Near-term idea (SQD): let the quantum computer pick the important configurations, then solve the rest classically",
]), { x: 5.1, y: 1.3, w: 4.4, h: 3.1, fontSize: 15 });
takeaway(s, "Goal for the next 30 minutes: understand every word in that last bullet.");
s.addNotes(
  "Why are we here? Predicting materials and molecules means solving for electrons, and electrons are correlated. " +
  "For the nitrogen molecule in today's tutorial, there are about 4 billion ways to arrange the active electrons in the orbitals (the number of choices for spin-up times spin-down). Bigger systems are astronomically larger. " +
  "Quantum computers represent these correlated states naturally. Today's algorithm, SQD, uses the quantum computer to pick out the important configurations and a classical computer to do the rest."
);

// 5. Bits vs qubits
s = contentSlide("A qubit: more than 0 or 1", "Quantum basics");
img(s, "bloch_zero.png", { x: 0.5, y: 1.15, w: 2.7, h: 2.85 }, "c", "Bloch sphere showing the state |0> at the north pole");
img(s, "bloch_plus.png", { x: 3.35, y: 1.15, w: 2.7, h: 2.85 }, "c", "Bloch sphere showing an equal superposition on the equator");
text(s, "|0⟩: a fresh qubit", { x: 0.5, y: 4.0, w: 2.7, h: 0.35, align: "center", fontSize: 14, bold: true, color: C.text2 });
text(s, "Superposition of |0⟩ and |1⟩", { x: 3.35, y: 4.0, w: 2.7, h: 0.35, align: "center", fontSize: 14, bold: true, color: C.text2 });
card(s, 6.35, 1.25, 3.15, 3.1);
text(s, [
  { text: "|ψ⟩ = α|0⟩ + β|1⟩", options: { fontFace: THEME.headFontFace, fontSize: 22, bold: true, color: C.accent1, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "α, β are amplitudes", options: { fontSize: 15, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "Measuring gives 0 with probability |α|² and 1 with probability |β|²", options: { fontSize: 15, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "After measuring, the superposition is gone", options: { fontSize: 15 } },
], { x: 6.55, y: 1.4, w: 2.8, h: 2.85 });
s.addNotes(
  "A classical bit is 0 or 1. A qubit can be in a superposition, alpha times zero plus beta times one. " +
  "The Bloch sphere is a handy picture: zero is the north pole, one is the south pole, and equal superpositions sit on the equator. " +
  "You never see alpha and beta directly. When you measure, you get 0 or 1 at random with those probabilities, and the superposition is gone. " +
  "Analogy for this audience: an electron spin can point in any direction, but a measurement along an axis only ever gives up or down."
);

// 6. First circuit
s = contentSlide("Your first circuit", "Quantum basics");
codeBox(s, "qc = QuantumCircuit(1)\nqc.x(0)          # NOT gate: 0 → 1\nqc.measure_all()\n\nsampler = StatevectorSampler()\njob = sampler.run([qc], shots=1000)", 0.5, 1.2, 4.6, 1.75, 13);
img(s, "circuit_x.png", { x: 0.5, y: 3.1, w: 4.6, h: 1.3 }, "c", "Circuit: X gate then measurement");
img(s, "hist_x.png", { x: 5.5, y: 1.15, w: 4.0, h: 3.3 }, "c", "Histogram: all 1000 shots gave 1");
takeaway(s, "Each run is a shot; the tallies are counts. No randomness yet!");
s.addNotes(
  "Let's build a circuit. A circuit is a recipe of gates applied to qubits, read left to right like sheet music. " +
  "The X gate is the quantum NOT: it flips zero to one. Then we measure. " +
  "We run it with a Sampler. StatevectorSampler is a simulator on your laptop. We ask for 1000 shots, meaning 1000 repetitions, and get back counts. " +
  "All 1000 shots gave 1, as expected. Nothing quantum yet. Try this cell in notebook 01, section 2."
);

// 7. Superposition
s = contentSlide("Superposition: the Hadamard gate", "Quantum basics");
img(s, "circuit_h.png", { x: 0.5, y: 1.25, w: 4.3, h: 1.4 }, "c", "Circuit: H gate then measurement");
text(s, [
  { text: "H|0⟩ = (|0⟩ + |1⟩) / √2", options: { fontFace: THEME.headFontFace, fontSize: 20, bold: true, color: C.accent1, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "Each shot is a fair coin flip:", options: { fontSize: 15, breakLine: true } },
  { text: "about half 0, half 1", options: { fontSize: 15 } },
], { x: 0.7, y: 2.85, w: 4.1, h: 1.5 });
img(s, "hist_h.png", { x: 5.2, y: 1.15, w: 4.3, h: 3.25 }, "c", "Histogram: 503 zeros and 497 ones");
takeaway(s, "Superposition + measurement = randomness with precise, predictable probabilities.");
s.addNotes(
  "Now the Hadamard gate, H. It takes zero to an equal superposition of zero and one, the point on the Bloch sphere's equator. " +
  `Measuring gives a random 0 or 1 each shot. Here we got ${STATS.h_counts["0"]} zeros and ${STATS.h_counts["1"]} ones. ` +
  "Ask the room: why not exactly 500/500? That leads to the next slide."
);

// 8. Shot noise
s = contentSlide("Measurement is random", "Quantum basics");
img(s, "shot_noise.png", { x: 0.5, y: 1.15, w: 5.6, h: 3.3 }, "c", "Scatter plot: estimates of P(0) tighten around 0.5 as shots increase");
card(s, 6.4, 1.3, 3.1, 3.0);
text(s, [
  { text: "Error ∝ 1 / √shots", options: { fontFace: THEME.headFontFace, fontSize: 20, bold: true, color: C.accent1, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "100× more shots → 10× smaller error", options: { fontSize: 15, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "The SQD tutorial uses 100,000 shots", options: { fontSize: 15 } },
], { x: 6.6, y: 1.5, w: 2.75, h: 2.7 });
takeaway(s, "Exercise 1 in the notebook: try shots = 10 and shots = 100,000.");
s.addNotes(
  "Every quantum experiment has shot noise. Each dot is one experiment estimating the probability of zero. With 10 shots, estimates are all over the place; with 100,000 they hug 0.5. " +
  "The error shrinks like one over the square root of the number of shots. That's why the SQD tutorial asks for 100,000 shots. " +
  "This is Exercise 1 in the notebook if you want to see it yourself."
);

// 9. Entanglement
s = contentSlide("Entanglement: the Bell state", "Quantum basics");
img(s, "circuit_bell.png", { x: 0.5, y: 1.2, w: 4.4, h: 1.6 }, "c", "Circuit: H on qubit 0, CNOT from qubit 0 to qubit 1, measure");
text(s, bullets([
  "H puts qubit 0 in superposition",
  "CNOT flips qubit 1 only if qubit 0 is 1",
  "Each qubit alone: a random coin. Together: always equal",
]), { x: 0.6, y: 2.95, w: 4.3, h: 1.45, fontSize: 15 });
img(s, "hist_bell.png", { x: 5.2, y: 1.15, w: 4.3, h: 3.3 }, "c", "Histogram: only 00 and 11 appear");
takeaway(s, "Entanglement is how qubits capture correlation, like correlated electrons in a molecule.");
s.addNotes(
  "Two qubits. Hadamard on qubit 0, then a CNOT, the controlled-NOT, which flips qubit 1 only when qubit 0 is 1. " +
  "The result is a Bell state: only 00 and 11 ever appear, never 01 or 10. Each qubit on its own is a fair coin, but the two coins always agree. " +
  "That correlation is entanglement, and it's the resource that lets a quantum computer represent correlated electrons. " +
  "Exercise 2: extend this to three qubits, a GHZ state."
);

// 10. Reading bitstrings
s = contentSlide("Reading bitstrings: qubit 0 is on the right", "Quantum basics");
const bits = ["0", "1"];
bits.forEach((b, i) => {
  const x = 1.0 + i * 1.1;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.4, w: 0.95, h: 0.95, rectRadius: 0.1,
    fill: { color: i === 1 ? C.accent1 : C.background2 }, line: { type: "none" }, objectName: nm("bitBox") });
  text(s, b, { x, y: 1.4, w: 0.95, h: 0.95, align: "center", valign: "middle", fontFace: MONO, fontSize: 36, bold: true,
    color: i === 1 ? C.background1 : C.text2 });
  text(s, `qubit ${1 - i}`, { x: x - 0.1, y: 2.45, w: 1.15, h: 0.35, align: "center", fontSize: 14, color: C.text1 });
});
text(s, "\"01\" means qubit 0 = 1 and qubit 1 = 0", { x: 0.5, y: 2.95, w: 3.6, h: 0.7, fontSize: 15, align: "center" });
card(s, 4.5, 1.2, 5.0, 3.15);
text(s, "Preview: in SQD, a bitstring is a list of occupied orbitals", { x: 4.75, y: 1.35, w: 4.6, h: 0.6, fontSize: 15, bold: true, color: C.text2 });
text(s, [
  { text: "00011111", options: { color: C.accent2 } },
  { text: " | ", options: { color: C.accent4 } },
  { text: "00011111", options: { color: C.accent1 } },
], { x: 4.75, y: 2.05, w: 4.6, h: 0.55, fontFace: MONO, fontSize: 26, bold: true, align: "center" });
text(s, [
  { text: "spin-down (β) orbitals", options: { color: C.accent2 } },
], { x: 4.75, y: 2.65, w: 2.3, h: 0.35, fontSize: 13, align: "center" });
text(s, [
  { text: "spin-up (α) orbitals", options: { color: C.accent1 } },
], { x: 7.05, y: 2.65, w: 2.3, h: 0.35, fontSize: 13, align: "center" });
text(s, "1 = electron in that orbital. This is the lowest-energy guess (Hartree-Fock): 5 + 5 electrons in the lowest orbitals.", {
  x: 4.75, y: 3.1, w: 4.6, h: 1.1, fontSize: 14 });
takeaway(s, "Same convention everywhere in Qiskit: index 0 is the rightmost character.");
s.addNotes(
  "One practical gotcha before we go further: Qiskit writes qubit 0 as the rightmost character. So the bitstring 01 means qubit 0 is 1 and qubit 1 is 0. This trips up everybody at least once. " +
  "Preview of SQD: there, each bit stands for a spin-orbital. 1 means an electron is there. The right half is the spin-up orbitals and the left half is spin-down. " +
  "So a bitstring is literally an electron configuration, which is why sampling bitstrings is useful for chemistry."
);

// 11. Primitives
pres.addSection({ title: "Qiskit workflow" });
s = contentSlide("Two primitives: Sampler and Estimator", "Qiskit workflow");
card(s, 0.5, 1.2, 2.55, 3.2);
card(s, 3.25, 1.2, 2.55, 3.2);
badge(s, "S", 0.7, 1.4, 0.45, C.accent1);
badge(s, "E", 3.45, 1.4, 0.45, C.accent2);
text(s, [
  { text: "Sampler", options: { bold: true, fontSize: 18, breakLine: true } },
  { text: "Returns bitstrings and counts", options: { fontSize: 14, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "\"Which configurations show up?\"", options: { fontSize: 14, italic: true, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "SQD uses this", options: { fontSize: 14, bold: true, color: C.accent1 } },
], { x: 0.7, y: 1.95, w: 2.2, h: 2.35 });
text(s, [
  { text: "Estimator", options: { bold: true, fontSize: 18, breakLine: true } },
  { text: "Returns expectation values ⟨O⟩ of observables", options: { fontSize: 14, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "\"What is the average energy?\"", options: { fontSize: 14, italic: true } },
], { x: 3.45, y: 1.95, w: 2.2, h: 2.35 });
img(s, "estimator_bell.png", { x: 6.0, y: 1.15, w: 3.5, h: 3.3 }, "c", "Bar chart: ZZ and XX are +1, ZI and IZ are 0 on the Bell state");
takeaway(s, "⟨ZZ⟩ = ⟨XX⟩ = +1, but ⟨ZI⟩ = ⟨IZ⟩ = 0: perfectly correlated pair, individually random qubits.");
s.addNotes(
  "Qiskit gives you two primitives, the two main ways to get information out of a quantum computer. " +
  "The Sampler returns bitstrings and counts; that's what we've been using, and it's what SQD uses. " +
  "The Estimator returns expectation values of observables, built from Pauli operators. For example, ZZ asks whether the two qubits agree. " +
  "On the Bell state, ZZ and XX are both +1 (perfectly correlated in two different bases, the signature of entanglement), while each qubit on its own averages to zero. " +
  "In chemistry, the Hamiltonian is an observable, so its Estimator value is an energy."
);

// 12. Qiskit patterns
s = contentSlide("The Qiskit patterns workflow", "Qiskit workflow");
const steps = [
  ["Map", "Problem → circuits and observables"],
  ["Optimize", "Transpile for a specific device"],
  ["Execute", "Run with Sampler or Estimator"],
  ["Post-process", "Analyze results classically"],
];
steps.forEach(([h, d], i) => {
  const x = 0.5 + i * 2.3;
  card(s, x, 1.45, 2.0, 2.1);
  badge(s, i + 1, x + 0.75, 1.62, 0.5);
  text(s, [
    { text: h, options: { bold: true, fontSize: 18, breakLine: true } },
    { text: d, options: { fontSize: 14 } },
  ], { x: x + 0.15, y: 2.25, w: 1.7, h: 1.2, align: "center" });
  if (i < 3) s.addShape(pres.shapes.ISOSCELES_TRIANGLE,
    { x: x + 2.04, y: 2.35, w: 0.22, h: 0.3, rotate: 90, fill: { color: C.accent4 }, line: { type: "none" }, objectName: nm("arrow") });
});
text(s, "Every real experiment follows these four steps, including SQD after the break.", { x: 0.5, y: 3.8, w: 9.0, h: 0.4, fontSize: 15, align: "center", italic: true });
takeaway(s, "Next: all four steps on a simulator that mimics the noise of the real ibm_pittsburgh device.");
s.addNotes(
  "Every Qiskit experiment follows four steps, called Qiskit patterns. " +
  "Map: turn your problem into circuits. Optimize: rewrite the circuits for a specific quantum computer. Execute: run with a primitive. Post-process: analyze classically. " +
  "We'll do all four now with a 5-qubit GHZ state and a fake backend: a simulator that copies the layout and measured error rates of ibm_pittsburgh, the 156-qubit machine our SQD data came from."
);

// 13. Map & Optimize
s = contentSlide("Steps 1–2: map and transpile", "Qiskit workflow");
badge(s, 1, 0.5, 1.2, 0.4);
text(s, "Map: 5-qubit GHZ circuit", { x: 1.05, y: 1.2, w: 3.2, h: 0.4, fontSize: 16, bold: true, valign: "middle" });
img(s, "circuit_ghz.png", { x: 0.5, y: 1.7, w: 3.4, h: 1.75 }, "c", "Logical 5-qubit GHZ circuit with H and four CNOTs");
badge(s, 2, 4.2, 1.2, 0.4);
text(s, "Optimize: rewritten for ibm_pittsburgh", { x: 4.75, y: 1.2, w: 4.7, h: 0.4, fontSize: 16, bold: true, valign: "middle" });
img(s, "circuit_ghz_isa.png", { x: 4.2, y: 1.7, w: 5.3, h: 1.75 }, "c", "Transpiled circuit using rz, sx and cz gates on physical qubits");
text(s, bullets([
  "Only native gates: rz, sx, cz",
  "Logical qubits 0–4 assigned to good physical qubits",
  `Depth ${STATS.ghz_depth_before} → ${STATS.ghz_depth_after} after transpiling`,
]), { x: 4.3, y: 3.5, w: 5.2, h: 1.0, fontSize: 14 });
takeaway(s, "The transpiled result is an ISA circuit: ready to run on that exact device.");
s.addNotes(
  "Step one, map: our problem is just to make a 5-qubit GHZ state, an H followed by a chain of CNOTs. " +
  "Step two, optimize: real hardware only supports a few native gates, here rz, sx and cz, and each qubit only talks to its neighbors. " +
  "The transpiler rewrites the circuit and picks physical qubits with low error rates. The output is called an ISA circuit. " +
  `Notice the depth went from ${STATS.ghz_depth_before} to ${STATS.ghz_depth_after}; bigger circuits mean more chances for errors.`
);

// 14. Execute & post-process
s = contentSlide("Steps 3–4: execute and analyze", "Qiskit workflow");
img(s, "hist_ghz_noisy.png", { x: 0.5, y: 1.15, w: 6.1, h: 3.3 }, "c", "Histogram: 00000 and 11111 dominate, with small counts of wrong bitstrings");
text(s, `${(100 * STATS.ghz_good_fraction).toFixed(1)}%`, { x: 6.85, y: 1.3, w: 2.65, h: 0.85, fontFace: THEME.headFontFace, fontSize: 48, bold: true, color: C.accent1 });
text(s, `of ${STATS.ghz_shots.toLocaleString("en-US")} shots are 00000 or 11111`, { x: 6.85, y: 2.15, w: 2.65, h: 0.6, fontSize: 14 });
text(s, String(STATS.ghz_distinct), { x: 6.85, y: 2.85, w: 2.65, h: 0.75, fontFace: THEME.headFontFace, fontSize: 40, bold: true, color: C.accent3 });
text(s, "different bitstrings seen (ideal: 2)", { x: 6.85, y: 3.6, w: 2.65, h: 0.6, fontSize: 14 });
takeaway(s, "Noise grows with circuit size, and SQD is designed to cope with it.");
s.addNotes(
  "Step three: execute. We use SamplerV2 from qiskit-ibm-runtime, the same class you'd use on real hardware, but with the fake backend, so it runs locally with ibm_pittsburgh's noise model. " +
  `Step four: post-process. ${(100 * STATS.ghz_good_fraction).toFixed(0)} percent of shots are the ideal 00000 or 11111, but noise produced ${STATS.ghz_distinct - 2} other bitstrings. ` +
  "Exercise 3 makes the circuit bigger, and the good fraction drops. " +
  "Keep this picture in mind: in SQD, the wrong bitstrings are configurations with the wrong number of electrons, and SQD repairs them."
);

// 15. Real hardware
s = contentSlide("Running on a real quantum computer", "Qiskit workflow");
codeBox(s,
  "from qiskit_ibm_runtime import QiskitRuntimeService, SamplerV2\n\n" +
  "service = QiskitRuntimeService()        # your saved account\n" +
  "backend = service.least_busy(operational=True, simulator=False)\n\n" +
  "isa = generate_preset_pass_manager(\n" +
  "    optimization_level=3, backend=backend).run(ghz)   # step 2\n" +
  "job = SamplerV2(mode=backend).run([isa])            # step 3\n" +
  "print(job.job_id())                  # save this ID!\n" +
  "counts = job.result()[0].data.meas.get_counts()     # step 4",
  0.5, 1.2, 6.3, 2.75, 12);
card(s, 7.05, 1.2, 2.45, 2.75);
text(s, [
  { text: "Only the backend changes", options: { bold: true, fontSize: 16, color: C.text2, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "Jobs wait in a queue (minutes to hours)", options: { fontSize: 14, breakLine: true } },
  { text: " ", options: { fontSize: 8, breakLine: true } },
  { text: "Free Open Plan: up to 10 min of QPU time per month", options: { fontSize: 14 } },
], { x: 7.25, y: 1.4, w: 2.1, h: 2.45 });
takeaway(s, "Not needed today: the SQD notebook loads our precomputed ibm_pittsburgh results.");
s.addNotes(
  "To use real hardware, you change only where the Sampler runs. You load your saved account, pick a backend, transpile for it, and run. " +
  "Real jobs wait in a queue, so always save the job ID; you can fetch the results later even if your laptop goes to sleep. " +
  "IBM's free Open Plan gives up to 10 minutes of quantum time per month. Account setup is in SETUP.md, but it's optional. " +
  "For today, we ran the SQD and SKQD hardware jobs on ibm_pittsburgh in advance, and the notebooks load those results by default."
);

// 16. Your turn
s = contentSlide("Your turn: notebook 01", "Qiskit workflow");
const ex = [
  ["Shot noise", "Re-run the H circuit with 10 and with 100,000 shots. How close to 50/50?"],
  ["GHZ state", "Extend the Bell circuit to 3 qubits. Which bitstrings appear?"],
  ["Noise vs. size", "Grow the noisy GHZ to 10, then 14 qubits. What happens to the good fraction?"],
];
ex.forEach(([h, d], i) => {
  const y = 1.25 + i * 1.0;
  badge(s, i + 1, 0.5, y + 0.12, 0.5, [C.accent1, C.accent2, C.accent3][i]);
  text(s, [
    { text: h, options: { bold: true, fontSize: 17, breakLine: true } },
    { text: d, options: { fontSize: 15 } },
  ], { x: 1.2, y, w: 8.3, h: 0.85, valign: "middle" });
});
takeaway(s, "Solutions are hidden under \"Show solution\" in the notebook. Peek if you're stuck!");
s.addNotes(
  "Time to try it. Open notebooks/01_qiskit_101.ipynb and run the cells top to bottom with Shift+Enter. " +
  "There are three short exercises, each with a hidden solution. " +
  "If you're on Colab, the first cell installs the packages for you. If anything breaks, raise your hand or switch to Colab."
);

// 17. Closing: bridge into SQD
pres.addSection({ title: "Next: SQD" });
s = pres.addSlide({ masterName: "DARK_CLOSING", sectionTitle: "Next: SQD" });
s.addText("Up next: SQD", { placeholder: "title" });
text(s, "Same four steps, now for the N₂ molecule with real ibm_pittsburgh data", {
  x: 0.5, y: 1.2, w: 9.0, h: 0.45, fontSize: 18, color: C.background2 });
const sqdSteps = [
  ["Map", "N₂ orbitals → 52 qubits and a LUCJ circuit"],
  ["Optimize", "Transpile for the 156-qubit Heron chip"],
  ["Execute", "Sampler: 100,000 electron configurations"],
  ["Post-process", "Repair noisy configurations, then diagonalize"],
];
sqdSteps.forEach(([h, d], i) => {
  const x = 0.5 + i * 2.3;
  s.addShape(pres.shapes.ROUNDED_RECTANGLE, { x, y: 1.85, w: 2.0, h: 1.75, rectRadius: 0.12,
    fill: { color: C.accent1 }, line: { type: "none" }, objectName: nm("stepCard") });
  badge(s, i + 1, x + 0.15, 2.0, 0.42, C.accent3);
  text(s, [
    { text: h, options: { bold: true, fontSize: 17, color: C.background1, breakLine: true } },
    { text: d, options: { fontSize: 14, color: C.background1 } },
  ], { x: x + 0.15, y: 2.5, w: 1.75, h: 1.05 });
});
text(s, [
  { text: "4:30 pm → open notebooks/02_sqd_tutorial.ipynb", options: { bold: true, fontSize: 18, color: C.background1, breakLine: true } },
  { text: "Finished early? → notebooks/03_skqd_tutorial.ipynb", options: { fontSize: 16, color: C.background2 } },
], { x: 0.5, y: 3.95, w: 9.0, h: 0.85 });
s.addNotes(
  "That's Qiskit 101. After the break we'll use exactly these four steps on a real problem: the ground-state energy of the nitrogen molecule. " +
  "Map: the molecule's orbitals become 52 qubits and a chemistry-inspired circuit called LUCJ. Optimize: transpile for ibm_pittsburgh. Execute: sample 100,000 bitstrings, each an electron configuration. " +
  "Post-process: like our noisy GHZ, some bitstrings have the wrong number of electrons. SQD repairs them, then a classical computer finds the lowest energy in the space they span. " +
  "Please open notebook 02 during the break. If you finish early later on, notebook 03 does the Krylov variant on a model of a magnetic impurity in a metal. See you at 4:30."
);

pres.writeFile({ fileName: OUT }).then(async (f) => {
  console.log("wrote", f);
  if (process.env.APPLY_THEME_JS) {
    const { applyTheme } = require(process.env.APPLY_THEME_JS);
    await applyTheme(OUT, THEME);
    console.log("theme applied");
  }
});
