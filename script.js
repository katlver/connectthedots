/* Connect the Dots – Polynomial Curve Fitting
   Works like the notes: P(x) = ax^3 + bx^2 + cx + d,
   plug in every point, get one equation per point, then solve.

   All the math is done with exact fractions (BigInt), so answers
   like 1/3 stay exact instead of turning into 0.333333.

   Sections:
    1. Exact fractions         11. Predictions
    2. Data sets               12. Page options and step bar
    3. Motion helpers          13. Canvas helpers
    4. Custom dropdown         14. Lesson 1: dot playground
    5. Input table             15. Lesson 2: guessing and knobs
    6. Writing the math        16. Lesson 3: equation stepper
    7. Solving                 17. Lesson 4: matrix form
    8. Solve button            18. Lesson 5 and solver shortcuts
    9. Graph                   19. History
   10. Little effects          20. Start

   Big sets of points (there is no limit):
    - Up to 30 points the solver shows every row operation.
    - Past 30 points there would be hundreds of matrices to read, so it
      solves with Newton's divided differences instead (still exact
      fractions) and says so on the page. Same polynomial, much faster.
    - The results box gets wider and the graph taller as the points grow.
    - Very big sets are solved in small slices, so the page never freezes.
*/

"use strict";

/* ============================================================
   1. Exact fractions
   ============================================================ */

// greatest common divisor, used to shrink fractions (6/8 -> 3/4)
function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

// my own fraction class. BigInt so the numbers never get rounded
// (that's why 1/40 stays 1/40 and not 0.025000001)
class Frac {
  constructor(n, d = 1n) {
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d) || 1n;
    this.n = n / g;
    this.d = d / g;
  }
  add(o) { return new Frac(this.n * o.d + o.n * this.d, this.d * o.d); }
  sub(o) { return new Frac(this.n * o.d - o.n * this.d, this.d * o.d); }
  mul(o) { return new Frac(this.n * o.n, this.d * o.d); }
  div(o) { return new Frac(this.n * o.d, this.d * o.n); }
  pow(k) {
    let r = new Frac(1n);
    for (let i = 0; i < k; i++) r = r.mul(this);
    return r;
  }
  isZero() { return this.n === 0n; }
  isInt() { return this.d === 1n; }
  isNeg() { return this.n < 0n; }
  eq(o) { return this.n === o.n && this.d === o.d; }
  abs() { return this.n < 0n ? new Frac(-this.n, this.d) : this; }
  /* shrink both parts first, so a huge fraction doesn't become NaN */
  toNumber() {
    let n = this.n, d = this.d;
    const bits = Math.max(n.toString(16).length, d.toString(16).length) * 4;
    if (bits > 1000) {
      const cut = BigInt(bits - 1000);
      n >>= cut;
      d >>= cut;
      if (d === 0n) return n < 0n ? -Infinity : Infinity;
    }
    return Number(n) / Number(d);
  }
}

/* "3", "-2.5", ".5", "7/4"  ->  Frac  (or null if it isn't a number) */
// turns what the user typed into a Frac. accepts 3, -2.5, .5 and 3/4
// returns null if it's not a number, so the caller can show an error
function parseNumber(text) {
  const s = String(text).trim().replace(/\u2212/g, "-");
  if (!s) return null;

  let m = s.match(/^([+-]?\d+)\s*\/\s*(\d+)$/);
  if (m) {
    if (BigInt(m[2]) === 0n) return null;
    return new Frac(BigInt(m[1]), BigInt(m[2]));
  }

  m = s.match(/^([+-]?)(\d+)?(?:\.(\d+))?$/);
  if (!m || (!m[2] && !m[3])) return null;
  const whole = m[2] || "0";
  const decimals = m[3] || "";
  let n = BigInt(whole + decimals);
  if (m[1] === "-") n = -n;
  return new Frac(n, 10n ** BigInt(decimals.length));
}

/* ---------- number -> text ---------- */

// cuts the useless zeros off the end (2.5000 -> 2.5)
function trimZeros(str) {
  /* only the number part is trimmed. An exponent like e-10 keeps its zero. */
  const [mantissa, exponent] = str.split("e");
  const clean = mantissa.includes(".") ? mantissa.replace(/0+$/, "").replace(/\.$/, "") : mantissa;
  return exponent === undefined ? clean : clean + "e" + exponent;
}

/* decimal text, 4 decimals (or 4 significant digits for tiny numbers) */
// fraction -> decimal text, 4 decimals
function decimal(f) {
  if (f.isInt()) return f.n.toString();
  const v = f.toNumber();
  /* 1e15 and up are shown like 9.514e+28, below 1 like 0.0001234 */
  const text = Math.abs(v) >= 1e15 ? v.toPrecision(4) : Math.abs(v) >= 1 ? v.toFixed(4) : v.toPrecision(4);
  return trimZeros(text);
}

// real minus sign so negatives look nicer than the hyphen
const MINUS = "\u2212";
const fixMinus = (s) => s.replace(/-/g, MINUS);

/* what we show in tables: integers exactly, others as decimals */
// what the tables show
function show(f) {
  return fixMinus(decimal(f));
}

// shows the exact fraction, like 1/40
function fraction(f) {
  return f.isInt() ? f.n.toString() : `${f.n}/${f.d}`;
}

/* ============================================================
   2. Data sets
   ============================================================ */

// built-in data sets for the dropdown (notes example, CO2, census, COVID).
// to add another one just copy a block here
const DATASETS = {
  notes: {
    label: "Lesson example",
    note: "The four points from class: (-1, 0), (0, 2), (4, 1), (2, 3).",
    points: [[-1, 0], [0, 2], [4, 1], [2, 3]],
  },
  covid: {
    label: "Lesson challenge: COVID-19 cases",
    note: "Confirmed COVID-19 cases in the Philippines (DOH). x = 1 for March 31, 2 for April 15, 3 for April 30, 4 for May 15, 5 for May 31. Predict June 15 (x = 6) and June 30 (x = 7).",
    points: [[1, 2084], [2, 5453], [3, 8488], [4, 12091], [5, 18086]],
    labels: ["Mar 31", "Apr 15", "Apr 30", "May 15", "May 31"],
    predict: [
      { label: "June 15", x: 6 },
      { label: "June 30", x: 7 },
    ],
  },
  co2: {
    label: "Real data: CO\u2082 in the air",
    note: "Yearly average CO\u2082 at Mauna Loa (ppm, rounded). x = years since 1960.",
    points: [[0, 316.9], [10, 325.7], [20, 338.8], [30, 354.4], [40, 369.7]],
  },
  ph: {
    label: "Real data: Philippine population",
    note: "Census counts in millions (rounded). x = years since 2000.",
    points: [[0, 76.5], [10, 92.3], [15, 100.98], [20, 109.04]],
  },
  custom: {
    label: "My own points",
    note: "Type any points you like. You can use decimals or fractions like 3/4.",
    points: [["", ""], ["", ""], ["", ""]],
  },
};

/* ============================================================
   3. Motion helpers
   ============================================================ */

// true if the user (or their phone) wants less motion
let reduced = !!(
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
);

// easing curves for the animations
const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

// pen colors, one per equation (yellow, blue, green, red, ...)
const PENS = ["#e0a800", "#2f80d0", "#2e9e55", "#d63a4a", "#8a5cc2", "#e07a1f", "#1a9a9a", "#c2518f"];

/* Elements with class "reveal" fade in when they scroll into view.
   If they have data-fx, a special effect runs at that moment too
   (numbers counting up, the graph drawing itself). */
// which effect runs for which data-fx name in the html
const fxHandlers = {
  answer: (el) => { countUp(el); burst(el); },
  graph: () => animateGraph(),
};

// watches the page while you scroll and plays the 'show up' animation
const revealer = "IntersectionObserver" in window
  ? new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          revealer.unobserve(el);
          el.classList.add("in");
          const fx = el.dataset.fx;
          if (fx && fxHandlers[fx]) fxHandlers[fx](el);
        });
      },
      { threshold: 0, rootMargin: "0px 0px -8% 0px" }
    )
  : null;

// play the reveal animation on one element
function reveal(root) {
  const targets = root.matches(".reveal") ? [root] : [];
  targets.push(...root.querySelectorAll(".reveal"));
  targets.forEach((el) => {
    el.classList.remove("in");
    if (revealer) {
      revealer.observe(el);
    } else {
      el.classList.add("in");
      const fx = el.dataset.fx;
      if (fx && fxHandlers[fx]) fxHandlers[fx](el);
    }
  });
}

/* ============================================================
   4. Custom dropdown
   ============================================================ */

// state of the custom dropdown (open or closed, which item is active)
const dd = {
  root: document.getElementById("dataset"),
  keys: Object.keys(DATASETS),
  key: "notes",
  open: false,
  active: 0,
  btn: null,
  list: null,
  label: null,
  items: [],
};

// builds the custom dropdown from DATASETS
function buildDropdown() {
  dd.root.innerHTML = `
    <button type="button" class="dd-btn" role="combobox" aria-haspopup="listbox"
            aria-expanded="false" aria-controls="dd-list"
            aria-labelledby="dataset-label dd-current">
      <span class="dd-current" id="dd-current"></span>
      <span class="dd-caret" aria-hidden="true"></span>
    </button>
    <ul class="dd-list" id="dd-list" role="listbox" aria-labelledby="dataset-label" hidden></ul>`;

  dd.btn = dd.root.querySelector(".dd-btn");
  dd.list = dd.root.querySelector(".dd-list");
  dd.label = dd.root.querySelector(".dd-current");

  dd.items = dd.keys.map((key, i) => {
    const li = document.createElement("li");
    li.className = "dd-item";
    li.id = `dd-opt-${key}`;
    li.setAttribute("role", "option");
    li.dataset.key = key;
    li.style.setProperty("--i", i);
    li.innerHTML = '<span class="dd-text"></span><span class="dd-tick" aria-hidden="true">\u2713</span>';
    li.querySelector(".dd-text").textContent = DATASETS[key].label;
    li.addEventListener("click", () => {
      chooseDataset(key);
      closeDropdown(true);
    });
    li.addEventListener("pointermove", () => setActive(i));
    dd.list.appendChild(li);
    return li;
  });

  dd.btn.addEventListener("click", () => (dd.open ? closeDropdown(false) : openDropdown()));
  dd.btn.addEventListener("keydown", onDropdownKey);
  dd.btn.addEventListener("keyup", (e) => { if (e.key === " ") e.preventDefault(); });
  document.addEventListener("pointerdown", (e) => {
    if (dd.open && !dd.root.contains(e.target)) closeDropdown(false);
  });
}

// dropdown: open the list
function openDropdown() {
  dd.open = true;
  dd.list.hidden = false;
  dd.root.classList.add("open");
  dd.btn.setAttribute("aria-expanded", "true");
  setActive(dd.keys.indexOf(dd.key));
}

// dropdown: close the list (refocus = give the focus back to the button)
function closeDropdown(refocus) {
  if (!dd.open) return;
  dd.open = false;
  dd.list.hidden = true;
  dd.root.classList.remove("open");
  dd.btn.setAttribute("aria-expanded", "false");
  dd.btn.removeAttribute("aria-activedescendant");
  if (refocus) dd.btn.focus();
}

// dropdown: move the highlight to item i
function setActive(i) {
  dd.active = i;
  dd.items.forEach((li, n) => li.classList.toggle("active", n === i));
  dd.btn.setAttribute("aria-activedescendant", dd.items[i].id);
}

// dropdown keyboard: arrows, Enter, Escape, Home/End
function onDropdownKey(e) {
  const n = dd.keys.length;
  switch (e.key) {
    case "ArrowDown":
      e.preventDefault();
      if (!dd.open) openDropdown();
      else setActive((dd.active + 1) % n);
      break;
    case "ArrowUp":
      e.preventDefault();
      if (!dd.open) openDropdown();
      else setActive((dd.active - 1 + n) % n);
      break;
    case "Home":
      if (dd.open) { e.preventDefault(); setActive(0); }
      break;
    case "End":
      if (dd.open) { e.preventDefault(); setActive(n - 1); }
      break;
    case "Enter":
    case " ":
      e.preventDefault();
      if (dd.open) {
        chooseDataset(dd.keys[dd.active]);
        closeDropdown(false);
      } else {
        openDropdown();
      }
      break;
    case "Escape":
      if (dd.open) { e.preventDefault(); closeDropdown(false); }
      break;
    case "Tab":
      closeDropdown(false);
      break;
  }
}

/* only changes what the dropdown shows */
// dropdown: show the chosen name and the check mark
function setDataset(key) {
  dd.key = key;
  dd.items.forEach((li) => li.setAttribute("aria-selected", String(li.dataset.key === key)));
  dd.label.textContent = DATASETS[key].label;
  dd.label.classList.remove("flip");
  void dd.label.offsetWidth; /* restart the little roll-in animation */
  dd.label.classList.add("flip");
}

/* the user picked a data set: show it and load its points */
// user picked a data set, so load it into the table
function chooseDataset(key) {
  setDataset(key);
  loadDataset(key);
}

/* ============================================================
   5. Input table
   ============================================================ */

// limits for the input table
const MIN_POINTS = 2;
/* There is no maximum number of points now. Up to 8 points the unknowns
   are a, b, c ... h. After that they are "a" with a small number (a9, a8
   ... a0), because the alphabet would run out (and x is already taken). */
// one letter per unknown: a, b, c, d...
const LETTERS = "abcdefgh".split("");
// limits that keep the page from getting too heavy
const FULL_STEPS_MAX = 30; /* up to here we show every row operation */
const LONG_LIST = 12;      /* above this, long lists get shortened */
const BIG_EQ_MAX = 60;     /* above this, the equations start folded away */
const SLOW_AT = 40;        /* above this we say "Solving..." and keep the page alive */

/* the name of unknown number i when there are n of them (html) */
// name of the unknown number i (a, b, c...)
function coefName(i, n) {
  return n <= LETTERS.length ? LETTERS[i] : `a<sub>${n - 1 - i}</sub>`;
}

/* "a, b, c, d"  or, for long lists,  "a11, a10, a9, ..., a0" */
// the unknowns as text, like 'a, b, c, d'
function unknownList(n) {
  const names = [];
  for (let i = 0; i < n; i++) names.push(`<i>${coefName(i, n)}</i>`);
  if (n <= LONG_LIST) return names.join(", ");
  return names.slice(0, 3).join(", ") + ", &hellip;, " + names[n - 1];
}

// shortcuts to the main elements, so i don't call getElementById again and again
const els = {
  note: document.getElementById("dataset-note"),
  table: document.querySelector(".points"),
  body: document.getElementById("points-body"),
  add: document.getElementById("add-point"),
  clear: document.getElementById("clear-points"),
  solve: document.getElementById("solve"),
  solveLabel: document.querySelector("#solve .lbl"),
  replay: document.getElementById("replay"),
  error: document.getElementById("error"),
  output: document.getElementById("output"),
};

