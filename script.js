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
*/

"use strict";

/* ============================================================
   1. Exact fractions
   ============================================================ */

function gcd(a, b) {
  a = a < 0n ? -a : a;
  b = b < 0n ? -b : b;
  while (b) [a, b] = [b, a % b];
  return a;
}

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
  toNumber() { return Number(this.n) / Number(this.d); }
}

/* "3", "-2.5", ".5", "7/4"  ->  Frac  (or null if it isn't a number) */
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

function trimZeros(str) {
  return str.includes(".") ? str.replace(/0+$/, "").replace(/\.$/, "") : str;
}

/* decimal text, 4 decimals (or 4 significant digits for tiny numbers) */
function decimal(f) {
  if (f.isInt()) return f.n.toString();
  const v = f.toNumber();
  const text = Math.abs(v) >= 1 ? v.toFixed(4) : v.toPrecision(4);
  return trimZeros(text);
}

const MINUS = "\u2212";
const fixMinus = (s) => s.replace(/-/g, MINUS);

/* what we show in tables: integers exactly, others as decimals */
function show(f) {
  return fixMinus(decimal(f));
}

function fraction(f) {
  return f.isInt() ? f.n.toString() : `${f.n}/${f.d}`;
}

/* ============================================================
   2. Data sets
   ============================================================ */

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

let reduced = !!(
  window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches
);

const ease = {
  out: (t) => 1 - Math.pow(1 - t, 3),
  inOut: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
  back: (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  },
};

const PENS = ["#e0a800", "#2f80d0", "#2e9e55", "#d63a4a", "#8a5cc2", "#e07a1f", "#1a9a9a", "#c2518f"];

/* Elements with class "reveal" fade in when they scroll into view.
   If they have data-fx, a special effect runs at that moment too
   (numbers counting up, the graph drawing itself). */
const fxHandlers = {
  answer: (el) => { countUp(el); burst(el); },
  graph: () => animateGraph(),
};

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

function openDropdown() {
  dd.open = true;
  dd.list.hidden = false;
  dd.root.classList.add("open");
  dd.btn.setAttribute("aria-expanded", "true");
  setActive(dd.keys.indexOf(dd.key));
}

function closeDropdown(refocus) {
  if (!dd.open) return;
  dd.open = false;
  dd.list.hidden = true;
  dd.root.classList.remove("open");
  dd.btn.setAttribute("aria-expanded", "false");
  dd.btn.removeAttribute("aria-activedescendant");
  if (refocus) dd.btn.focus();
}

function setActive(i) {
  dd.active = i;
  dd.items.forEach((li, n) => li.classList.toggle("active", n === i));
  dd.btn.setAttribute("aria-activedescendant", dd.items[i].id);
}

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
function setDataset(key) {
  dd.key = key;
  dd.items.forEach((li) => li.setAttribute("aria-selected", String(li.dataset.key === key)));
  dd.label.textContent = DATASETS[key].label;
  dd.label.classList.remove("flip");
  void dd.label.offsetWidth; /* restart the little roll-in animation */
  dd.label.classList.add("flip");
}

/* the user picked a data set: show it and load its points */
function chooseDataset(key) {
  setDataset(key);
  loadDataset(key);
}

/* ============================================================
   5. Input table
   ============================================================ */

const MIN_POINTS = 2;
const MAX_POINTS = 8; /* 8 points = 8 unknowns: a to h */
const LETTERS = "abcdefgh".split("");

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

let rows = []; /* [{x: "text", y: "text"}] */

function loadDataset(key) {
  const set = DATASETS[key];
  rows = set.points.map(([x, y], i) => ({ x: String(x), y: String(y), label: set.labels ? set.labels[i] : "" }));
  els.note.textContent = set.note;
  renderRows("all");
  clearError();
}

/* enter: "all" = rows cascade in, a number = only that row slides in, null = none */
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
      tr.style.setProperty("--i", enter === "all" ? i : 0);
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
}

/* once the user edits a built-in set it becomes their own data */
function markCustom() {
  if (dd.key !== "custom") {
    setDataset("custom");
    els.note.textContent = DATASETS.custom.note;
    rows.forEach((r) => { r.label = ""; });
    els.table.classList.remove("labeled");
    els.body.querySelectorAll(".idx").forEach((td, i) => { td.innerHTML = `P<sub>${i + 1}</sub>`; });
  }
}

function showError(msg) {
  els.error.textContent = msg;
  els.error.classList.remove("shake");
  void els.error.offsetWidth;
  els.error.classList.add("shake");
}
function clearError() { els.error.textContent = ""; }