// the points the user typed. this is the data the whole page works from
let rows = []; /* [{x: "text", y: "text"}] */

// METHOD state: "through" = interpolation, "fit" = least squares best-fit curve
const MAX_FIT_DEGREE = 7; /* one letter per unknown, so a..h */
const fit = { mode: "through", degree: 2 };

// fills the table with a data set
function loadDataset(key) {
  const set = DATASETS[key];
  rows = set.points.map(([x, y], i) => ({ x: String(x), y: String(y), label: set.labels ? set.labels[i] : "" }));
  els.note.textContent = set.note;
  renderRows("all");
  clearError();
}

/* enter: "all" = rows cascade in, a number = only that row slides in, null = none */
// draws the input table from rows[]. 'enter' is the row that animates in
function renderRows(enter = null) {
  const frag = document.createDocumentFragment();
  rows.forEach((row, i) => {
    const tr = document.createElement("tr");
    /* no inputmode="decimal": the iOS number pad has no minus key */
    const attrs = 'type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go"';
    tr.innerHTML = `
      <td class="idx">${row.label ? `<span class="lab">${row.label}</span>` : `P<sub>${i + 1}</sub>`}</td>
      <td><input ${attrs} aria-label="x of point ${i + 1}"></td>
      <td><input ${attrs} aria-label="y of point ${i + 1}"></td>
      <td class="del"><button type="button" class="remove" aria-label="Remove point ${i + 1}">&times;</button></td>`;

    if (enter === "all" || enter === i) {
      tr.classList.add("enter");
      /* cap the delay so a long table doesn't take forever to show up */
      tr.style.setProperty("--i", enter === "all" ? Math.min(i, 10) : 0);
    }

    const [xIn, yIn] = tr.querySelectorAll("input");
    xIn.value = row.x;
    yIn.value = row.y;
    xIn.addEventListener("input", () => { row.x = xIn.value; xIn.classList.remove("bad"); });
    yIn.addEventListener("input", () => { row.y = yIn.value; yIn.classList.remove("bad"); });
    [xIn, yIn].forEach((inp) =>
      inp.addEventListener("keydown", (e) => { if (e.key === "Enter") trySolve(); })
    );

    tr.querySelector(".remove").addEventListener("click", () => {
      if (tr.classList.contains("leaving")) return;
      if (rows.length <= MIN_POINTS) {
        showError(`You need at least ${MIN_POINTS} points.`);
        return;
      }
      const finish = () => {
        rows.splice(rows.indexOf(row), 1);
        markCustom();
        renderRows(null);
        clearError();
      };
      tr.classList.remove("enter");
      tr.classList.add("leaving");
      if (reduced) finish();
      else setTimeout(finish, 220);
    });
    frag.appendChild(tr);
  });
  els.body.replaceChildren(frag);
  els.table.classList.toggle("labeled", rows.some((r) => r.label));
  updateCount();
}

/* "7 points -> degree 6" under the table, plus a hint when the set is big */
// updates the 'N points -> degree N-1' text
function updateCount() {
  const n = rows.length;
  syncDegree();
  if (fit.mode === "fit") {
    let t = `${n} points \u2192 best-fit curve of degree ${fit.degree}`;
    if (fit.degree >= n - 1 && n > 1) t += ". At this degree the curve has to go through every point.";
    document.getElementById("point-count").textContent = t;
    return;
  }
  let text = `${n} points \u2192 degree ${n - 1}`;
  if (n > FULL_STEPS_MAX) text += ". That is a lot of points, so the row operations are shortened (the answer is still exact).";
  else if (n > LONG_LIST) text += ". Big sets work, but the curve can swing a lot between the dots.";
  document.getElementById("point-count").textContent = text;
}

/* once the user edits a built-in set it becomes their own data */
// highest degree we allow for n points
function maxDegree(n) {
  return Math.max(1, Math.min(MAX_FIT_DEGREE, n - 1));
}

// keeps fit.degree inside its limits and updates the - 2 + picker
function syncDegree() {
  const top = maxDegree(rows.length);
  fit.degree = Math.min(top, Math.max(1, fit.degree));
  const out = document.getElementById("degree-out");
  if (!out) return;
  out.textContent = fit.degree;
  document.getElementById("degree-minus").disabled = fit.degree <= 1;
  document.getElementById("degree-plus").disabled = fit.degree >= top;
  const shape = SHAPES[fit.degree + 1] || "";
  const warn = fit.degree >= 4 ? " Higher degrees can wiggle between the points, so 2 or 3 is usually enough for a trend." : "";
  document.getElementById("degree-hint").textContent = (shape ? `Degree ${fit.degree} is ${shape}.` : "") + warn;
}

// sets the method (and degree) and updates the radios. used by the history too
function setMethod(mode, degree) {
  fit.mode = mode === "fit" ? "fit" : "through";
  if (degree) fit.degree = Number(degree) || fit.degree;
  const radio = document.querySelector(`input[name="method"][value="${fit.mode}"]`);
  if (radio) radio.checked = true;
  document.getElementById("degree-row").hidden = fit.mode !== "fit";
  updateCount();
}

// METHOD picker: radios and the - + degree buttons
function methodInit() {
  document.querySelectorAll('input[name="method"]').forEach((r) => {
    r.addEventListener("change", () => setMethod(r.value));
  });
  document.getElementById("degree-minus").addEventListener("click", () => { fit.degree--; updateCount(); });
  document.getElementById("degree-plus").addEventListener("click", () => { fit.degree++; updateCount(); });
  setMethod(fit.mode);
}

// when the user edits a row the label changes to 'My own points'
function markCustom() {
  if (dd.key !== "custom") {
    setDataset("custom");
    els.note.textContent = DATASETS.custom.note;
    rows.forEach((r) => { r.label = ""; });
    els.table.classList.remove("labeled");
    els.body.querySelectorAll(".idx").forEach((td, i) => { td.innerHTML = `P<sub>${i + 1}</sub>`; });
  }
}

// error message under the table (it shakes)
function showError(msg) {
  els.error.textContent = msg;
  els.error.classList.remove("shake");
  void els.error.offsetWidth;
  els.error.classList.add("shake");
}
// hides the error
function clearError() { els.error.textContent = ""; }

els.body.addEventListener("input", markCustom);

els.add.addEventListener("click", () => {
  rows.push({ x: "", y: "" });
  markCustom();
  renderRows(rows.length - 1);
  clearError();
  const inputs = els.body.querySelectorAll("input");
  inputs[inputs.length - 2].focus();
});

els.clear.addEventListener("click", () => {
  rows = [0, 1, 2].map(() => ({ x: "", y: "" }));
  markCustom();
  renderRows("all");
  els.output.hidden = true;
  clearError();
});

/* ---------- paste many points at once ----------
   One point per line: "3, 7.5" or "3 7.5" or "(3, 7.5)". Two columns
   copied from a spreadsheet work too, since those come with a tab. */
// paste box (lots of points at once)
const pasteEls = {
  box: document.getElementById("paste-box"),
  add: document.getElementById("paste-add"),
  msg: document.getElementById("paste-msg"),
};

// reads pasted text, one point per line, 'x, y' or 'x y'
function parsePasted(text) {
  const pts = [];
  const lines = text.split(/\r?\n/);
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (!line) continue; /* blank lines are fine */
    const parts = line.replace(/[()\[\]]/g, " ").split(/[\s,;]+/).filter(Boolean);
    if (parts.length !== 2 || !parseNumber(parts[0]) || !parseNumber(parts[1])) {
      return { error: `Line ${i + 1} needs two numbers, like "3, 7.5".` };
    }
    pts.push({ x: parts[0], y: parts[1] });
  }
  if (!pts.length) return { error: "Paste at least one point first." };
  return { pts };
}

pasteEls.add.addEventListener("click", () => {
  const got = parsePasted(pasteEls.box.value);
  pasteEls.msg.classList.toggle("bad", !!got.error);
  if (got.error) {
    pasteEls.msg.textContent = got.error;
    return;
  }
  markCustom();
  /* empty rows would just be in the way, so the pasted points replace them */
  rows = rows.filter((r) => r.x.trim() || r.y.trim());
  rows.push(...got.pts.map((p) => ({ x: p.x, y: p.y })));
  while (rows.length < MIN_POINTS) rows.push({ x: "", y: "" });
  renderRows("all");
  clearError();
  pasteEls.box.value = "";
  pasteEls.msg.textContent = `Added ${got.pts.length} point${got.pts.length > 1 ? "s" : ""}. You now have ${rows.length}.`;
});

/* ============================================================
   6. Writing the math
   ============================================================ */

/* n = how many unknowns there are (the lessons always have 4) */
// writes the letter in italic
const letter = (i, n = LETTERS.length) => `<i>${coefName(i, n)}</i>`;

/* Each term is wrapped in <span class="t"> so that on a narrow screen
   a long equation breaks between terms instead of scrolling sideways. */
// joins the terms with + or - and puts the sign in the right place
function joinTerms(bodies, negatives = []) {
  return bodies
    .map((body, i) => {
      const neg = negatives[i];
      return i === 0
        ? `<span class="t">${neg ? MINUS : ""}${body}</span>`
        : `<span class="t">${neg ? MINUS : "+"} ${body}</span>`;
    })
    .join(" ");
}

/* a + b - 2c ...  from a list of coefficients (zeros are skipped) */
// writes a line like ax + by + cz = d
function linearHTML(coefs) {
  const bodies = [];
  const negs = [];
  coefs.forEach((c, i) => {
    if (c.isZero()) return;
    const name = letter(i, coefs.length);
    bodies.push(
      c.abs().eq(new Frac(1n))
        ? name
        : c.isInt()
          ? `${c.abs().n}${name}`
          : `(${fixMinus(fraction(c.abs()))})${name}`
    );
    negs.push(c.isNeg());
  });
  return bodies.length ? joinTerms(bodies, negs) : "0";
}

/* a(4)^3 + b(4)^2 + c(4) + d   (before simplifying, like in the notes) */
// the line where x is replaced by the number, before it is simplified
function substitutionHTML(xText, degree) {
  const x = fixMinus(xText.trim());
  const parts = [];
  for (let i = 0; i <= degree; i++) {
    const k = degree - i;
    const name = letter(i, degree + 1);
    if (k === 0) parts.push(name);
    else if (k === 1) parts.push(`${name}(<span class="pt">${x}</span>)`);
    else parts.push(`${name}(<span class="pt">${x}</span>)<sup>${k}</sup>`);
  }
  return joinTerms(parts);
}

/* ax^3 + bx^2 + cx + d  with the letters.
   With more than 12 terms it shows the first three, "...", and the last two. */
// the general form P(x) = ax^3 + bx^2 + cx + d
function generalFormHTML(degree) {
  const n = degree + 1;
  const term = (i) => {
    const k = degree - i;
    const name = letter(i, n);
    if (k === 0) return name;
    if (k === 1) return `${name}<i>x</i>`;
    return `${name}<i>x</i><sup>${k}</sup>`;
  };
  const all = Array.from({ length: n }, (_, i) => i);
  const head = `<span class="t"><i>P</i>(<i>x</i>) =</span> `;
  if (n <= LONG_LIST) return head + joinTerms(all.map(term));
  return head + joinTerms(all.slice(0, 3).map(term)) +
    ' <span class="t">+ &#8943; +</span> ' + joinTerms(all.slice(-2).map(term));
}

/* one number in the final polynomial. Whole numbers up to 15 digits stay
   exact; bigger ones (they happen with lots of points) are shown like 9.514e+28 */
// formats one number inside the polynomial
function polyNumber(abs) {
  if (abs.isInt()) {
    const text = abs.n.toString();
    return text.length <= 15 ? text : trimZeros(abs.toNumber().toPrecision(4));
  }
  return decimal(abs);
}

/* the final polynomial with the real numbers */
// writes the final polynomial
function polynomialHTML(coefs) {
  const degree = coefs.length - 1;
  const bodies = [];
  const negs = [];
  coefs.forEach((c, i) => {
    if (c.isZero()) return;
    const k = degree - i;
    const abs = c.abs();
    const num = polyNumber(abs);
    let term = abs.eq(new Frac(1n)) && k > 0 ? "" : num;
    if (k === 1) term += "<i>x</i>";
    else if (k > 1) term += `<i>x</i><sup>${k}</sup>`;
    bodies.push(term);
    negs.push(c.isNeg());
  });
  const rhs = bodies.length ? joinTerms(bodies, negs) : "0";
  return `<span class="t"><i>P</i>(<i>x</i>) =</span> ${rhs}`;
}

/* [x^degree, ..., x^1, x^0]. Built by multiplying one step at a time, which
   is much faster than calling pow() for every power when there are many points. */
// x^0, x^1, x^2... for one point (the row of the matrix)
function powersOf(x, degree) {
  const list = new Array(degree + 1);
  let p = new Frac(1n);
  for (let k = 0; k <= degree; k++) {
    list[degree - k] = p;
    p = p.mul(x);
  }
  return list;
}

/* One equation block, like in the notes: P(x) = ... line, then the boxed
   simplified equation with its circled number. cls = extra classes. */
// one boxed + numbered equation, with its own pen color
function eqBlockHTML(xText, yText, i, degree, cls, row = null) {
  const y = parseNumber(yText);
  row = row || powersOf(parseNumber(xText), degree);
  const xs = fixMinus(xText.trim());
  const ys = fixMinus(yText.trim());
  return `
      <div class="eq-block ${cls} ink-${i % 8}" style="--i:${i}">
        <div class="eq-line"><span class="t"><i>P</i>(<span class="pt">${xs}</span>) =</span> ${substitutionHTML(xText, degree)} <span class="t">= ${ys}</span></div>
        <div class="eq-row">
          <div class="eq-box">${linearHTML(row)} <span class="t">= ${show(y)}</span></div>
          <span class="eq-num">${i + 1}</span>
        </div>
      </div>`;
}

/* prev = the matrix before this step, so changed cells can flash */
// draws a matrix. the cells that changed flash yellow
function matrixHTML(M, highlight = -1, prev = null) {
  const n = M.length;
  let html = `<div class="matrix-wrap"><table class="matrix"><thead><tr>`;
  for (let j = 0; j < n; j++) html += `<th>${coefName(j, n)}</th>`;
  html += `<th class="rhs">=</th></tr></thead><tbody>`;
  M.forEach((row, r) => {
    html += `<tr${r === highlight ? ' class="hl"' : ""}>`;
    row.forEach((v, j) => {
      const changed = prev && !prev[r][j].eq(v);
      const cls = [j === n ? "rhs" : "", changed ? "chg" : ""].filter(Boolean).join(" ");
      const exact = v.isInt() ? "" : ` title="${fixMinus(fraction(v))}"`;
      html += `<td${cls ? ` class="${cls}"` : ""}${exact}>${show(v)}</td>`;
    });
    html += "</tr>";
  });
  return html + "</tbody></table></div>";
}

/* ============================================================
   7. Solving (Gauss-Jordan elimination, step by step)
   ============================================================ */

// THE SOLVER. Gauss-Jordan row operations, and it remembers every step
// so the page can show each matrix like the notes
function gaussJordan(M) {
  const n = M.length;
  const steps = [];
  const snap = () => M.map((r) => r.slice());

  for (let col = 0; col < n; col++) {
    let p = col;
    while (p < n && M[p][col].isZero()) p++;
    if (p === n) return { ok: false, steps };

    if (p !== col) {
      [M[p], M[col]] = [M[col], M[p]];
      /* kind, col, a, b: extra info so the walkthrough can explain the step in words */
      steps.push({ kind: "swap", col, a: col, b: p, text: `Swap R${col + 1} and R${p + 1}`, m: snap(), hl: col });
    }

    const pivot = M[col][col];
    if (!pivot.eq(new Frac(1n))) {
      M[col] = M[col].map((v) => v.div(pivot));
      steps.push({
        kind: "scale",
        col,
        r: col,
        pivot,
        text: `R${col + 1} \u2190 R${col + 1} \u00f7 ${show(pivot)}`,
        m: snap(),
        hl: col,
      });
    }

    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const f = M[r][col];
      if (f.isZero()) continue;
      M[r] = M[r].map((v, j) => v.sub(f.mul(M[col][j])));
      const sign = f.isNeg() ? "+" : "\u2212";
      steps.push({
        kind: "elim",
        col,
        r,
        f,
        text: `R${r + 1} \u2190 R${r + 1} ${sign} ${show(f.abs())} \u00b7 R${col + 1}`,
        m: snap(),
        hl: r,
      });
    }
  }
  return { ok: true, steps };
}

/* ============================================================
   7b. The walkthrough: every row operation explained in words
   (it goes inside the Solution card, under the final polynomial)
   ============================================================ */

// a number for the sentences: whole numbers and short fractions stay exact
function sayNum(f) {
  if (f.isInt()) {
    const t = f.n.toString();
    return fixMinus(t.length <= 15 ? t : decimal(f));
  }
  const fr = fraction(f);
  return fixMinus(fr.length <= 14 ? fr : decimal(f));
}

// same, but negatives get brackets so "5 - (-3)" is easy to read
const bracket = (f) => (f.isNeg() ? `(${sayNum(f)})` : sayNum(f));

// one matrix row written as an equation, like  3a + 2b = 7
const wkRow = (row, k) =>
  `<span class="wk-eq">${linearHTML(row.slice(0, k))} <span class="t">= ${sayNum(row[k])}</span></span>`;

// WALKTHROUGH for the matrix way (through every point, or best fit).
// o = { fitting, n, k, matrix, steps, coefs }
function walkthroughHTML(o) {
  const { fitting, n, k, matrix, steps, coefs } = o;
  const R = (r) => `<b>R${r + 1}</b>`;
  const nm = (i) => `<i>${coefName(i, k)}</i>`;

  let html = `<div class="walk"><h4 class="walk-title">How we got the answer</h4>`;

  /* where the starting rows come from */
  html += fitting
    ? `<p class="wk-intro">A best-fit curve cannot touch every point, so the ${n} equations (one per point) cannot all be true at once.
        To find the best compromise we multiply both sides by the transpose of the matrix. That gives the <b>normal equations</b>:
        ${k} equations for ${k} unknowns, where every number is a sum over all ${n} points.
        For example, ${R(0)} is ${wkRow(matrix[0], k)}.</p>`
    : `<p class="wk-intro">Each point gave one equation, so each row of the starting matrix is one equation: the numbers in front of
        ${unknownList(k)}, then <i>= y</i>. For example, ${R(0)} is ${wkRow(matrix[0], k)}.</p>`;

  /* the plan */
  html += `<p class="wk-intro"><b>The plan.</b> We want every row to say just one letter equals one number, like ${nm(0)} = 3.
      We work one column at a time. First we make the <b>pivot</b> (the number on the diagonal) equal to 1.
      Then we use that row to turn every other number in the column into 0.
      We only use three moves: swap two rows, divide a row by a number, or subtract a multiple of one row from another.
      None of them change the answer.</p>`;

  /* one box per column, with a sentence for every step */
  const buildGroups = () => {
    let out = "";
    for (let col = 0; col < k; col++) {
      const list = [];
      steps.forEach((s, i) => { if (s.col === col) list.push(i); });
      const hasScale = list.some((i) => steps[i].kind === "scale");
      let pivotNoted = false;
      const pivotNote = `<p class="wk-say">The pivot in ${R(col)} (the number under ${nm(col)}) is already 1, so we keep it.</p>`;

      out += `<div class="wk-group ink-${col % 8}"><h5 class="wk-col-title">Column ${nm(col)}</h5>`;

      list.forEach((i) => {
        const s = steps[i];
        const before = i === 0 ? matrix : steps[i - 1].m;
        let say = "";
        let rows = "";

        if (s.kind === "swap") {
          say = `Look at column ${nm(col)}. The pivot spot in ${R(s.a)} is 0, and we cannot use 0 to clear anything.
                 ${R(s.b)} has a number there that is not 0, so swap ${R(s.a)} and ${R(s.b)}.`;
          rows = `<div><span class="wk-lbl">${R(s.a)} is now</span> ${wkRow(s.m[s.a], k)}</div>
                  <div><span class="wk-lbl">${R(s.b)} is now</span> ${wkRow(s.m[s.b], k)}</div>`;
        } else if (s.kind === "scale") {
          say = `The pivot in ${R(s.r)} is ${sayNum(s.pivot)}, but we want it to be 1.
                 So divide every number in ${R(s.r)} by ${sayNum(s.pivot)}.`;
          rows = `<div><span class="wk-lbl">${R(s.r)} was</span> ${wkRow(before[s.r], k)}</div>
                  <div><span class="wk-lbl">${R(s.r)} is now</span> ${wkRow(s.m[s.r], k)}</div>`;
        } else {
          if (!hasScale && !pivotNoted) { out += pivotNote; pivotNoted = true; }
          const neg = s.f.isNeg();
          const fa = s.f.abs();
          const op = neg ? "+" : "\u2212";
          const rhsBefore = before[s.r][k];
          const rhsPivot = s.m[s.col][k];
          say = `In ${R(s.r)}, the number under ${nm(col)} is ${sayNum(s.f)}, but we want 0.
                 So ${neg ? "add" : "subtract"} ${sayNum(fa)} \u00d7 ${R(s.col)} ${neg ? "to" : "from"} ${R(s.r)}, number by number across the whole row.
                 Under ${nm(col)} that gives ${sayNum(s.f)} ${op} ${sayNum(fa)} \u00d7 1 = 0.
                 The right-hand side changes too: ${sayNum(rhsBefore)} ${op} ${sayNum(fa)} \u00d7 ${bracket(rhsPivot)} = ${sayNum(s.m[s.r][k])}.`;
          rows = `<div><span class="wk-lbl">${R(s.r)} was</span> ${wkRow(before[s.r], k)}</div>
                  <div><span class="wk-lbl">${R(s.r)} is now</span> ${wkRow(s.m[s.r], k)}</div>`;
        }

        out += `<div class="wk-step">
            <p class="wk-head"><span class="wk-n">${i + 1}</span><span class="wk-op">${s.text}</span></p>
            <p class="wk-say">${say}</p>
            <div class="wk-rows">${rows}</div>
          </div>`;
      });

      if (!hasScale && !pivotNoted) out += pivotNote;
      if (!list.length) out += `<p class="wk-say">Nothing to do here: column ${nm(col)} is already finished.</p>`;

      out += `<p class="wk-done"><span class="ok">\u2713</span> Column ${nm(col)} is finished: ${R(col)} has a 1 under ${nm(col)}, and every other row has a 0 there.</p>`;
      if (list.length && k <= 8) {
        const prevM = list[0] === 0 ? matrix : steps[list[0] - 1].m;
        out += `<p class="wk-lbl">The matrix after this column</p>${matrixHTML(steps[list[list.length - 1]].m, -1, prevM)}`;
      }
      out += `</div>`;
    }
    return out;
  };

  if (!steps.length) {
    html += `<p class="wk-say">The matrix already had 1s on the diagonal and 0s everywhere else, so no row operations were needed.</p>`;
  } else if (steps.length > 60) {
    html += lazyDetails(`Show every step explained (${steps.length.toLocaleString("en-US")})`, buildGroups);
  } else {
    html += buildGroups();
  }

  /* reading the answer off the finished matrix */
  html += `<div class="wk-group wk-final"><h5 class="wk-col-title">Reading the answer</h5>
      <p class="wk-say">Now every row says one letter equals one number, so we just read them off:</p>
      <ul class="wk-read">` +
    coefs
      .slice(0, 24)
      .map((c, i) => `<li>${R(i)} says ${nm(i)} = <b>${sayNum(c)}</b></li>`)
      .join("") +
    (k > 24 ? `<li>\u2026 and so on for the other ${k - 24} unknowns.</li>` : "") +
    `</ul>
      <p class="wk-say">Put these numbers back into <i>P</i>(<i>x</i>) and you get the polynomial at the top of this card.
      ${fitting
        ? "It does not touch every point. It is the curve that makes the total squared error as small as possible."
        : "The check below puts every x back in to prove it hits every y."}</p></div></div>`;
  return html;
}

// WALKTHROUGH for big sets (Newton's divided differences, no row operations)
function walkthroughNewtonHTML(n) {
  return `<div class="walk"><h4 class="walk-title">How we got the answer</h4>
    <p class="wk-intro">With ${n} points, row operations would take about ${(n * n).toLocaleString("en-US")} steps, too many to read.
      So the solver uses another method that gives the very same polynomial (only one polynomial of degree ${n - 1} goes through ${n} points).
      It works in three stages, always with exact fractions:</p>
    <ol class="wk-list">
      <li><b>Divided differences.</b> Start with the y values. Then take the difference between neighbours and divide by the gap between their x values,
        like (<i>y</i><sub>2</sub> \u2212 <i>y</i><sub>1</sub>) \u00f7 (<i>x</i><sub>2</sub> \u2212 <i>x</i><sub>1</sub>). Repeat on the new list, again and again, until one number is left.
        The first number of every list is a Newton coefficient.</li>
      <li><b>Newton form.</b> Use them to write
        <span class="wk-eq"><i>P</i>(<i>x</i>) = <i>c</i><sub>0</sub> + <i>c</i><sub>1</sub>(<i>x</i> \u2212 <i>x</i><sub>1</sub>) + <i>c</i><sub>2</sub>(<i>x</i> \u2212 <i>x</i><sub>1</sub>)(<i>x</i> \u2212 <i>x</i><sub>2</sub>) + \u22ef</span>.
        This already goes through every point, because each new term is 0 at all the points before it.</li>
      <li><b>Expand.</b> Multiply the brackets out one at a time and collect the powers of <i>x</i>. The numbers in front of each power are the unknowns you see above.</li>
    </ol>
    <p class="wk-say">The check below puts every x back in to prove the polynomial hits every y.</p></div>`;
}

/* Newton's divided differences. It finds the same polynomial as the matrix
   method, but with about n*n fraction operations instead of n*n*n, so it is
   the one we use when there are lots of points (no row operations to show).
   Exact fractions all the way, nothing is rounded.
   Returns the coefficients, highest power first (same order as a, b, c, d). */
// gives the browser a breath so the page doesn't freeze on big sets
const pause = () => new Promise((resolve) => setTimeout(resolve, 0));

// faster way for very big sets (Newton divided differences)
// same answer, no row operations to show
async function newtonCoefs(pts, onProgress) {
  const n = pts.length;
  const xs = pts.map((p) => p.x);
  const dd = pts.map((p) => p.y); /* divided differences, worked out in place */

  for (let j = 1; j < n; j++) {
    for (let i = n - 1; i >= j; i--) dd[i] = dd[i].sub(dd[i - 1]).div(xs[i].sub(xs[i - j]));
    if (j % 3 === 0) { onProgress(0.4 * (j / n)); await pause(); } /* let the page breathe */
  }

  /* turn the Newton form into plain powers of x, one bracket at a time.
     poly[i] is the coefficient of x^i (lowest power first for now) */
  let poly = [dd[n - 1]];
  for (let k = n - 2; k >= 0; k--) {
    const next = [];
    for (let i = 0; i <= poly.length; i++) next.push(new Frac(0n));
    for (let i = 0; i < poly.length; i++) {
      next[i + 1] = next[i + 1].add(poly[i]);        /* poly * x */
      next[i] = next[i].sub(poly[i].mul(xs[k]));     /* poly * (-xk) */
    }
    next[0] = next[0].add(dd[k]);
    poly = next;
    if (k % 3 === 0) { onProgress(0.4 + 0.15 * (1 - k / n)); await pause(); }
  }
  return poly.reverse();
}

/* ============================================================
   8. Solve button
   ============================================================ */

/* The row operations are drawn a few at a time, so 30 points don't make
   hundreds of big matrices appear at once. */
// 'Show more' buttons for long lists of steps
const STEP_CHUNK = 20;
// what the 'Show more' buttons need
let stepStore = null; /* what the "Show more" buttons need */

/* A <details> that only builds its inside when you open it.
   builders are remembered here by id and cleared on every new solve. */
// details boxes that only build their content when opened
const lazyBuilders = new Map();
let lazyCount = 0;

// a folded box that is filled in only when you open it (saves time)
function lazyDetails(summary, build, open = false) {
  const id = "lz" + lazyCount++;
  lazyBuilders.set(id, build);
  return `<details data-lazy="${id}"${open ? ' data-built="1" open' : ""}><summary>${summary}</summary>` +
    `<div class="lazy-body">${open ? build() : ""}</div></details>`;
}

/* "toggle" doesn't bubble, so we listen while it travels down (the true) */
els.output.addEventListener("toggle", (e) => {
  const box = e.target;
  if (!box.matches || !box.matches("details[data-lazy]") || !box.open || box.dataset.built) return;
  box.dataset.built = "1";
  box.querySelector(".lazy-body").innerHTML = lazyBuilders.get(box.dataset.lazy)();
}, true);

/* the buttons under the row operations.
   "Show all" is only offered when what is left is small enough for the page
   to handle: 30 points would be about 900 matrices, nearly a million table
   cells, and that crashes the browser tab. */
// past this many cells we stop drawing everything
const SHOW_ALL_CELLS = 150000;

// the 'Show more steps' button
function moreStepsHTML() {
  const left = stepStore.steps.length - stepStore.shown;
  if (left <= 0) return "";
  const canShowAll = left > STEP_CHUNK && left * stepStore.cells <= SHOW_ALL_CELLS;
  return `<button type="button" class="btn ghost small" data-more="chunk"><span class="lbl">Show ${Math.min(STEP_CHUNK, left)} more</span></button>` +
    (canShowAll ? ` <button type="button" class="btn ghost small" data-more="all"><span class="lbl">Show all (${left.toLocaleString("en-US")} left)</span></button>` : "") +
    `<span class="more-count">${stepStore.shown.toLocaleString("en-US")} of ${stepStore.steps.length.toLocaleString("en-US")} shown</span>`;
}