els.body.addEventListener("input", markCustom);

els.add.addEventListener("click", () => {
  if (rows.length >= MAX_POINTS) {
    showError(`This solver handles up to ${MAX_POINTS} points.`);
    return;
  }
  rows.push({ x: "", y: "" });
  markCustom();
  renderRows(rows.length - 1);
  clearError();
  const inputs = els.body.querySelectorAll("input");
  inputs[inputs.length - 2].focus();
});

els.clear.addEventListener("click", () => {
  rows = rows.map(() => ({ x: "", y: "" }));
  markCustom();
  renderRows("all");
  els.output.hidden = true;
  clearError();
});

/* ============================================================
   6. Writing the math
   ============================================================ */

const letter = (i) => `<i>${LETTERS[i]}</i>`;

/* Each term is wrapped in <span class="t"> so that on a narrow screen
   a long equation breaks between terms instead of scrolling sideways. */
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
function linearHTML(coefs) {
  const bodies = [];
  const negs = [];
  coefs.forEach((c, i) => {
    if (c.isZero()) return;
    bodies.push(
      c.abs().eq(new Frac(1n))
        ? letter(i)
        : c.isInt()
          ? `${c.abs().n}${letter(i)}`
          : `(${fixMinus(fraction(c.abs()))})${letter(i)}`
    );
    negs.push(c.isNeg());
  });
  return bodies.length ? joinTerms(bodies, negs) : "0";
}

/* a(4)^3 + b(4)^2 + c(4) + d   (before simplifying, like in the notes) */
function substitutionHTML(xText, degree) {
  const x = fixMinus(xText.trim());
  const parts = [];
  for (let i = 0; i <= degree; i++) {
    const k = degree - i;
    if (k === 0) parts.push(letter(i));
    else if (k === 1) parts.push(`${letter(i)}(<span class="pt">${x}</span>)`);
    else parts.push(`${letter(i)}(<span class="pt">${x}</span>)<sup>${k}</sup>`);
  }
  return joinTerms(parts);
}

/* ax^3 + bx^2 + cx + d  with the letters */
function generalFormHTML(degree) {
  const parts = [];
  for (let i = 0; i <= degree; i++) {
    const k = degree - i;
    if (k === 0) parts.push(letter(i));
    else if (k === 1) parts.push(`${letter(i)}<i>x</i>`);
    else parts.push(`${letter(i)}<i>x</i><sup>${k}</sup>`);
  }
  return `<span class="t"><i>P</i>(<i>x</i>) =</span> ${joinTerms(parts)}`;
}

/* the final polynomial with the real numbers */
function polynomialHTML(coefs) {
  const degree = coefs.length - 1;
  const bodies = [];
  const negs = [];
  coefs.forEach((c, i) => {
    if (c.isZero()) return;
    const k = degree - i;
    const abs = c.abs();
    const num = abs.isInt() ? abs.n.toString() : decimal(abs);
    let term = abs.eq(new Frac(1n)) && k > 0 ? "" : num;
    if (k === 1) term += "<i>x</i>";
    else if (k > 1) term += `<i>x</i><sup>${k}</sup>`;
    bodies.push(term);
    negs.push(c.isNeg());
  });
  const rhs = bodies.length ? joinTerms(bodies, negs) : "0";
  return `<span class="t"><i>P</i>(<i>x</i>) =</span> ${rhs}`;
}

/* One equation block, like in the notes: P(x) = ... line, then the boxed
   simplified equation with its circled number. cls = extra classes. */
function eqBlockHTML(xText, yText, i, degree, cls) {
  const x = parseNumber(xText);
  const y = parseNumber(yText);
  const row = [];
  for (let k = degree; k >= 0; k--) row.push(x.pow(k));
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
function matrixHTML(M, highlight = -1, prev = null) {
  const n = M.length;
  let html = `<div class="matrix-wrap"><table class="matrix"><thead><tr>`;
  for (let j = 0; j < n; j++) html += `<th>${LETTERS[j]}</th>`;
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
      steps.push({ text: `Swap R${col + 1} and R${p + 1}`, m: snap(), hl: col });
    }

    const pivot = M[col][col];
    if (!pivot.eq(new Frac(1n))) {
      M[col] = M[col].map((v) => v.div(pivot));
      steps.push({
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
        text: `R${r + 1} \u2190 R${r + 1} ${sign} ${show(f.abs())} \u00b7 R${col + 1}`,
        m: snap(),
        hl: r,
      });
    }
  }
  return { ok: true, steps };
}