els.output.addEventListener("click", (e) => {
  const btn = e.target.closest("[data-more]");
  if (!btn || !stepStore) return;
  const total = stepStore.steps.length;
  const upto = btn.dataset.more === "all" ? total : Math.min(total, stepStore.shown + STEP_CHUNK);
  let html = "";
  for (let i = stepStore.shown; i < upto; i++) html += stepStore.item(stepStore.steps[i], i, "in");
  document.getElementById("steps-list").insertAdjacentHTML("beforeend", html);
  stepStore.shown = upto;
  document.getElementById("steps-more").innerHTML = moreStepsHTML();
});

/* Returns true when it worked, so the button can celebrate.
   It is async only so that very big sets can pause now and then and keep
   the page responsive; small sets never actually wait. */
// MAIN FUNCTION. reads the table, builds the equations, solves,
// writes the steps, the answer, the check, then draws the graph
async function solve() {
  clearError();
  els.body.querySelectorAll("input").forEach((i) => i.classList.remove("bad"));

  /* read and check the input */
  const trs = els.body.querySelectorAll("tr");
  const pts = [];
  let firstBad = null;

  rows.forEach((row, i) => {
    const x = parseNumber(row.x);
    const y = parseNumber(row.y);
    const [xIn, yIn] = trs[i].querySelectorAll("input");
    if (!x) { xIn.classList.add("bad"); firstBad = firstBad || xIn; }
    if (!y) { yIn.classList.add("bad"); firstBad = firstBad || yIn; }
    pts.push({ x, y, xText: row.x, yText: row.y });
  });

  if (firstBad) {
    showError("Every box needs a number, like 3, -1.5 or 7/4.");
    firstBad.focus();
    return false;
  }

  /* through every point: two points with the same x can't both be on a polynomial.
     (best-fit is fine with repeated x, like two readings on the same day)
     A map finds that in one pass, however many points there are. */
  const fitting = fit.mode === "fit";
  const seen = new Map();
  for (let i = 0; i < pts.length; i++) {
    const key = pts[i].x.n + "/" + pts[i].x.d;
    if (seen.has(key) && !fitting) {
      showError(`P${seen.get(key) + 1} and P${i + 1} have the same x. A polynomial can only give one y for each x, so change or remove one of them.`);
      return false;
    }
    seen.set(key, i);
  }

  const n = pts.length; /* number of points */
  const degree = fitting ? Math.min(fit.degree, maxDegree(n)) : n - 1;
  const k = degree + 1; /* number of unknowns (a, b, c...) */
  if (fitting && seen.size < k) {
    showError(`A degree ${degree} curve needs at least ${k} different x values, but there are only ${seen.size}. Lower the degree or add points.`);
    return false;
  }
  const big = n > SLOW_AT;
  const progress = (f) => { if (big) els.solveLabel.textContent = `Solving\u2026 ${Math.round(f * 100)}%`; };

  lazyBuilders.clear();
  stepStore = null;

  /* ----- setup ----- */
  document.getElementById("setup-text").innerHTML = fitting
    ? `Given <b>${n}</b> points, we look for the degree <b>${degree}</b> polynomial that fits them best (least squares). It will not touch every point. It stays as close as possible to all of them. That is ${k} unknowns: ${unknownList(k)}.`
    : `Given <b>${n}</b> points, the polynomial that goes through all of them has degree <b>${degree}</b> (that is ${n} unknowns: ${unknownList(n)}).`;
  document.getElementById("eq-note").textContent = fitting
    ? `Every point wants P(x) = y. With ${n} points and only ${k} unknowns these equations cannot all be exactly true, so we find the best compromise.`
    : "Every point has to satisfy P(x) = y, so each one gives us an equation.";
  document.getElementById("solve-note").innerHTML = fitting
    ? `Multiply both sides by the transpose of the matrix (A<sup>T</sup>A <i>x</i> = A<sup>T</sup><i>y</i>). These are the <b>normal equations</b>. They have as many equations as unknowns, so Gauss-Jordan elimination solves them exactly. Cells that just changed flash yellow.`
    : "We have as many equations as unknowns, so we can solve them with row operations (Gauss-Jordan elimination). Each row is one boxed equation from above. Cells that just changed flash yellow.";
  document.getElementById("general-form").innerHTML = generalFormHTML(degree);

  /* ----- one equation per point ----- */
  const powerRows = pts.map((p) => powersOf(p.x, degree)); /* x^degree ... x^0 for each point */
  const eqAll = (cls) => pts.map((p, i) => eqBlockHTML(p.xText, p.yText, i, degree, cls, powerRows[i])).join("");

  /* up to 60 equations are just shown; past that they start folded away */
  document.getElementById("equations-out").innerHTML = n <= BIG_EQ_MAX
    ? eqAll("reveal")
    : lazyDetails(`Show all ${n} equations`, () => eqAll("in"));

  document.getElementById("solve-vars").innerHTML = unknownList(k);

  /* ----- solve ----- */
  let coefs;
  let stepsHTML;
  let walkHTML = ""; /* the plain-language walkthrough inside the Solution card */
  const startMatrix = () => powerRows.map((r, i) => r.concat([pts[i].y]));

  if (fitting || n <= FULL_STEPS_MAX) {
    /* the matrix way, with every row operation.
       best-fit: first build the normal equations (A^T A | A^T y), which is only k by k+1 */
    let matrix;
    if (fitting) {
      matrix = [];
      for (let i = 0; i < k; i++) {
        const line = [];
        for (let j = 0; j <= k; j++) line.push(new Frac(0n));
        matrix.push(line);
      }
      for (let r = 0; r < n; r++) {
        const row = powerRows[r];
        for (let i = 0; i < k; i++) {
          for (let j = 0; j < k; j++) matrix[i][j] = matrix[i][j].add(row[i].mul(row[j]));
          matrix[i][k] = matrix[i][k].add(row[i].mul(pts[r].y));
        }
        if (big && r % 20 === 19) { progress(0.5 * (r / n)); await pause(); }
      }
    } else {
      matrix = startMatrix();
    }
    const work = matrix.map((r) => r.slice());
    const result = gaussJordan(work);

    if (!result.ok) {
      showError(fitting
        ? `A degree ${degree} curve can't be fitted to these points. Try a lower degree.`
        : "These points can't be solved. Check the numbers and try again.");
      return false;
    }
    coefs = work.map((r) => r[k]);
    walkHTML = walkthroughHTML({ fitting, n, k, matrix, steps: result.steps, coefs });

    const total = result.steps.length;
    const item = (s, i, cls) => {
      const prev = i === 0 ? matrix : result.steps[i - 1].m;
      return `
        <div class="step ${cls}">
          <p class="step-title">${i + 1}. ${s.text}</p>
          ${matrixHTML(s.m, s.hl, prev)}
        </div>`;
    };
    const first = Math.min(total, STEP_CHUNK);
    stepStore = { steps: result.steps, shown: first, item, cells: k * (k + 1) };

    let firstHTML = "";
    for (let i = 0; i < first; i++) firstHTML += item(result.steps[i], i, "reveal");

    stepsHTML = `
      <div class="step reveal">
        <p class="step-title">${fitting ? "Start: the normal equations (A<sup>T</sup>A | A<sup>T</sup>y)" : "Start (each row is one boxed equation)"}</p>
        ${matrixHTML(matrix)}
      </div>
      <details${total <= 12 ? " open" : ""}>
        <summary>Row operations (${total.toLocaleString("en-US")})</summary>
        <div id="steps-list">${firstHTML}</div>
        <p class="more-steps" id="steps-more">${moreStepsHTML()}</p>
      </details>
      <div class="step reveal">
        <p class="step-title">Done. Each row now reads <i>variable</i> = <i>number</i>.</p>
        ${matrixHTML(work)}
      </div>`;
  } else {
    /* lots of points: Newton's method, no row operations to show */
    coefs = await newtonCoefs(pts, progress);
    walkHTML = walkthroughNewtonHTML(n);
    stepsHTML = `
      <p class="note">With ${n} points there would be about ${(n * n).toLocaleString("en-US")} row operations, too many to read one by one.
        So for big sets the solver uses Newton's divided differences instead. It still works with exact fractions and
        finds the very same polynomial.</p>` +
      lazyDetails("Show the matrix (every row is one equation)", () => matrixHTML(startMatrix()));
  }
  document.getElementById("matrix-steps").innerHTML = stepsHTML;

  /* ----- answer ----- */
  lastCoefs = coefs;
  lastMode = fitting ? "fit" : "through";
  curveMode = lastMode;
  /* the line under the final polynomial says which method made it */
  finalMethodText = fitting
    ? `Best-fit curve (least squares), degree ${degree}, from ${n} points.`
    : `Passes through all ${n} points (interpolation).`;
  const xNums = pts.map((p) => p.x.toNumber());
  lastXRange = [Math.min(...xNums), Math.max(...xNums)];
  predictions.length = 0;
  const preset = DATASETS[dd.key] && DATASETS[dd.key].predict;
  if (preset) preset.forEach((p) => addPrediction(String(p.x), p.label));
  renderPredictions();
  predEls.error.textContent = "";

  /* style="--i" is the animation delay step; capped so card 80 doesn't wait 7 seconds.
     Numbers of a million or more are shown short (like 1.254e+30) so they don't wrap
     in the middle of the digits. The exact value is still there, under the
     number or as a tooltip when it is very long. */
  document.getElementById("answer-values").innerHTML =
    `<div class="values">` +
    coefs.map((c, i) => {
      const value = c.toNumber();
      const compact = Math.abs(value) >= 1e6;
      const shown = compact ? fixMinus(trimZeros(value.toPrecision(6))) : show(c);
      const approx = c.isInt() && !compact ? "=" : "\u2248";
      const frac = c.isInt() ? (compact ? fixMinus(c.n.toString()) : "") : fixMinus(fraction(c));
      const exact = frac && frac.length <= 40 ? `<small>= ${frac}</small>` : "";
      const tip = frac.length > 40 ? ` title="Exact value: ${frac}"` : "";
      /* count-up works on plain decimals only (not 1.2e-7 style numbers) */
      const dec = /e/i.test(shown) ? -1 : (shown.split(".")[1] || "").length;
      return `<div class="value" style="--i:${Math.min(i, 14)}"${tip}>${letter(i, k)} ${approx} <span class="num" data-v="${value}" data-dec="${dec}">${shown}</span>${exact}</div>`;
    }).join("") + `</div>`;

  document.getElementById("answer-poly").innerHTML = polynomialHTML(coefs);
  document.getElementById("walkthrough").innerHTML = walkHTML;


  /* ----- check ----- */
  let fitInfo = "";
  if (fitting) {
    /* best-fit: how far is each point from the curve? SSE, RMSE and R^2 */
    let sse = new Frac(0n);
    let sumY = new Frac(0n);
    pts.forEach((p) => { sumY = sumY.add(p.y); });
    const mean = sumY.div(new Frac(BigInt(n)));
    let sst = new Frac(0n);
    let lines = "";
    for (let i = 0; i < n; i++) {
      const p = pts[i];
      const fitted = evalPoly(coefs, p.x);
      const err = p.y.sub(fitted);
      sse = sse.add(err.mul(err));
      const dev = p.y.sub(mean);
      sst = sst.add(dev.mul(dev));
      lines += `<li style="--i:${Math.min(i, 14)}"><span class="off">&bull;</span> <i>P</i>(${fixMinus(p.xText.trim())}) = ${show(fitted)} <span class="off">(y = ${show(p.y)}, off by ${show(err)})</span></li>`;
      if (big && i % 4 === 3) { progress(0.55 + 0.45 * (i / n)); await pause(); }
    }
    const sseN = sse.toNumber();
    const rmse = Math.sqrt(sseN / n);
    const r2 = sst.isZero() ? 1 : 1 - sseN / sst.toNumber();
    const r2Text = trimZeros(r2.toFixed(4));
    fitInfo = `R\u00b2 = ${r2Text}, so the curve explains about ${trimZeros((r2 * 100).toFixed(1))}% of the ups and downs in y.`;
    const list = `<ul>${lines}</ul>`;
    document.getElementById("check").innerHTML = `
      <div class="check"><b>How good is the fit?</b> Put each x into P(x) and compare it with the real y.
        <div class="fit-stats">
          <div><small>Sum of squared errors</small><b>${fixMinus(trimZeros(sseN.toPrecision(6)))}</b></div>
          <div><small>RMSE (typical error)</small><b>${fixMinus(trimZeros(rmse.toPrecision(5)))}</b></div>
          <div><small>R\u00b2 (1 is perfect)</small><b>${r2Text}</b></div>
        </div>
        ${n <= LONG_LIST ? list : lazyDetails(`Show all ${n} points`, () => list)}
      </div>`;
  }
  let allGood = true;
  let items = "";
  for (let i = 0; i < (fitting ? 0 : n); i++) {
    const p = pts[i];
    const sum = evalPoly(coefs, p.x);
    const good = sum.eq(p.y);
    if (!good) allGood = false;
    items += `<li style="--i:${Math.min(i, 14)}"><span class="${good ? "ok" : "no"}">${good ? "\u2713" : "\u2717"}</span>` +
      `<i>P</i>(${fixMinus(p.xText.trim())}) = ${show(sum)}</li>`;
    if (big && i % 4 === 3) { progress(0.55 + 0.45 * (i / n)); await pause(); }
  }
  const checkList = `<ul>${items}</ul>`;
  if (!fitting) document.getElementById("check").innerHTML = n <= LONG_LIST
    ? `<div class="check"><b>Check:</b> put each x back into P(x).${checkList}</div>`
    : `<div class="check"><b>Check:</b> put each x back into P(x).
        <span class="${allGood ? "ok" : "no"}">${allGood ? "\u2713" : "\u2717"}</span>
        ${allGood ? `All ${n} points come back exactly.` : "Some points do not match."}
        ${lazyDetails(`Show all ${n} checks`, () => checkList)}</div>`;

  /* ----- show it all ----- */
  /* the results box grows with the number of points (see data-scale in the css) */
  els.output.dataset.scale = n > 20 ? "xl" : n > 8 ? "wide" : "normal";
  els.output.hidden = false;
  drawGraph(
    pts.map((p) => ({ x: p.x.toNumber(), y: p.y.toNumber() })),
    coefs.map((c) => c.toNumber()),
    0 /* empty grid now; the curve is drawn when the graph scrolls into view */
  );
  reveal(els.output);
  saveHistory(pts);

  els.output.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  return true;
}

/* the button says "Solved" for a moment */
// after a good solve the Solve button turns green and says 'Solved' for a moment
function celebrate() {
  clearTimeout(doneTimer);
  els.solveLabel.textContent = "Solved \u2713";
  els.solve.classList.remove("done");
  void els.solve.offsetWidth;
  els.solve.classList.add("done");
  doneTimer = setTimeout(() => {
    els.solve.classList.remove("done");
    els.solveLabel.textContent = "Solve";
  }, 1600);
}

/* solve, then let the button say so. "solving" stops a second click
   from starting another run while a big one is still going. */
// so the button can go back from 'Solved' to 'Solve'
let doneTimer = 0;
// true while it's solving, so a double click does nothing
let solving = false;
// what the Solve button runs. it wraps solve() and catches errors
async function trySolve() {
  if (solving) return;
  solving = true;
  const big = rows.length > SLOW_AT;
  if (big) {
    els.solve.disabled = true;
    els.solveLabel.textContent = "Solving\u2026";
    await pause(); /* let the button repaint before the heavy part starts */
  }
  let ok = false;
  try {
    ok = await solve();
  } finally {
    solving = false;
    els.solve.disabled = false;
    if (big) els.solveLabel.textContent = "Solve";
  }
  if (ok) celebrate();
}

els.solve.addEventListener("click", trySolve);
els.replay.addEventListener("click", animateGraph);

/* ============================================================
   9. Graph (sizes itself to the screen, draws itself like a pen)
   ============================================================ */

// graph: picks a nice step for the axis numbers (1, 2, 5, 10...)
function niceStep(range, target) {
  const rough = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  const step = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  return step * mag;
}

// graph: the axis marks between min and max
function ticks(min, max, step) {
  const list = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) {
    list.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  }
  return list;
}

// graph: text for an axis number
const tickText = (v) => trimZeros(v.toFixed(2));

// the graph canvas
const canvas = document.getElementById("graph");
// text under the graph
const graphNote = document.getElementById("graph-note");
// last graph data, so it can redraw when the screen is resized
let lastGraph = null;
let lastWidth = 0;
// how much of the curve is drawn (0 to 1)
let graphProgress = 1; /* 0 = just the grid, 1 = finished curve */
let graphFrame = 0;

/* The curve as a function of x.
   For 4 points or fewer, plain Horner (the coefficients) is fine. With more
   points, and especially big x values like years, the coefficients are
   enormous and cancel each other out when they are turned into normal
   decimals, so the curve would turn into noise. For those we use the
   barycentric form straight from the points. It is the same polynomial,
   and it stays accurate. */
// keeps the curve values so redrawing is fast
let curveCache = { points: null, f: null };
let curveMode = "through"; /* "fit" = always draw from the coefficients */

// makes a fast function for the curve (big sets squeeze x first so the numbers stay safe)
function curveFunction(points, coefs) {
  if (curveCache.points === points) return curveCache.f;
  let f;
  if (points.length <= 4 || curveMode === "fit") {
    f = (x) => coefs.reduce((acc, c) => acc * x + c, 0);
  } else {
    const xs = points.map((p) => p.x);
    const ys = points.map((p) => p.y);
    const lo = Math.min(...xs);
    const scale = 4 / ((Math.max(...xs) - lo) || 1); /* squeeze x into a width of 4 */
    const sx = xs.map((x) => (x - lo) * scale);

    /* weights in log form, so 300 points can't overflow or underflow */
    const logw = [];
    const sign = [];
    sx.forEach((xi, i) => {
      let l = 0, sg = 1;
      sx.forEach((xj, j) => {
        if (j === i) return;
        const d = xi - xj;
        l -= Math.log(Math.abs(d));
        if (d < 0) sg = -sg;
      });
      logw.push(l);
      sign.push(sg);
    });
    const top = Math.max(...logw);
    const w = logw.map((l, i) => sign[i] * Math.exp(l - top));

    f = (x) => {
      const t = (x - lo) * scale;
      let num = 0, den = 0;
      for (let i = 0; i < sx.length; i++) {
        const d = t - sx[i];
        if (d === 0) return ys[i]; /* exactly on a point */
        const q = w[i] / d;
        num += q * ys[i];
        den += q;
      }
      return num / den;
    };
  }
  curveCache = { points, f };
  return f;
}