/* ============================================================
   8. Solve button
   ============================================================ */

/* returns true when it worked, so the button can celebrate */
function solve() {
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

  for (let i = 0; i < pts.length; i++) {
    for (let j = i + 1; j < pts.length; j++) {
      if (pts[i].x.eq(pts[j].x)) {
        showError(`P${i + 1} and P${j + 1} have the same x. A polynomial can only give one y for each x, so change or remove one of them.`);
        return false;
      }
    }
  }

  const n = pts.length;
  const degree = n - 1;

  /* ----- setup ----- */
  document.getElementById("setup-text").innerHTML =
    `Given <b>${n}</b> points, the polynomial that goes through all of them has degree <b>${degree}</b> (that is ${n} unknowns: ${LETTERS.slice(0, n).join(", ")}).`;
  document.getElementById("general-form").innerHTML = generalFormHTML(degree);

  /* ----- one equation per point ----- */
  const matrix = [];
  let eqHTML = "";

  pts.forEach((p, i) => {
    const row = [];
    for (let k = degree; k >= 0; k--) row.push(p.x.pow(k));
    row.push(p.y);
    matrix.push(row);

    eqHTML += eqBlockHTML(p.xText, p.yText, i, degree, "reveal");
  });
  document.getElementById("equations-out").innerHTML = eqHTML;

  /* ----- solve ----- */
  document.getElementById("solve-vars").innerHTML =
    LETTERS.slice(0, n).map((l) => `<i>${l}</i>`).join(", ");

  const work = matrix.map((r) => r.slice());
  const result = gaussJordan(work);

  if (!result.ok) {
    showError("These points can't be solved. Check the numbers and try again.");
    return false;
  }

  let stepsHTML = `
    <div class="step reveal">
      <p class="step-title">Start (each row is one boxed equation)</p>
      ${matrixHTML(matrix)}
    </div>
    <details${result.steps.length <= 12 ? " open" : ""}>
      <summary>Row operations (${result.steps.length})</summary>`;
  result.steps.forEach((s, i) => {
    const prev = i === 0 ? matrix : result.steps[i - 1].m;
    stepsHTML += `
      <div class="step reveal">
        <p class="step-title">${i + 1}. ${s.text}</p>
        ${matrixHTML(s.m, s.hl, prev)}
      </div>`;
  });
  stepsHTML += `</details>
    <div class="step reveal">
      <p class="step-title">Done. Each row now reads <i>variable</i> = <i>number</i>.</p>
      ${matrixHTML(work)}
    </div>`;
  document.getElementById("matrix-steps").innerHTML = stepsHTML;

  /* ----- answer ----- */
  const coefs = work.map((r) => r[n]);

  lastCoefs = coefs;
  const xNums = pts.map((p) => p.x.toNumber());
  lastXRange = [Math.min(...xNums), Math.max(...xNums)];
  predictions.length = 0;
  const preset = DATASETS[dd.key] && DATASETS[dd.key].predict;
  if (preset) preset.forEach((p) => addPrediction(String(p.x), p.label));
  renderPredictions();
  predEls.error.textContent = "";

  document.getElementById("answer-values").innerHTML =
    `<div class="values">` +
    coefs.map((c, i) => {
      const exact = c.isInt() ? "" : `<small>= ${fixMinus(fraction(c))}</small>`;
      const approx = c.isInt() ? "=" : "\u2248";
      const text = decimal(c);
      /* count-up works on plain decimals only (not 1.2e-7 style numbers) */
      const dec = /e/i.test(text) ? -1 : (text.split(".")[1] || "").length;
      return `<div class="value" style="--i:${i}">${letter(i)} ${approx} <span class="num" data-v="${c.toNumber()}" data-dec="${dec}">${show(c)}</span>${exact}</div>`;
    }).join("") + `</div>`;

  document.getElementById("answer-poly").innerHTML = polynomialHTML(coefs);

  /* ----- check: put every point back in ----- */
  let checkHTML = `<div class="check"><b>Check:</b> put each x back into P(x).<ul>`;
  pts.forEach((p, i) => {
    let sum = new Frac(0n);
    coefs.forEach((c, k) => { sum = sum.add(c.mul(p.x.pow(degree - k))); });
    const good = sum.eq(p.y);
    checkHTML += `<li style="--i:${i}"><span class="${good ? "ok" : "no"}">${good ? "\u2713" : "\u2717"}</span>` +
      `<i>P</i>(${fixMinus(p.xText.trim())}) = ${show(sum)}</li>`;
  });
  document.getElementById("check").innerHTML = checkHTML + "</ul></div>";

  /* ----- show it all ----- */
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

/* solve, then let the button say so */
let doneTimer = 0;
function trySolve() {
  if (!solve()) return;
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

els.solve.addEventListener("click", trySolve);
els.replay.addEventListener("click", animateGraph);

/* ============================================================
   9. Graph (sizes itself to the screen, draws itself like a pen)
   ============================================================ */

function niceStep(range, target) {
  const rough = range / target;
  const mag = Math.pow(10, Math.floor(Math.log10(rough)));
  const norm = rough / mag;
  const step = norm < 1.5 ? 1 : norm < 3.5 ? 2 : norm < 7.5 ? 5 : 10;
  return step * mag;
}

function ticks(min, max, step) {
  const list = [];
  for (let v = Math.ceil(min / step) * step; v <= max + step * 1e-9; v += step) {
    list.push(Math.abs(v) < step * 1e-9 ? 0 : v);
  }
  return list;
}

const tickText = (v) => trimZeros(v.toFixed(2));

const canvas = document.getElementById("graph");
let lastGraph = null;
let lastWidth = 0;
let graphProgress = 1; /* 0 = just the grid, 1 = finished curve */
let graphFrame = 0;

/* progress: how much of the curve is drawn (0 to 1) */
function drawGraph(points, coefs, progress = graphProgress) {
  lastGraph = [points, coefs];
  graphProgress = progress;

  const W = Math.round(canvas.clientWidth);
  if (!W) return; /* hidden */
  lastWidth = W;
  const H = Math.round(Math.min(440, Math.max(260, W * 0.62)));
  const small = W < 480;

  const dpr = window.devicePixelRatio || 1;
  canvas.style.height = H + "px";
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const f = (x) => coefs.reduce((acc, c) => acc * x + c, 0); /* Horner */

  const extras = predictions.map((p) => ({
    x: p.x.toNumber(),
    y: p.y.toNumber(),
    label: p.label || `x = ${fixMinus(p.xText)}`,
  }));
  const xs = points.map((p) => p.x).concat(extras.map((e) => e.x));
  const ys = points.map((p) => p.y).concat(extras.map((e) => e.y));
  let xMin = Math.min(...xs), xMax = Math.max(...xs);
  let yMin = Math.min(...ys), yMax = Math.max(...ys);
  const xPad = (xMax - xMin || 1) * 0.12;
  const yPad = (yMax - yMin || 1) * 0.35;
  xMin -= xPad; xMax += xPad;
  yMin -= yPad; yMax += yPad;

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

  /* the curve, clipped to the plot area, drawn left to right */
  ctx.save();
  ctx.beginPath();
  ctx.rect(m.l, m.t, W - m.l - m.r, H - m.t - m.b);
  ctx.clip();

  const samples = Math.min(400, Math.max(120, W));
  const last = Math.floor(samples * progress);
  if (progress > 0) {
    ctx.strokeStyle = "#2f6fdb";
    ctx.lineWidth = 2.5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    for (let i = 0; i <= last; i++) {
      const x = xMin + ((xMax - xMin) * i) / samples;
      if (i === 0) ctx.moveTo(px(x), py(f(x)));
      else ctx.lineTo(px(x), py(f(x)));
    }
    ctx.stroke();

    /* the pen tip, while it is still writing */
    if (progress < 1) {
      const x = xMin + ((xMax - xMin) * last) / samples;
      ctx.beginPath();
      ctx.arc(px(x), py(f(x)), 5, 0, Math.PI * 2);
      ctx.fillStyle = "#1d2740";
      ctx.fill();
    }
  }
  ctx.restore();

  /* the points pop in when the curve reaches them */
  points.forEach((p, i) => {
    const reach = (p.x - xMin) / (xMax - xMin);
    const t = Math.min(1, Math.max(0, (progress - reach) / 0.07));
    if (t <= 0) return;
    ctx.beginPath();
    ctx.arc(px(p.x), py(p.y), (small ? 5 : 6) * ease.back(t), 0, Math.PI * 2);
    ctx.fillStyle = PENS[i % 8];
    ctx.fill();
    ctx.lineWidth = 2;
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
function countUp(root) {
  if (reduced) return;
  root.querySelectorAll(".num").forEach((el, i) => {
    const to = Number(el.dataset.v);
    const dec = Number(el.dataset.dec);
    if (!isFinite(to) || dec < 0) return;

    const finalText = el.textContent;
    const delay = 250 + i * 90;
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

let lastCoefs = null;
let lastXRange = [0, 0];
const predictions = []; /* {x: Frac, xText, y: Frac, label} */
const MAX_PREDICTIONS = 6;

const predEls = {
  input: document.getElementById("predict-x"),
  add: document.getElementById("predict-add"),
  list: document.getElementById("prediction-list"),
  warn: document.getElementById("predict-warn"),
  error: document.getElementById("predict-error"),
};

/* P(x) with exact fractions (Horner's method) */
function evalPoly(coefs, x) {
  return coefs.reduce((acc, c) => acc.mul(x).add(c), new Frac(0n));
}

function addPrediction(xText, label = "") {
  if (!lastCoefs || predictions.length >= MAX_PREDICTIONS) return false;
  const x = parseNumber(xText);
  if (!x) return false;
  predictions.push({ x, xText: xText.trim(), y: evalPoly(lastCoefs, x), label });
  return true;
}

/* 29219 -> 29,219 (whole numbers only) */
function bigNum(f) {
  return f.isInt() ? fixMinus(f.n.toLocaleString("en-US")) : show(f);
}

/* the "Final answer" card at the top of the results */
function renderFinal() {
  if (!lastCoefs) return;
  document.getElementById("final-poly").innerHTML = polynomialHTML(lastCoefs);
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
      `A polynomial is built to pass through your points, not to forecast, so out there it can be far from what really happens.`;
  }
}

function redrawGraphNow() {
  if (lastGraph) drawGraph(lastGraph[0], lastGraph[1]);
}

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

const store = {
  get(key) { try { return window.localStorage.getItem(key); } catch (e) { return null; } },
  set(key, value) { try { window.localStorage.setItem(key, value); } catch (e) { /* ignore */ } },
};

const SIZE_NAMES = ["normal", "large", "extra large"];

function setMotion(on, save) {
  reduced = !on;
  document.documentElement.dataset.motion = on ? "on" : "off";
  const btn = document.getElementById("tool-motion");
  btn.setAttribute("aria-pressed", String(on));
  btn.querySelector(".tl").textContent = on ? "Motion on" : "Motion off";
  if (save) store.set("cd-motion", on ? "on" : "off");
}

function setSize(i, save) {
  document.documentElement.dataset.size = String(i);
  const next = SIZE_NAMES[(i + 1) % SIZE_NAMES.length];
  document.getElementById("tool-size").setAttribute(
    "aria-label",
    `Text size: ${SIZE_NAMES[i]}. Press to switch to ${next}.`
  );
  if (save) store.set("cd-size", String(i));
}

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

const CHALK = {
  text: "#f3efe2",
  dim: "rgba(243, 239, 226, 0.6)",
  grid: "rgba(243, 239, 226, 0.1)",
  yellow: "#ffd84d",
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));

/* sizes a canvas to its box and the screen's pixel density */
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
const PG_START = [[1, 3], [3.6, 7.2], [6.2, 2.6], [9, 6.4]];
const PG_MIN_GAP = 0.3;
const PG_MAX = 8;
const SHAPES = {
  2: "a straight line",
  3: "a parabola",
  4: "a cubic curve",
  5: "a quartic curve",
  6: "a quintic curve",
  7: "a degree 6 curve",
  8: "a degree 7 curve",
};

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

function bumpText(el, text) {
  const value = String(text);
  if (el.textContent === value) return;
  el.textContent = value;
  el.classList.remove("bump");
  void el.offsetWidth;
  el.classList.add("bump");
}

function pgInfo() {
  const n = pg.pts.length;
  bumpText(document.getElementById("pg-n"), n);
  bumpText(document.getElementById("pg-deg"), n - 1);
  document.getElementById("pg-name").textContent = `(${SHAPES[n]})`;
  document.getElementById("pg-form").innerHTML = generalFormHTML(n - 1);
}

function pgStatus(text) {
  document.getElementById("pg-status").textContent = text;
}

function pgSelectedText() {
  const p = pg.pts[pg.sel];
  return `Dot ${pg.sel + 1} is at (${p.x.toFixed(1)}, ${p.y.toFixed(1)}).`;
}

function pgReset() {
  if (pg.stop) pg.stop();
  const now = performance.now();
  pg.pts = PG_START.map(([x, y], i) => ({ x, y, born: now + i * 110 }));
  pg.sel = 0;
  pgInfo();
  pgDraw();
}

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

function pgMoveTo(i, x, y) {
  const p = pg.pts[i];
  const nx = clamp(x, 0.2, 9.8);
  const ny = clamp(y, 0.3, 9.7);
  /* two dots can't share an x: that would break "one y for each x" */
  if (pg.pts.every((q, j) => j === i || Math.abs(q.x - nx) >= PG_MIN_GAP)) p.x = nx;
  p.y = ny;
  pgDraw();
}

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

const gsP = (x) => ((gs.vals.a * x + gs.vals.b) * x + gs.vals.c) * x + gs.vals.d;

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

function gsSetKnobs(values) {
  gs.keys.forEach((k) => {
    gs.vals[k] = values[k];
    document.getElementById(`k-${k}`).value = String(values[k]);
  });
}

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

const LESSON_PTS = [["-1", "0"], ["0", "2"], ["4", "1"], ["2", "3"]];

const st = {
  k: 0,
  stage: document.getElementById("eq-stage"),
  chips: document.getElementById("eq-chips"),
  say: document.getElementById("eq-say"),
  back: document.getElementById("eq-back"),
  next: document.getElementById("eq-next"),
  all: document.getElementById("eq-all"),
};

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

function stAppend(i, delay) {
  st.stage.insertAdjacentHTML("beforeend", eqBlockHTML(LESSON_PTS[i][0], LESSON_PTS[i][1], i, 3, "in fresh"));
  st.stage.lastElementChild.style.setProperty("--d", delay);
}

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

function goSolver(key, solveNow) {
  chooseDataset(key);
  if (solveNow) {
    trySolve(); /* scrolls to the answer by itself */
  } else {
    document.getElementById("solver").scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
  }
}

function challengeInit() {
  document.getElementById("matrix-solve").addEventListener("click", () => goSolver("notes", true));
  document.getElementById("challenge-load").addEventListener("click", () => goSolver("covid", false));
  document.getElementById("challenge-solve").addEventListener("click", () => goSolver("covid", true));
}

/* ============================================================
   19. History (the point sets you solved before)
   ============================================================ */

const HISTORY_KEY = "cd-history";
const HISTORY_MAX = 12;

const histEls = {
  list: document.getElementById("history-list"),
  empty: document.getElementById("history-empty"),
  clear: document.getElementById("history-clear"),
};

const escapeHTML = (text) =>
  String(text).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

/* read what an earlier visit saved (and ignore anything that doesn't look right) */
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
        return {
          id: Number(h.id) || Date.now(),
          sig: pts.map((p) => p.join(",")).join(";"),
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

let historyItems = readHistory();

function persistHistory() {
  store.set(HISTORY_KEY, JSON.stringify(historyItems));
}

function timeAgo(ts) {
  const minutes = Math.round((Date.now() - ts) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  return new Date(ts).toLocaleDateString();
}

function pointsPreview(pts) {
  const shown = pts.slice(0, 4).map(([x, y]) => `(${fixMinus(escapeHTML(x))}, ${fixMinus(escapeHTML(y))})`);
  return shown.join(", ") + (pts.length > 4 ? ", \u2026" : "");
}

function renderHistory(freshId = null) {
  histEls.list.innerHTML = historyItems
    .map((h, i) => `
      <li class="hist ink-${i % 8}${h.id === freshId ? " fresh" : ""}" style="--i:${i}" data-id="${h.id}">
        <div class="hist-main">
          <p class="hist-name">${escapeHTML(h.name)}<span class="hist-n">${h.pts.length} points</span></p>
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
function saveHistory(pts) {
  const list = pts.map((p) => [p.xText.trim(), p.yText.trim()]);
  const sig = list.map((p) => p.join(",")).join(";");
  const entry = {
    id: Date.now(),
    sig,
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
function loadFromHistory(entry) {
  const key = DATASETS[entry.key] ? entry.key : "custom";
  const labels = DATASETS[key].labels;
  rows = entry.pts.map(([x, y], i) => ({ x, y, label: labels ? labels[i] || "" : "" }));
  setDataset(key);
  els.note.textContent = DATASETS[key].note;
  renderRows("all");
  clearError();
}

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

function revealStatic() {
  /* everything that is on the page from the start; the solver's
     results are revealed later, each time you press Solve */
  document.querySelectorAll(".reveal").forEach((el) => {
    if (!el.closest("#output")) reveal(el);
  });
}

initPrefs();
splitTitle();
buildDropdown();
loadDataset("notes");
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