/* progress: how much of the curve is drawn (0 to 1) */
// GRAPH. grid, axes, curve, points and the labels. progress = how far the pen got
function drawGraph(points, coefs, progress = graphProgress) {
  lastGraph = [points, coefs];
  graphProgress = progress;

  const W = Math.round(canvas.clientWidth);
  if (!W) return; /* hidden */
  lastWidth = W;
  const small = W < 480;
  const count = points.length;

  /* more points = a taller graph. "crowd" goes from 0 (8 points or less)
     to 1 (48 points or more) */
  const crowd = Math.min(1, Math.max(0, (count - 8) / 40));
  const maxH = 440 + Math.round(crowd * 360);
  const minH = 260 + Math.round(crowd * 140);
  const H = Math.round(Math.min(maxH, Math.max(minH, W * (0.62 + crowd * 0.25))));

  const dpr = window.devicePixelRatio || 1;
  canvas.style.height = H + "px";
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const f = curveFunction(points, coefs);

  const extras = predictions.map((p) => ({
    x: p.x.toNumber(),
    y: p.y.toNumber(),
    label: p.label || `x = ${fixMinus(p.xText)}`,
  }));
  const xs = points.map((p) => p.x).concat(extras.map((e) => e.x));
  const ys = points.map((p) => p.y).concat(extras.map((e) => e.y));
  let xMin = Math.min(...xs), xMax = Math.max(...xs);
  const xPad = (xMax - xMin || 1) * 0.12;
  xMin -= xPad; xMax += xPad;

  /* How high and low should the graph go? Start from the dots, then make
     room for the curve if it bulges out between them. With lots of points
     it can swing wildly, so we stop at 1.5x the height of the dots. */
  const dotLow = Math.min(...ys), dotHigh = Math.max(...ys);
  const dotSpan = dotHigh - dotLow || 1;
  let yLow = dotLow, yHigh = dotHigh;
  let clipped = false;
  for (let i = 0; i <= 300; i++) {
    const v = f(xMin + ((xMax - xMin) * i) / 300);
    if (!isFinite(v)) continue;
    if (v < yLow) yLow = v;
    if (v > yHigh) yHigh = v;
  }
  if (yLow < dotLow - 1.5 * dotSpan) { yLow = dotLow - 1.5 * dotSpan; clipped = true; }
  if (yHigh > dotHigh + 1.5 * dotSpan) { yHigh = dotHigh + 1.5 * dotSpan; clipped = true; }
  const yPad = (yHigh - yLow) * 0.25;
  const yMin = yLow - yPad;
  const yMax = yHigh + yPad;

  /* a short note under the graph when it matters */
  let note = "";
  if (count > LONG_LIST && curveMode !== "fit") note = "With this many points the curve can swing far above and below the dots in between. That is normal for a polynomial that has to touch every dot.";
  if (clipped) note += " The graph is cut off where the curve goes much higher or lower than the dots.";
  graphNote.textContent = note.trim();
  graphNote.hidden = !note;

  const fontPx = small ? 11 : 13;
  ctx.font = `${fontPx}px "Source Sans 3", "Segoe UI", system-ui, sans-serif`;

  const xTicks = ticks(xMin, xMax, niceStep(xMax - xMin, Math.max(3, Math.floor(W / 85))));
  const yTicks = ticks(yMin, yMax, niceStep(yMax - yMin, Math.max(3, Math.floor(H / 55))));

  /* left margin fits the widest y label */
  const labelW = Math.max(...yTicks.map((v) => ctx.measureText(tickText(v)).width));
  const m = { l: Math.ceil(labelW) + 14, r: small ? 12 : 18, t: 14, b: small ? 28 : 32 };

  const px = (x) => m.l + ((x - xMin) / (xMax - xMin)) * (W - m.l - m.r);
  const py = (y) => H - m.b - ((y - yMin) / (yMax - yMin)) * (H - m.t - m.b);

  /* grid + labels */
  ctx.strokeStyle = "#e3eaf1";
  ctx.fillStyle = "#5d6a82";
  ctx.lineWidth = 1;
  ctx.textAlign = "center";
  xTicks.forEach((v) => {
    ctx.beginPath(); ctx.moveTo(px(v), m.t); ctx.lineTo(px(v), H - m.b); ctx.stroke();
    ctx.fillText(tickText(v), px(v), H - m.b + fontPx + 6);
  });
  ctx.textAlign = "right";
  yTicks.forEach((v) => {
    ctx.beginPath(); ctx.moveTo(m.l, py(v)); ctx.lineTo(W - m.r, py(v)); ctx.stroke();
    ctx.fillText(tickText(v), m.l - 8, py(v) + fontPx * 0.35);
  });

  /* axes through zero, if zero is visible */
  ctx.strokeStyle = "#1d2740";
  ctx.lineWidth = 1.5;
  if (xMin < 0 && xMax > 0) {
    ctx.beginPath(); ctx.moveTo(px(0), m.t); ctx.lineTo(px(0), H - m.b); ctx.stroke();
  }
  if (yMin < 0 && yMax > 0) {
    ctx.beginPath(); ctx.moveTo(m.l, py(0)); ctx.lineTo(W - m.r, py(0)); ctx.stroke();
  }

  /* the curve, clipped to the plot area, drawn left to right.
     Wider graphs and bigger sets get more samples so wiggles stay smooth. */
  ctx.save();
  ctx.beginPath();
  ctx.rect(m.l, m.t, W - m.l - m.r, H - m.t - m.b);
  ctx.clip();

  const samples = Math.min(1600, Math.max(120, Math.round(W * 1.5)));
  const last = Math.floor(samples * progress);
  if (progress > 0) {
    ctx.strokeStyle = "#2f6fdb";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    let pen = false; /* lift the pen over any gap where the value isn't a number */
    for (let i = 0; i <= last; i++) {
      const x = xMin + ((xMax - xMin) * i) / samples;
      const v = f(x);
      if (!isFinite(v)) { pen = false; continue; }
      if (!pen) { ctx.moveTo(px(x), py(v)); pen = true; }
      else ctx.lineTo(px(x), py(v));
    }
    ctx.stroke();

    /* the pen tip, while it is still writing */
    if (progress < 1) {
      const x = xMin + ((xMax - xMin) * last) / samples;
      const v = f(x);
      if (isFinite(v)) {
        ctx.beginPath();
        ctx.arc(px(x), py(v), 5, 0, Math.PI * 2);
        ctx.fillStyle = "#1d2740";
        ctx.fill();
      }
    }
  }
  ctx.restore();

  /* the points pop in when the curve reaches them.
     They get smaller when there are lots, so they don't pile up. */
  const dotR = count > 60 ? 3 : count > 30 ? 4 : small ? 5 : 6;
  points.forEach((p, i) => {
    const reach = (p.x - xMin) / (xMax - xMin);
    const t = Math.min(1, Math.max(0, (progress - reach) / 0.07));
    if (t <= 0) return;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), dotR * ease.back(t), 0, Math.PI * 2);
    ctx.fillStyle = PENS[i % 8];
    ctx.fill();
    ctx.lineWidth = count > 30 ? 1 : 2;
    ctx.strokeStyle = "#fff";
    ctx.stroke();
  });

  /* predictions: white diamonds with a label, they appear when the pen reaches them */
  extras.forEach((e) => {
    const reach = (e.x - xMin) / (xMax - xMin);
    const t = Math.min(1, Math.max(0, (progress - reach) / 0.07));
    if (t <= 0) return;
    const cx = px(e.x), cy = py(e.y);
    const r = (small ? 6 : 7.5) * ease.back(t);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = "#fff";
    ctx.strokeStyle = "#1d2740";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.rect(-r, -r, r * 2, r * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
    if (t >= 1) {
      ctx.font = `600 ${fontPx}px "Source Sans 3", "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = "#1d2740";
      ctx.textAlign = cx > W - 70 ? "right" : "center";
      const above = cy - r - 8 > m.t + fontPx;
      ctx.fillText(e.label, cx > W - 70 ? cx + r : cx, above ? cy - r - 8 : cy + r + fontPx + 6);
    }
  });

  canvas.setAttribute(
    "aria-label",
    `Graph of the polynomial through ${points.length} points` +
      (extras.length ? `, with ${extras.length} prediction${extras.length > 1 ? "s" : ""}` : "")
  );
}

// the pen animation (also used by the Replay button)
function animateGraph() {
  if (!lastGraph) return;
  cancelAnimationFrame(graphFrame);
  if (reduced) {
    drawGraph(lastGraph[0], lastGraph[1], 1);
    return;
  }
  const start = performance.now();
  const duration = 1600;
  const tick = (now) => {
    const t = Math.min(1, (now - start) / duration);
    drawGraph(lastGraph[0], lastGraph[1], ease.inOut(t));
    if (t < 1) graphFrame = requestAnimationFrame(tick);
  };
  graphFrame = requestAnimationFrame(tick);
}

/* redraw when the width changes (rotate phone, resize window), once per frame */
// redraw the graph when the screen changes or rotates
let resizeFrame = 0;
if ("ResizeObserver" in window) {
  new ResizeObserver(() => {
    if (!lastGraph || resizeFrame) return;
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0;
      if (Math.round(canvas.clientWidth) !== lastWidth) drawGraph(lastGraph[0], lastGraph[1]);
    });
  }).observe(canvas);
}

/* ============================================================
   10. Little effects
   ============================================================ */

/* numbers in the answer count up to their value */
// numbers in the answer count up from 0
function countUp(root) {
  if (reduced) return;
  root.querySelectorAll(".num").forEach((el, i) => {
    const to = Number(el.dataset.v);
    const dec = Number(el.dataset.dec);
    if (!isFinite(to) || dec < 0) return;

    const finalText = el.textContent;
    const delay = 250 + Math.min(i, 14) * 90; /* capped for long answers */
    const duration = 900;
    const t0 = performance.now() + delay;

    el.textContent = fixMinus((0).toFixed(dec));
    const tick = (now) => {
      if (now < t0) { requestAnimationFrame(tick); return; }
      const t = Math.min(1, (now - t0) / duration);
      if (t < 1) {
        el.textContent = fixMinus((to * ease.out(t)).toFixed(dec));
        requestAnimationFrame(tick);
      } else {
        el.textContent = finalText; /* exact value at the end */
      }
    };
    requestAnimationFrame(tick);
  });
}

/* a few pen-colored dots fly out of the "Solution" heading */
// the colored dots that fly out of the Solution heading
function burst(host, left, top) {
  if (reduced) return;
  const layer = document.createElement("div");
  layer.className = "burst";
  if (left) layer.style.left = left;
  if (top) layer.style.top = top;
  const count = 14;
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + Math.random() * 0.4;
    const dist = 40 + Math.random() * 50;
    const dot = document.createElement("span");
    dot.style.setProperty("--dx", `${Math.cos(angle) * dist}px`);
    dot.style.setProperty("--dy", `${Math.sin(angle) * dist}px`);
    dot.style.setProperty("--c", PENS[i % PENS.length]);
    layer.appendChild(dot);
  }
  host.appendChild(layer);
  setTimeout(() => layer.remove(), 1200);
}

/* ink ripple under the finger or cursor on every button */
document.addEventListener("pointerdown", (e) => {
  const btn = e.target.closest(".btn");
  if (!btn || reduced) return;
  const box = btn.getBoundingClientRect();
  const size = Math.max(box.width, box.height) * 2;
  const ring = document.createElement("span");
  ring.className = "ripple";
  ring.style.cssText =
    `width:${size}px;height:${size}px;` +
    `left:${e.clientX - box.left - size / 2}px;top:${e.clientY - box.top - size / 2}px`;
  btn.appendChild(ring);
  ring.addEventListener("animationend", () => ring.remove());
});

/* the title drops in one letter at a time */
// splits the title into letters so each one can drop in and jump
function splitTitle() {
  const h1 = document.getElementById("title");
  const text = h1.textContent;
  let i = 0;
  h1.innerHTML = text
    .split(" ")
    .map((word) =>
      `<span class="word" aria-hidden="true">${[...word]
        .map((ch) => `<span class="ch" style="--i:${i++};--c:${PENS[i % PENS.length]}">${ch}</span>`)
        .join("")}</span>`
    )
    .join(" ");
}

/* ============================================================
   11. Predictions (the "Predict" box after solving)
   ============================================================ */

// last answer, used by the Predict box
let lastCoefs = null;
let lastMode = "through"; /* method of the last solve */
let finalMethodText = "";
let lastXRange = [0, 0];
// the x values the user wants to predict
const predictions = []; /* {x: Frac, xText, y: Frac, label} */
// most predictions at once
const MAX_PREDICTIONS = 6;

// elements of the Predict box
const predEls = {
  input: document.getElementById("predict-x"),
  add: document.getElementById("predict-add"),
  list: document.getElementById("prediction-list"),
  warn: document.getElementById("predict-warn"),
  error: document.getElementById("predict-error"),
};

/* P(x) with exact fractions (Horner's method) */
// puts x into the polynomial (Horner's way)
function evalPoly(coefs, x) {
  return coefs.reduce((acc, c) => acc.mul(x).add(c), new Frac(0n));
}

// adds one prediction like P(6)
function addPrediction(xText, label = "") {
  if (!lastCoefs || predictions.length >= MAX_PREDICTIONS) return false;
  const x = parseNumber(xText);
  if (!x) return false;
  predictions.push({ x, xText: xText.trim(), y: evalPoly(lastCoefs, x), label });
  return true;
}

/* 29219 -> 29,219 (whole numbers only) */
// big numbers with commas (29,219)
function bigNum(f) {
  return f.isInt() ? fixMinus(f.n.toLocaleString("en-US")) : show(f);
}

/* the "Final answer" card at the top of the results */
// FINAL ANSWER card at the top of the results
function renderFinal() {
  if (!lastCoefs) return;
  document.getElementById("final-poly").innerHTML = polynomialHTML(lastCoefs);
  document.getElementById("final-method").textContent = finalMethodText;
  const box = document.getElementById("final-preds");
  box.innerHTML = predictions.length
    ? '<ul class="final-list">' +
      predictions
        .map((p, i) => {
          const xs = fixMinus(p.xText);
          return `<li class="ink-${(i + 4) % 8}" style="--i:${i}">
            <span class="pred-tag">${p.label || "x = " + xs}</span>
            <span><i>P</i>(${xs}) = <b>${bigNum(p.y)}</b></span></li>`;
        })
        .join("") +
      "</ul>"
    : '<p class="note">Want a prediction? Type an x in the <a href="#predict-sheet">Predict box</a> below.</p>';
}

// list of predictions
function renderPredictions() {
  predEls.list.innerHTML = predictions
    .map((p, i) => {
      const xs = fixMinus(p.xText);
      return `<li class="pred ink-${(i + 4) % 8}" style="--i:${i}">
        <span class="pred-tag">${p.label || "x = " + xs}</span>
        <span class="pred-expr"><i>P</i>(${xs}) = <b>${bigNum(p.y)}</b></span>
        <button type="button" class="pred-x" data-i="${i}" aria-label="Remove prediction ${i + 1}">&times;</button>
      </li>`;
    })
    .join("");

  const [lo, hi] = lastXRange;
  const outside = predictions.some((p) => {
    const v = p.x.toNumber();
    return v < lo || v > hi;
  });
  renderFinal();
  predEls.warn.hidden = !outside;
  if (outside) {
    predEls.warn.innerHTML =
      `Heads up: your data only covers x = ${fixMinus(trimZeros(String(lo)))} to ${fixMinus(trimZeros(String(hi)))}. ` +
      (lastMode === "fit"
        ? `A best-fit curve follows the trend of your data, but a polynomial can bend sharply outside it, so treat these as rough guesses.`
        : `A polynomial is built to pass through your points, not to forecast, so out there it can be far from what really happens.`);
  }
}

// redraw the graph right away (when a prediction is added)
function redrawGraphNow() {
  if (lastGraph) drawGraph(lastGraph[0], lastGraph[1]);
}

// Predict box buttons
function predictInit() {
  const go = () => {
    predEls.error.textContent = "";
    if (!lastCoefs) return;
    const text = predEls.input.value;
    if (!parseNumber(text)) {
      predEls.error.textContent = "Type a number, like 6 or 6.5.";
      return;
    }
    if (predictions.length >= MAX_PREDICTIONS) {
      predEls.error.textContent = `Up to ${MAX_PREDICTIONS} predictions. Remove one first.`;
      return;
    }
    addPrediction(text);
    predEls.input.value = "";
    renderPredictions();
    redrawGraphNow();
  };
  predEls.add.addEventListener("click", go);
  predEls.input.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
  predEls.list.addEventListener("click", (e) => {
    const btn = e.target.closest(".pred-x");
    if (!btn) return;
    predictions.splice(Number(btn.dataset.i), 1);
    renderPredictions();
    redrawGraphNow();
  });
}

/* ============================================================
   12. Page options (text size, motion) and the step bar
   ============================================================ */

// saves the user's choices (text size, motion) on their device
const store = {
  get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ } },
};

// names for the text size button
const SIZE_NAMES = ["normal", "large", "extra large"];

// animations on or off
function setMotion(on, save) {
  reduced = !on;
  document.documentElement.dataset.motion = on ? "on" : "off";
  const btn = document.getElementById("tool-motion");
  btn.setAttribute("aria-pressed", String(on));
  btn.querySelector(".tl").textContent = on ? "Motion on" : "Motion off";
  if (save) store.set("cd-motion", on ? "on" : "off");
}

// text size normal / large / extra large
function setSize(i, save) {
  document.documentElement.dataset.size = String(i);
  const next = SIZE_NAMES[(i + 1) % SIZE_NAMES.length];
  document.getElementById("tool-size").setAttribute(
    "aria-label",
    `Text size: ${SIZE_NAMES[i]}. Press to switch to ${next}.`
  );
  if (save) store.set("cd-size", String(i));
}

// loads the saved choices when the page opens
function initPrefs() {
  const saved = store.get("cd-motion");
  const systemCalm = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  setMotion(saved ? saved === "on" : !systemCalm, false);

  const size = Number(store.get("cd-size"));
  setSize(size >= 0 && size <= 2 ? size : 0, false);

  document.getElementById("tool-motion").addEventListener("click", () => setMotion(reduced, true));
  document.getElementById("tool-size").addEventListener("click", () => {
    const now = Number(document.documentElement.dataset.size) || 0;
    setSize((now + 1) % SIZE_NAMES.length, true);
  });
}

// sticky step bar: progress line and which step is highlighted
function initNav() {
  /* thin progress bar at the top of the page */
  const bar = document.getElementById("progress-bar");
  let ticking = false;
  const update = () => {
    ticking = false;
    const root = document.documentElement;
    const max = root.scrollHeight - root.clientHeight;
    bar.style.transform = `scaleX(${max > 0 ? Math.min(1, root.scrollTop / max) : 0})`;
  };
  window.addEventListener("scroll", () => {
    if (!ticking) { ticking = true; requestAnimationFrame(update); }
  }, { passive: true });
  update();

  /* the pill for the section you are reading lights up */
  const links = [...document.querySelectorAll(".steps-nav a")];
  const byId = new Map(links.map((a) => [a.getAttribute("href").slice(1), a]));
  const strip = document.querySelector(".steps-nav ol");

  function setActive(id) {
    const current = byId.get(id);
    links.forEach((a) => {
      const on = a === current;
      a.classList.toggle("active", on);
      if (on) a.setAttribute("aria-current", "step");
      else a.removeAttribute("aria-current");
    });
    if (current && strip.scrollTo) {
      strip.scrollTo({
        left: current.offsetLeft - strip.clientWidth / 2 + current.offsetWidth / 2,
        behavior: reduced ? "auto" : "smooth",
      });
    }
  }

  if ("IntersectionObserver" in window) {
    const spy = new IntersectionObserver(
      (entries) => entries.forEach((e) => { if (e.isIntersecting) setActive(e.target.id); }),
      { rootMargin: "-45% 0px -50% 0px" }
    );
    byId.forEach((a, id) => {
      const section = document.getElementById(id);
      if (section) spy.observe(section);
    });
  }
}

/* ============================================================
   13. Canvas helpers for the lesson pictures
   ============================================================ */

// colors for the chalkboard drawings
const CHALK = {
  text: "#f3efe2",
  dim: "rgba(243, 239, 226, 0.6)",
  grid: "rgba(243, 239, 226, 0.1)",
  yellow: "#ffd84d",
};

// keeps a number between lo and hi
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* sizes a canvas to its box and the screen's pixel density */
// makes a canvas sharp on phones (pixel ratio) and the right size
function fitCanvas(canvas, ratio, minH, maxH) {
  const W = Math.round(canvas.clientWidth);
  if (!W) return null;
  const H = Math.round(clamp(W * ratio, minH, maxH));
  const dpr = window.devicePixelRatio || 1;
  canvas.style.height = H + "px";
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);
  return { ctx, W, H };
}

/* redraw when the width changes (rotating a phone, resizing a window) */
// redraws a canvas when its width changes
function watchWidth(canvas, redraw) {
  if (!("ResizeObserver" in window)) return;
  let last = Math.round(canvas.clientWidth);
  let frame = 0;
  new ResizeObserver(() => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      const w = Math.round(canvas.clientWidth);
      if (w && w !== last) { last = w; redraw(); }
    });
  }).observe(canvas);
}

/* runs step(0..1) over `duration` ms; returns a function that stops it */
// small animation helper (0 to 1 over some time)
function tween(duration, step, done) {
  if (reduced) {
    step(1);
    if (done) done();
    return () => {};
  }
  let raf = 0;
  let stopped = false;
  const t0 = performance.now();
  const tick = (now) => {
    if (stopped) return;
    const t = Math.min(1, (now - t0) / duration);
    step(t);
    if (t < 1) raf = requestAnimationFrame(tick);
    else if (done) done();
  };
  raf = requestAnimationFrame(tick);
  return () => { stopped = true; cancelAnimationFrame(raf); };
}

/* chalk-colored grid + axes; returns helpers to convert between data and pixels */
// chalkboard graph with axes, used by lessons 1 and 2
function chalkPlane(canvas, dom, ratio, minH, maxH, step) {
  const fit = fitCanvas(canvas, ratio, minH, maxH);
  if (!fit) return null;
  const { ctx, W, H } = fit;
  const m = { l: 30, r: 12, t: 12, b: 24 };
  const px = (x) => m.l + ((x - dom.xMin) / (dom.xMax - dom.xMin)) * (W - m.l - m.r);
  const py = (y) => H - m.b - ((y - dom.yMin) / (dom.yMax - dom.yMin)) * (H - m.t - m.b);
  const ix = (cx) => dom.xMin + ((cx - m.l) / (W - m.l - m.r)) * (dom.xMax - dom.xMin);
  const iy = (cy) => dom.yMin + ((H - m.b - cy) / (H - m.t - m.b)) * (dom.yMax - dom.yMin);

  ctx.font = '11px "Source Sans 3", "Segoe UI", system-ui, sans-serif';
  ctx.lineWidth = 1;
  ctx.strokeStyle = CHALK.grid;
  ctx.fillStyle = CHALK.dim;

  ctx.textAlign = "center";
  for (let x = Math.ceil(dom.xMin / step) * step; x <= dom.xMax; x += step) {
    ctx.beginPath(); ctx.moveTo(px(x), m.t); ctx.lineTo(px(x), H - m.b); ctx.stroke();
    ctx.fillText(fixMinus(String(x)), px(x), H - m.b + 15);
  }
  ctx.textAlign = "right";
  for (let y = Math.ceil(dom.yMin / step) * step; y <= dom.yMax; y += step) {
    ctx.beginPath(); ctx.moveTo(m.l, py(y)); ctx.lineTo(W - m.r, py(y)); ctx.stroke();
    ctx.fillText(fixMinus(String(y)), m.l - 6, py(y) + 4);
  }

  ctx.strokeStyle = CHALK.dim;
  ctx.lineWidth = 1.5;
  if (dom.xMin < 0 && dom.xMax > 0) {
    ctx.beginPath(); ctx.moveTo(px(0), m.t); ctx.lineTo(px(0), H - m.b); ctx.stroke();
  }
  if (dom.yMin < 0 && dom.yMax > 0) {
    ctx.beginPath(); ctx.moveTo(m.l, py(0)); ctx.lineTo(W - m.r, py(0)); ctx.stroke();
  }
  return { ctx, W, H, m, px, py, ix, iy };
}

/* the curve through the points (Lagrange form, plain numbers) */
// curve through any points (used by lesson 1 so you can drag the dots)
function lagrange(pts, x) {
  let sum = 0;
  for (let i = 0; i < pts.length; i++) {
    let term = pts[i].y;
    for (let j = 0; j < pts.length; j++) {
      if (j !== i) term *= (x - pts[j].x) / (pts[i].x - pts[j].x);
    }
    sum += term;
  }
  return sum;
}

/* ============================================================
   14. Lesson 1: the dot playground
   ============================================================ */

// LESSON 1 state: the dot playground
const pg = {
  canvas: document.getElementById("pg-canvas"),
  dom: { xMin: 0, xMax: 10, yMin: 0, yMax: 10 },
  pts: [],
  sel: 0,
  drag: -1,
  plane: null,
  frame: 0,
  stop: null,
};
// starting dots
const PG_START = [[1, 3], [3.6, 7.2], [6.2, 2.6], [9, 6.4]];
// dots can't be closer than this in x (the curve would explode)
const PG_MIN_GAP = 0.3;
// most dots in the playground
const PG_MAX = 8;
// name of the curve for each number of dots (shown in lesson 1)
const SHAPES = {
  2: "a straight line",
  3: "a parabola",
  4: "a cubic curve",
  5: "a quartic curve",
  6: "a quintic curve",
  7: "a degree 6 curve",
  8: "a degree 7 curve",
};

// draws the playground: dots and the curve through them
function pgDraw() {
  cancelAnimationFrame(pg.frame);
  const pl = chalkPlane(pg.canvas, pg.dom, 0.7, 250, 420, 2);
  if (!pl) return;
  pg.plane = pl;
  const { ctx, W, H, m, px, py } = pl;
  const now = performance.now();

  /* the curve */
  ctx.save();
  ctx.beginPath();
  ctx.rect(m.l, m.t, W - m.l - m.r, H - m.t - m.b);
  ctx.clip();
  ctx.strokeStyle = CHALK.yellow;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.lineCap = "round";
  ctx.beginPath();
  const n = Math.max(80, Math.round(W / 2));
  for (let i = 0; i <= n; i++) {
    const x = pg.dom.xMin + ((pg.dom.xMax - pg.dom.xMin) * i) / n;
    const y = lagrange(pg.pts, x);
    if (i === 0) ctx.moveTo(px(x), py(y));
    else ctx.lineTo(px(x), py(y));
  }
  ctx.stroke();
  ctx.restore();

  /* the dots */
  let animating = false;
  pg.pts.forEach((p, i) => {
    const t = clamp((now - (p.born || 0)) / 350, 0, 1);
    if (t < 1) animating = true;
    const r = 10 * ease.back(t);
    if (r <= 0) return;
    const cx = px(p.x), cy = py(p.y);

    if (i === pg.sel) {
      ctx.beginPath();
      ctx.arc(cx, cy, r + 5, 0, Math.PI * 2);
      ctx.strokeStyle = CHALK.text;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fillStyle = PENS[i % 8];
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1d2124";
    ctx.stroke();

    ctx.fillStyle = "#1d2124";
    ctx.font = 'bold 11px "Source Sans 3", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(String(i + 1), cx, cy + 4);
  });

  /* coordinates of the selected dot */
  const s = pg.pts[pg.sel];
  if (s) {
    ctx.font = '12px "Source Sans 3", system-ui, sans-serif';
    ctx.fillStyle = CHALK.text;
    ctx.textAlign = "center";
    const label = `(${s.x.toFixed(1)}, ${s.y.toFixed(1)})`;
    const lx = clamp(px(s.x), m.l + 26, W - m.r - 26);
    const above = py(s.y) > m.t + 34;
    ctx.fillText(label, lx, above ? py(s.y) - 20 : py(s.y) + 28);
  }

  if (animating && !reduced) pg.frame = requestAnimationFrame(pgDraw);
}

// text pops when it changes
function bumpText(el, text) {
  const value = String(text);
  if (el.textContent === value) return;
  el.textContent = value;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

// text like '4 dots -> degree 3'
function pgInfo() {
  const n = pg.pts.length;
  bumpText(document.getElementById("pg-n"), n);
  bumpText(document.getElementById("pg-deg"), n - 1);
  document.getElementById("pg-name").textContent = `(${SHAPES[n]})`;
  document.getElementById("pg-form").innerHTML = generalFormHTML(n - 1);
}

// message for screen readers
function pgStatus(text) {
  document.getElementById("pg-status").textContent = text;
}

// which dot is selected
function pgSelectedText() {
  const p = pg.pts[pg.sel];
  return `Dot ${pg.sel + 1} is at (${p.x.toFixed(1)}, ${p.y.toFixed(1)}).`;
}

// back to the 4 starting dots
function pgReset() {
  if (pg.stop) pg.stop();
  const now = performance.now();
  pg.pts = PG_START.map(([x, y], i) => ({ x, y, born: now + i * 110 }));
  pg.sel = 0;
  pgInfo();
  pgDraw();
}

// add a dot
function pgAdd() {
  if (pg.pts.length >= PG_MAX) {
    pgStatus(`That is the maximum: ${PG_MAX} dots.`);
    return;
  }
  /* put the new dot in the middle of the widest gap */
  const xs = pg.pts.map((p) => p.x).sort((a, b) => a - b);
  const edges = [0.2, ...xs, 9.8];
  let best = 0;
  let at = 5;
  for (let i = 0; i < edges.length - 1; i++) {
    const gap = edges[i + 1] - edges[i];
    if (gap > best) { best = gap; at = (edges[i] + edges[i + 1]) / 2; }
  }
  pg.pts.push({ x: at, y: 2 + Math.random() * 6, born: performance.now() });
  pg.sel = pg.pts.length - 1;
  pgInfo();
  pgDraw();
  pgStatus(`${pg.pts.length} dots now, so the curve has degree ${pg.pts.length - 1}.`);
}

// remove a dot
function pgRemove() {
  if (pg.pts.length <= 2) {
    pgStatus("A line needs at least 2 dots.");
    return;
  }
  pg.pts.splice(pg.sel, 1);
  pg.sel = Math.min(pg.sel, pg.pts.length - 1);
  pgInfo();
  pgDraw();
  pgStatus(`${pg.pts.length} dots now, so the curve has degree ${pg.pts.length - 1}.`);
}

// Shuffle button: dots glide to new random heights, the curve follows
function pgShuffle() {
  if (pg.stop) pg.stop();
  const from = pg.pts.map((p) => p.y);
  const to = pg.pts.map(() => 1 + Math.random() * 8);
  pg.stop = tween(700, (t) => {
    const k = ease.inOut(t);
    pg.pts.forEach((p, i) => { p.y = from[i] + (to[i] - from[i]) * k; });
    pgDraw();
  });
  pgStatus("New heights, and the curve still goes through every dot.");
}

// move dot i (drag or arrow keys)
function pgMoveTo(i, x, y) {
  const p = pg.pts[i];
  const nx = clamp(x, 0.2, 9.8);
  const ny = clamp(y, 0.3, 9.7);
  /* two dots can't share an x: that would break "one y for each x" */
  if (pg.pts.every((q, j) => j === i || Math.abs(q.x - nx) >= PG_MIN_GAP)) p.x = nx;
  p.y = ny;
  pgDraw();
}

// mouse, touch and keyboard for the playground
function pgInit() {
  const canvas = pg.canvas;

  const pos = (e) => {
    const r = canvas.getBoundingClientRect();
    return { cx: e.clientX - r.left, cy: e.clientY - r.top };
  };
  const nearest = (cx, cy, reach) => {
    if (!pg.plane) return -1;
    let best = -1;
    let bestD = reach * reach;
    pg.pts.forEach((p, i) => {
      const dx = pg.plane.px(p.x) - cx;
      const dy = pg.plane.py(p.y) - cy;
      const d = dx * dx + dy * dy;
      if (d <= bestD) { bestD = d; best = i; }
    });
    return best;
  };

  canvas.addEventListener("pointerdown", (e) => {
    const { cx, cy } = pos(e);
    const i = nearest(cx, cy, 28);
    if (i < 0) return;
    pg.drag = i;
    pg.sel = i;
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor = "grabbing";
    pgMoveTo(i, pg.plane.ix(cx), pg.plane.iy(cy));
    e.preventDefault();
  });
  canvas.addEventListener("pointermove", (e) => {
    const { cx, cy } = pos(e);
    if (pg.drag >= 0) {
      pgMoveTo(pg.drag, pg.plane.ix(cx), pg.plane.iy(cy));
    } else {
      canvas.style.cursor = nearest(cx, cy, 28) >= 0 ? "grab" : "default";
    }
  });
  const release = () => {
    if (pg.drag >= 0) pgStatus(pgSelectedText());
    pg.drag = -1;
    canvas.style.cursor = "default";
  };
  canvas.addEventListener("pointerup", release);
  canvas.addEventListener("pointercancel", release);

  /* keyboard: Enter picks the next dot, arrow keys move it */
  canvas.addEventListener("keydown", (e) => {
    const step = e.shiftKey ? 1 : 0.25;
    const p = pg.pts[pg.sel];
    switch (e.key) {
      case "ArrowLeft":  pgMoveTo(pg.sel, p.x - step, p.y); break;
      case "ArrowRight": pgMoveTo(pg.sel, p.x + step, p.y); break;
      case "ArrowUp":    pgMoveTo(pg.sel, p.x, p.y + step); break;
      case "ArrowDown":  pgMoveTo(pg.sel, p.x, p.y - step); break;
      case "Enter":
      case " ":
        pg.sel = (pg.sel + 1) % pg.pts.length;
        pgDraw();
        break;
      default:
        return;
    }
    e.preventDefault();
    pgStatus(pgSelectedText());
  });

  document.getElementById("pg-add").addEventListener("click", pgAdd);
  document.getElementById("pg-remove").addEventListener("click", pgRemove);
  document.getElementById("pg-shuffle").addEventListener("click", pgShuffle);
  document.getElementById("pg-reset").addEventListener("click", () => {
    pgReset();
    pgStatus("Back to the four starting dots.");
  });

  watchWidth(canvas, pgDraw);
  pgReset();
}

/* ============================================================
   15. Lesson 2: why guessing fails, and the knobs game
   ============================================================ */

// LESSON 2: the two wrong guesses get a red X when you test them
function failInit() {
  const cards = [...document.querySelectorAll(".fail")];
  cards.forEach((card) => {
    const btn = card.querySelector("[data-test]");
    btn.addEventListener("click", () => {
      card.querySelector(".fail-work").hidden = false;
      card.classList.add("tested");
      btn.disabled = true;
      btn.querySelector(".lbl").textContent = "Tested: it fails";
      if (cards.every((c) => c.classList.contains("tested"))) {
        document.getElementById("fail-after").hidden = false;
        document.getElementById("rule-box").classList.add("lit");
      }
    });
  });
}

// knobs game state: a, b, c, d
const gs = {
  canvas: document.getElementById("gs-canvas"),
  dom: { xMin: -2, xMax: 5, yMin: -2, yMax: 6 },
  pts: [[-1, 0], [0, 2], [4, 1], [2, 3]],
  keys: ["a", "b", "c", "d"],
  cfg: {
    a: { min: -0.2, max: 0.2, step: 0.005 },
    b: { min: -2, max: 2, step: 0.025 },
    c: { min: -3, max: 3, step: 0.05 },
    d: { min: -4, max: 6, step: 0.05 },
  },
  exact: { a: 0.025, b: -0.525, c: 1.45, d: 2 },
  vals: { a: 0, b: 0, c: 0, d: 0 },
  tol: 0.12,
  won: false,
  note: "",
  stop: null,
};

// the polynomial made by the knob values
const gsP = (x) => ((gs.vals.a * x + gs.vals.b) * x + gs.vals.c) * x + gs.vals.d;

// writes the knob polynomial as text
function floatPolyHTML(v) {
  const defs = [["a", 3], ["b", 2], ["c", 1], ["d", 0]];
  const bodies = [];
  const negs = [];
  defs.forEach(([k, p]) => {
    const c = v[k];
    if (Math.abs(c) < 1e-9) return;
    let body = trimZeros(Math.abs(c).toFixed(3));
    if (p === 1) body += "<i>x</i>";
    else if (p > 1) body += `<i>x</i><sup>${p}</sup>`;
    bodies.push(body);
    negs.push(c < 0);
  });
  if (!bodies.length) return "<i>P</i>(<i>x</i>) = 0";
  return `<span class="t"><i>P</i>(<i>x</i>) =</span> ${joinTerms(bodies, negs)}`;
}

// draws the knobs graph
function gsDraw() {
  const pl = chalkPlane(gs.canvas, gs.dom, 0.62, 240, 400, 1);
  if (!pl) return 0;
  const { ctx, W, H, m, px, py } = pl;

  ctx.save();
  ctx.beginPath();
  ctx.rect(m.l, m.t, W - m.l - m.r, H - m.t - m.b);
  ctx.clip();
  ctx.strokeStyle = CHALK.yellow;
  ctx.lineWidth = 3;
  ctx.lineJoin = "round";
  ctx.beginPath();
  const n = Math.max(80, Math.round(W / 2));
  for (let i = 0; i <= n; i++) {
    const x = gs.dom.xMin + ((gs.dom.xMax - gs.dom.xMin) * i) / n;
    if (i === 0) ctx.moveTo(px(x), py(gsP(x)));
    else ctx.lineTo(px(x), py(gsP(x)));
  }
  ctx.stroke();
  ctx.restore();

  let hits = 0;
  gs.pts.forEach(([x, y], i) => {
    const hit = Math.abs(gsP(x) - y) <= gs.tol;
    if (hit) hits++;
    const cx = px(x), cy = py(y);
    if (hit) {
      ctx.beginPath();
      ctx.arc(cx, cy, 15, 0, Math.PI * 2);
      ctx.strokeStyle = CHALK.text;
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.fillStyle = PENS[i % 8];
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "#1d2124";
    ctx.stroke();

    ctx.fillStyle = CHALK.text;
    ctx.font = '12px "Source Sans 3", system-ui, sans-serif';
    ctx.textAlign = "center";
    ctx.fillText(fixMinus(`(${x}, ${y})`), clamp(cx, m.l + 24, W - m.r - 24), cy - 16);
  });
  return hits;
}

// knob moved, so redraw and check if it hits all the dots
function gsUpdate() {
  gs.keys.forEach((k) => {
    document.getElementById(`o-${k}`).textContent = fixMinus(trimZeros(gs.vals[k].toFixed(3)));
  });
  document.getElementById("gs-poly").innerHTML = floatPolyHTML(gs.vals);

  const hits = gsDraw();
  document.querySelectorAll("#gs-lights .light").forEach((el, i) => {
    const [x, y] = gs.pts[i];
    el.classList.toggle("on", Math.abs(gsP(x) - y) <= gs.tol);
  });

  let msg;
  if (gs.note) msg = gs.note;
  else if (hits === 0) msg = "0 of 4 dots. Turn the knobs and see if you can reach them.";
  else if (hits === 4) msg = "All 4 dots! That took luck. Math can do it every time.";
  else msg = `${hits} of 4 dots. Careful: every knob changes the whole curve.`;
  document.getElementById("gs-msg").textContent = msg;

  if (hits === 4 && !gs.won) {
    gs.won = true;
    burst(gs.canvas.parentElement, "50%", "40%");
  } else if (hits < 4) {
    gs.won = false;
  }
}

// set all 4 knobs at once
function gsSetKnobs(values) {
  gs.keys.forEach((k) => {
    gs.vals[k] = values[k];
    document.getElementById(`k-${k}`).value = String(values[k]);
  });
}

// the 'show me the answer' button
function gsReveal() {
  if (gs.stop) gs.stop();
  const from = { ...gs.vals };
  gs.note = "";
  gs.stop = tween(1100, (t) => {
    const k = ease.inOut(t);
    const mid = {};
    gs.keys.forEach((key) => { mid[key] = from[key] + (gs.exact[key] - from[key]) * k; });
    gsSetKnobs(mid);
    gsUpdate();
  }, () => {
    gsSetKnobs(gs.exact);
    gs.note = "The exact answer: a = 1/40, b = −21/40, c = 29/20, d = 2. The next steps show how to find it with math.";
    gsUpdate();
  });
}

// knob sliders and buttons
function gsInit() {
  document.getElementById("knobs").innerHTML = gs.keys
    .map((k, i) => {
      const c = gs.cfg[k];
      return `<div class="knob ink-${i}">
        <label for="k-${k}"><i>${k}</i></label>
        <input type="range" id="k-${k}" min="${c.min}" max="${c.max}" step="${c.step}" value="0" aria-label="Value of ${k}">
        <output for="k-${k}" id="o-${k}">0</output>
      </div>`;
    })
    .join("");

  document.getElementById("gs-lights").innerHTML = gs.pts
    .map((_, i) => `<span class="light ink-${i}"></span>`)
    .join("");

  gs.keys.forEach((k) => {
    document.getElementById(`k-${k}`).addEventListener("input", (e) => {
      if (gs.stop) gs.stop();
      gs.note = "";
      gs.vals[k] = Number(e.target.value);
      gsUpdate();
    });
  });

  document.getElementById("gs-reset").addEventListener("click", () => {
    if (gs.stop) gs.stop();
    gs.note = "";
    gsSetKnobs({ a: 0, b: 0, c: 0, d: 0 });
    gsUpdate();
  });
  document.getElementById("gs-reveal").addEventListener("click", gsReveal);

  watchWidth(gs.canvas, gsUpdate);
  gsUpdate();
}

/* ============================================================
   16. Lesson 3: one equation per point (step by step)
   ============================================================ */

// LESSON 3: the 4 points of the notes example
const LESSON_PTS = [["-1", "0"], ["0", "2"], ["4", "1"], ["2", "3"]];

// stepper state (which point we are on)
const st = {
  k: 0,
  stage: document.getElementById("eq-stage"),
  chips: document.getElementById("eq-chips"),
  say: document.getElementById("eq-say"),
  back: document.getElementById("eq-back"),
  next: document.getElementById("eq-next"),
  all: document.getElementById("eq-all"),
};

// the equation text for point k
function stText(k) {
  const n = LESSON_PTS.length;
  if (k === 0) return "Press <b>Next point</b> to plug in the first point.";
  const [x, y] = LESSON_PTS[k - 1];
  const xs = fixMinus(x);
  let text = k === 2
    ? "Point 2 is (0, 2). Putting x = 0 wipes out a, b and c, so this equation is simply <b>d = 2</b>."
    : `Point ${k} is (${xs}, ${y}). Replace x with ${xs}, and the answer has to be ${y}.`;
  if (k === n) text += ` <b>That is ${n} equations for ${n} unknowns (a, b, c, d). Now we can solve them!</b>`;
  return text;
}

// shows the equations up to the current step
function stRender() {
  const n = LESSON_PTS.length;
  st.chips.querySelectorAll(".chip").forEach((chip, i) => {
    chip.classList.toggle("done", i < st.k - 1 || (st.k === n && i < n));
    chip.classList.toggle("active", i === st.k - 1 && st.k < n);
  });
  st.say.innerHTML = stText(st.k);
  st.say.classList.remove("swap");
  void st.say.offsetWidth;
  st.say.classList.add("swap");

  st.back.disabled = st.k === 0;
  st.all.disabled = st.k === n;
  st.next.querySelector(".lbl").textContent = st.k < n ? "Next point" : "On to the matrix \u2193";
}

// adds one boxed equation with animation
function stAppend(i, delay) {
  st.stage.insertAdjacentHTML("beforeend", eqBlockHTML(LESSON_PTS[i][0], LESSON_PTS[i][1], i, 3, "in fresh"));
  st.stage.lastElementChild.style.setProperty("--d", delay);
}

// Next / Back / Replay buttons for lesson 3
function stInit() {
  st.chips.innerHTML = LESSON_PTS
    .map(([x, y], i) => `<span class="chip ink-${i}">P<sub>${i + 1}</sub> (${fixMinus(x)}, ${y})</span>`)
    .join("");

  st.next.addEventListener("click", () => {
    if (st.k < LESSON_PTS.length) {
      stAppend(st.k, 0);
      st.k++;
      stRender();
    } else {
      document.getElementById("matrix").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  });
  st.all.addEventListener("click", () => {
    for (let i = st.k; i < LESSON_PTS.length; i++) stAppend(i, i - st.k);
    st.k = LESSON_PTS.length;
    stRender();
  });
  st.back.addEventListener("click", () => {
    if (st.k === 0) return;
    st.stage.lastElementChild.remove();
    st.k--;
    stRender();
  });
  stRender();
}

/* ============================================================
   17. Lesson 4: the matrix form  A x = b
   ============================================================ */

// LESSON 4: matrix form. hover or tap a row to see which equation it came from
function mfInit() {
  const deg = LESSON_PTS.length - 1;
  const A = LESSON_PTS.map(([x]) => {
    const X = parseNumber(x);
    const row = [];
    for (let k = deg; k >= 0; k--) row.push(X.pow(k));
    return row;
  });
  const b = LESSON_PTS.map(([, y]) => parseNumber(y));

  const table = (caption, label, cells, focusable) => {
    const body = cells
      .map((row, i) =>
        `<tr class="ink-${i}" data-r="${i}" style="--r:${i}"${focusable ? ' tabindex="0"' : ""}>` +
        row.map((c) => `<td>${c}</td>`).join("") + "</tr>")
      .join("");
    return `<div class="mf-col"><table class="mf" aria-label="${label}"><tbody>${body}</tbody></table>` +
      `<span class="mf-cap" aria-hidden="true">${caption}</span></div>`;
  };

  const host = document.getElementById("mform");
  host.innerHTML =
    table("A", "Matrix A", A.map((r) => r.map(show)), true) +
    '<span class="mf-op" aria-hidden="true">&middot;</span>' +
    table("x", "Unknowns x", LESSON_PTS.map((_, i) => [letter(i)]), false) +
    '<span class="mf-op" aria-hidden="true">=</span>' +
    table("b", "Matrix b", b.map((v) => [show(v)]), false);

  const say = document.getElementById("mf-say");
  const idle = "Pick a row.";

  const hot = (i) => {
    host.classList.add("has-hot");
    host.querySelectorAll("tr").forEach((tr) => tr.classList.toggle("hot", Number(tr.dataset.r) === i));
    const [x, y] = LESSON_PTS[i];
    say.innerHTML = `Row ${i + 1} is equation ${i + 1}, from the point (${fixMinus(x)}, ${y}): ` +
      `<span class="m">${linearHTML(A[i])} = ${show(b[i])}</span>`;
  };
  const cool = () => {
    host.classList.remove("has-hot");
    host.querySelectorAll("tr.hot").forEach((tr) => tr.classList.remove("hot"));
    say.textContent = idle;
  };

  host.addEventListener("pointerover", (e) => {
    const tr = e.target.closest("tr[data-r]");
    if (tr) hot(Number(tr.dataset.r));
  });
  host.addEventListener("pointerleave", cool);
  host.addEventListener("focusin", (e) => {
    const tr = e.target.closest("tr[data-r]");
    if (tr) hot(Number(tr.dataset.r));
  });
  host.addEventListener("focusout", cool);

  document.getElementById("aug-matrix").innerHTML = matrixHTML(A.map((row, i) => row.concat([b[i]])));
}

/* ============================================================
   18. Lesson 5 and the buttons that open the solver
   ============================================================ */

// buttons in the lessons that jump to the solver. solveNow = also press Solve
function goSolver(key, solveNow) {
  chooseDataset(key);
  if (solveNow) {
    trySolve(); /* scrolls to the answer by itself */
  } else {
    document.getElementById("solver").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }
}

// LESSON 5: the COVID buttons
function challengeInit() {
  document.getElementById("matrix-solve").addEventListener("click", () => goSolver("notes", true));
  document.getElementById("challenge-load").addEventListener("click", () => goSolver("covid", false));
  document.getElementById("challenge-solve").addEventListener("click", () => goSolver("covid", true));
}

/* ============================================================
   19. History (the point sets you solved before)
   ============================================================ */

// HISTORY: name of the saved data in the browser
const HISTORY_KEY = "cd-history";
// how many entries it keeps
const HISTORY_MAX = 12;

// history panel elements
const histEls = {
  list: document.getElementById("history-list"),
  empty: document.getElementById("history-empty"),
  clear: document.getElementById("history-clear"),
};

// so typed text can't break the page
const escapeHTML = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* read what an earlier visit saved (and ignore anything that doesn't look right) */
// reads the saved history. if the saved data is broken it's ignored
function readHistory() {
  try {
    const raw = JSON.parse(store.get(HISTORY_KEY) || "[]");
    if (!Array.isArray(raw)) return [];
    return raw
      .filter((h) =>
        h && Array.isArray(h.pts) && h.pts.length >= 2 &&
        h.pts.every((p) => Array.isArray(p) && parseNumber(p[0]) && parseNumber(p[1]))
      )
      .slice(0, HISTORY_MAX)
      .map((h) => {
        const pts = h.pts.map((p) => [String(p[0]).trim(), String(p[1]).trim()]);
        const mode = h.mode === "fit" ? "fit" : "through";
        const degree = mode === "fit" ? Math.min(MAX_FIT_DEGREE, Math.max(1, Number(h.degree) || 2)) : 0;
        return {
          id: Number(h.id) || Date.now(),
          sig: pts.map((p) => p.join(",")).join(";") + "|" + mode + degree,
          mode,
          degree,
          key: typeof h.key === "string" ? h.key : "custom",
          name: String(h.name || "My own points"),
          pts,
          ts: Number(h.ts) || Date.now(),
        };
      });
  } catch (e) {
    return [];
  }
}

// the history list in memory
let historyItems = readHistory();

// saves the list in the browser
function persistHistory() {
  store.set(HISTORY_KEY, JSON.stringify(historyItems));
}

// '5 min ago' text
function timeAgo(ts) {
  const minutes = Math.round((Date.now() - ts) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(ts).toLocaleDateString();
}

// short preview like (0, 1), (1, 3)...
function pointsPreview(pts) {
  const shown = pts.slice(0, 4).map(([x, y]) => `(${fixMinus(escapeHTML(x))}, ${fixMinus(escapeHTML(y))})`);
  return shown.join(", ") + (pts.length > 4 ? ", \u2026" : "");
}

// draws the history list. freshId = the new one that flashes
function renderHistory(freshId = null) {
  histEls.list.innerHTML = historyItems
    .map((h, i) => `
      <li class="hist ink-${i % 8}${h.id === freshId ? " fresh" : ""}" style="--i:${i}" data-id="${h.id}">
        <div class="hist-main">
          <p class="hist-name">${escapeHTML(h.name)}<span class="hist-n">${h.pts.length} points${h.mode === "fit" ? ` \u00b7 best fit, degree ${h.degree}` : ""}</span></p>
          <p class="hist-pts">${pointsPreview(h.pts)}</p>
          <p class="hist-time">${timeAgo(h.ts)}</p>
        </div>
        <div class="hist-actions">
          <button type="button" class="btn ghost small" data-act="load" aria-label="Load ${escapeHTML(h.name)} (${h.pts.length} points) into the input"><span class="lbl">Load</span></button>
          <button type="button" class="btn ghost small" data-act="solve" aria-label="Solve ${escapeHTML(h.name)} again"><span class="lbl">Solve again</span></button>
          <button type="button" class="pred-x" data-act="del" aria-label="Delete ${escapeHTML(h.name)} from history">&times;</button>
        </div>
      </li>`)
    .join("");
  histEls.empty.hidden = historyItems.length > 0;
  histEls.clear.disabled = historyItems.length === 0;
}

/* called after every successful solve */
// called after a solve. same points just move to the top
function saveHistory(pts) {
  const list = pts.map((p) => [p.xText.trim(), p.yText.trim()]);
  const mode = fit.mode;
  const degree = mode === "fit" ? fit.degree : 0;
  const sig = list.map((p) => p.join(",")).join(";") + "|" + mode + degree;
  const entry = {
    id: Date.now(),
    sig,
    mode,
    degree,
    key: dd.key,
    name: DATASETS[dd.key].label,
    pts: list,
    ts: Date.now(),
  };
  /* solving the same points again just moves them to the top */
  historyItems = [entry, ...historyItems.filter((h) => h.sig !== sig)].slice(0, HISTORY_MAX);
  persistHistory();
  renderHistory(entry.id);
}

/* put an old set of points back into the input table */
// Load button: puts the old points back into the table
function loadFromHistory(entry) {
  const key = DATASETS[entry.key] ? entry.key : "custom";
  const labels = DATASETS[key].labels;
  rows = entry.pts.map(([x, y], i) => ({ x, y, label: labels ? labels[i] || "" : "" }));
  setDataset(key);
  els.note.textContent = DATASETS[key].note;
  renderRows("all");
  setMethod(entry.mode, entry.degree);
  clearError();
}

// history buttons: load, solve again, delete, clear (2 clicks)
function historyInit() {
  histEls.list.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-act]");
    if (!btn) return;
    const li = btn.closest(".hist");
    const entry = historyItems.find((h) => String(h.id) === li.dataset.id);
    if (!entry) return;

    if (btn.dataset.act === "del") {
      const finish = () => {
        historyItems = historyItems.filter((h) => h !== entry);
        persistHistory();
        renderHistory();
      };
      li.classList.add("leaving");
      if (reduced) finish();
      else setTimeout(finish, 220);
      return;
    }

    loadFromHistory(entry);
    if (btn.dataset.act === "solve") {
      trySolve();
    } else {
      document.getElementById("input-section").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    }
  });

  /* two clicks to clear, so it can't happen by accident (no pop-up dialogs) */
  let armed = 0;
  const label = histEls.clear.querySelector(".lbl");
  histEls.clear.addEventListener("click", () => {
    if (!armed) {
      label.textContent = "Sure? Click again";
      armed = setTimeout(() => { armed = 0; label.textContent = "Clear history"; }, 3000);
      return;
    }
    clearTimeout(armed);
    armed = 0;
    label.textContent = "Clear history";
    historyItems = [];
    persistHistory();
    renderHistory();
  });

  renderHistory();
}

/* ============================================================
   20. Start
   ============================================================ */

// reveal everything that is on the page already
function revealStatic() {
  /* everything that is on the page from the start; the solver's
     results are revealed later, each time you press Solve */
  document.querySelectorAll(".reveal").forEach((el) => {
    if (!el.closest("#output")) reveal(el);
  });
}

// START. everything below runs once when the page opens
initPrefs();
splitTitle();
buildDropdown();
loadDataset("notes");
methodInit();
setDataset("notes");
initNav();
pgInit();
failInit();
gsInit();
stInit();
mfInit();
challengeInit();
predictInit();
historyInit();
revealStatic();
