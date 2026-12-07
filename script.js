/* Connect the Dots
   Graph paper, blue-black ink, and the same pen colors used for each
   equation in the notes.

   Layout rules (so everything lines up):
   - one column, one left edge: header, sheets and footer share it
   - one border width, one corner radius, one spacing scale
   - every control is at least 44px tall (touch friendly)

   Motion rules:
   - things "get written": underlines draw, boxes get highlighted, curves are drawn
   - controls feel like paper stickers: they lift on hover and press flat on click
   - everything switches off for people who prefer reduced motion
*/

:root {
  --paper: #f7f9fb;
  --grid: #dfe7ee;
  --sheet: #ffffff;
  --ink: #1d2740;
  --muted: #5d6a82;
  --line: #c9d3de;
  --accent: #2f6fdb;
  --good: #2e9e55;
  --bad: #d63a4a;
  --marker: #ffe27a;

  --pen-0: #e0a800;
  --pen-1: #2f80d0;
  --pen-2: #2e9e55;
  --pen-3: #d63a4a;
  --pen-4: #8a5cc2;
  --pen-5: #e07a1f;
  --pen-6: #1a9a9a;
  --pen-7: #c2518f;

  --hand: "Caveat", "Segoe Print", "Comic Sans MS", cursive;
  --body: "Source Sans 3", "Segoe UI", system-ui, -apple-system, sans-serif;
  --math: "Cambria Math", "STIX Two Math", Georgia, serif;

  --s1: 0.375rem;
  --s2: 0.75rem;
  --s3: 1.25rem;
  --s4: 2rem;

  --bw: 1.5px;
  --r: 4px;
  --control: 2.75rem; /* 44px */
  --side: clamp(0.875rem, 4vw, 1.25rem);
  --wrap: 48rem;

  --ease: cubic-bezier(0.2, 0.8, 0.2, 1);
  --spring: cubic-bezier(0.34, 1.56, 0.64, 1);
}

*,
*::before,
*::after { box-sizing: border-box; }

html {
  -webkit-text-size-adjust: 100%;
  text-size-adjust: 100%;
}

/* page background = graph paper made with CSS lines (no image) */
body {
  margin: 0;
  color: var(--ink);
  font-family: var(--body);
  font-size: 1.0625rem;
  line-height: 1.5;
  background-color: var(--paper);
  background-image:
    linear-gradient(var(--grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--grid) 1px, transparent 1px);
  background-size: 28px 28px;
  overflow-x: hidden;
}

.top,
main,
footer {
  width: 100%;
  max-width: var(--wrap);
  margin-inline: auto;
  padding-inline:
    calc(var(--side) + env(safe-area-inset-left, 0px))
    calc(var(--side) + env(safe-area-inset-right, 0px));
}

/* ============================================================
   Keyframes
   ============================================================ */

/* ANIMATION rise: things slide up and fade in */
@keyframes rise {
  from { opacity: 0; transform: translateY(18px); }
  to   { opacity: 1; transform: none; }
}
@keyframes rise-sm {
  from { opacity: 0; transform: translateY(8px); }
  to   { opacity: 1; transform: none; }
}
/* ANIMATION leave: a row shrinks away when deleted */
@keyframes leave {
  to { opacity: 0; transform: translateX(-16px) scale(0.96); }
}
@keyframes pop {
  0%   { opacity: 0; transform: scale(0.4); }
  65%  { opacity: 1; transform: scale(1.12); }
  100% { opacity: 1; transform: scale(1); }
}
/* ANIMATION drop: title letters fall in */
@keyframes drop {
  0%   { opacity: 0; transform: translateY(-0.7em) rotate(-8deg); }
  55%  { opacity: 1; transform: translateY(0.07em) rotate(2deg); }
  100% { opacity: 1; transform: none; }
}
@keyframes draw {
  to { stroke-dashoffset: 0; }
}
/* ANIMATION grow: things pop in */
@keyframes grow {
  from { transform: scaleX(0); }
  to   { transform: scaleX(1); }
}
@keyframes swipe {
  from { background-size: 0% 100%; }
  to   { background-size: 100% 100%; }
}
/* ANIMATION underline: a line gets drawn */
@keyframes underline {
  from { background-size: 0% 3px; }
  to   { background-size: 100% 3px; }
}
@keyframes shake {
  0%, 100% { transform: translateX(0); }
  20% { transform: translateX(-6px); }
  40% { transform: translateX(5px); }
  60% { transform: translateX(-4px); }
  80% { transform: translateX(3px); }
}
/* ANIMATION flash: yellow flash for changed cells */
@keyframes flash {
  from { background-color: #ffd95a; }
  to   { background-color: transparent; }
}
@keyframes unfold {
  from { opacity: 0; transform: scaleY(0.6) translateY(-6px); }
  to   { opacity: 1; transform: none; }
}
/* ANIMATION write: the sketch in the header draws itself */
@keyframes write {
  0%, 100% { transform: translate(0, 0) rotate(0); }
  25% { transform: translate(2px, -1px) rotate(10deg); }
  75% { transform: translate(-2px, 1px) rotate(-8deg); }
}
@keyframes ripple {
  from { transform: scale(0); opacity: 0.28; }
  to   { transform: scale(1); opacity: 0; }
}
/* ANIMATION flip */
@keyframes flip {
  from { opacity: 0; transform: translateY(0.6em); }
  to   { opacity: 1; transform: none; }
}
@keyframes burst {
  0%   { opacity: 1; transform: translate(0, 0) scale(1); }
  100% { opacity: 0; transform: translate(var(--dx), var(--dy)) scale(0.2); }
}
/* ANIMATION bob: little up and down */
@keyframes bob {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

/* ============================================================
   Header
   ============================================================ */

.top {
  display: grid;
  gap: var(--s3);
  align-items: center;
  padding-top: clamp(2rem, 8vw, 3.5rem);
  padding-bottom: var(--s3);
}

/* TITLE: Connect the Dots */
.top h1 {
  margin: 0;
  font-family: var(--hand);
  font-size: clamp(3.2rem, 14vw, 5.6rem);
  font-weight: 700;
  line-height: 0.95;
}

/* the script splits the title into words and letters */
.top h1 .word { display: inline-block; white-space: nowrap; margin-right: 0.22em; }
.top h1 .ch {
  display: inline-block;
  opacity: 0;
  animation: drop 0.7s var(--spring) calc(var(--i) * 45ms + 100ms) forwards;
  transition: transform 0.25s var(--spring), color 0.2s;
}
@media (hover: hover) {
  .top h1 .ch:hover {
    color: var(--c, var(--accent));
    transform: translateY(-0.1em) rotate(-5deg) scale(1.08);
  }
}

.subtitle {
  position: relative;
  display: inline-block;
  margin: var(--s1) 0 var(--s2);
  font-family: var(--hand);
  font-size: clamp(1.4rem, 5vw, 1.8rem);
  line-height: 1.1;
  color: var(--accent);
  animation: rise-sm 0.6s var(--ease) 0.7s both;
}
/* subtitle: Polynomial Curve Fitting */
.subtitle::after {
  content: "";
  position: absolute;
  left: 0; right: 0; bottom: -4px;
  height: 3px;
  border-radius: 2px;
  background: var(--marker);
  transform-origin: left;
  animation: grow 0.7s var(--ease) 1.1s both;
}

.lede {
  margin: 0;
  max-width: 56ch;
  color: var(--muted);
  animation: rise-sm 0.6s var(--ease) 0.9s both;
}

/* hero sketch */
/* little sketch in the header corner */
.hero-art {
  width: min(100%, 15rem);
  height: auto;
  overflow: visible;
}
.hero-art path {
  fill: none;
  stroke-linecap: round;
  stroke-dasharray: 1;
  stroke-dashoffset: 1;
}
.hero-art .axis {
  stroke: var(--ink);
  stroke-width: 1.6;
  animation: draw 0.8s var(--ease) 0.3s forwards;
}
.hero-art .curve {
  stroke: var(--accent);
  stroke-width: 3.5;
  animation: draw 2.2s cubic-bezier(0.6, 0.05, 0.3, 1) 0.8s forwards;
}
.hero-art .dot {
  stroke: #fff;
  stroke-width: 2.5;
  opacity: 0;
  transform-box: fill-box;
  transform-origin: center;
  animation: pop 0.55s var(--spring) forwards, bob 3.2s ease-in-out 3.4s infinite;
}
.hero-art .d0 { fill: var(--pen-0); animation-delay: 0.7s, 3.4s; }
.hero-art .d1 { fill: var(--pen-1); animation-delay: 1.4s, 3.8s; }
.hero-art .d2 { fill: var(--pen-2); animation-delay: 2.1s, 4.2s; }
.hero-art .d3 { fill: var(--pen-3); animation-delay: 2.8s, 4.6s; }

@media (min-width: 40rem) {
  .top { grid-template-columns: 1fr auto; gap: var(--s4); }
  .hero-art { width: 13rem; }
}

/* ============================================================
   Sheets
   ============================================================ */

main { padding-bottom: var(--s3); }

/* SHEET: the white paper boxes (input, history, results) */
.sheet {
  position: relative;
  min-width: 0;
  margin-bottom: var(--s3);
  padding: clamp(1rem, 4vw, 1.5rem);
  background: var(--sheet);
  border: var(--bw) solid var(--ink);
  border-radius: var(--r);
  box-shadow: 4px 4px 0 var(--line);
}
#input-section { z-index: 5; } /* so the dropdown stays above the sheets below */
.sheet > :last-child { margin-bottom: 0; }

/* reveal on scroll: the script adds .in when the element is seen */
.reveal { opacity: 0; }
.reveal.in { animation: rise 0.6s var(--ease) calc(var(--i, 0) * 80ms) both; }

.sheet .sheet-title {
  position: relative;
  display: inline-block;
  margin: 0 0 var(--s2);
  font-family: var(--hand);
  font-size: clamp(1.7rem, 6vw, 2.1rem);
  font-weight: 700;
  line-height: 1.1;
}
.sheet .sheet-title::after {
  content: "";
  position: absolute;
  left: 0; right: 0; bottom: -2px;
  height: 3px;
  border-radius: 2px;
  background: var(--u, var(--pen-0));
  transform: scaleX(0);
  transform-origin: left;
}
.sheet.in .sheet-title::after { animation: grow 0.6s var(--ease) 0.35s forwards; }

#output .sheet:nth-child(2) { --u: var(--pen-1); }
#output .sheet:nth-child(3) { --u: var(--pen-3); }
#output .sheet:nth-child(4) { --u: var(--pen-4); }
#output .sheet:nth-child(5) { --u: var(--pen-2); }
#output .sheet:nth-child(6) { --u: var(--pen-6); }
#output .sheet:nth-child(7) { --u: var(--pen-5); }
#input-section { --u: var(--pen-0); }

.sheet-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s2);
  margin-bottom: var(--s2);
}
.sheet-head .sheet-title { margin: 0; }

/* small gray helper text */
.note {
  margin: 0 0 var(--s2);
  font-size: 0.95rem;
  color: var(--muted);
}

/* ============================================================
   Controls: inputs
   ============================================================ */

input[type="text"],
.dd-btn,
.btn,
.remove {
  min-height: var(--control);
  border: var(--bw) solid var(--line);
  border-radius: var(--r);
  font: inherit;
  touch-action: manipulation;
}

/* INPUT BOXES for x and y */
input[type="text"] {
  width: 100%;
  min-width: 0;
  padding: 0 var(--s2);
  color: var(--ink);
  background: #fff;
  transition: border-color 0.15s, box-shadow 0.2s var(--ease), transform 0.2s var(--ease);
}
input[type="text"]:hover { border-color: var(--muted); }
input[type="text"]:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 3px 3px 0 color-mix(in srgb, var(--accent) 45%, transparent);
  transform: translate(-1px, -1px);
}

.btn:focus-visible,
.remove:focus-visible,
.dd-btn:focus-visible,
summary:focus-visible {
  outline: 3px solid color-mix(in srgb, var(--accent) 45%, transparent);
  outline-offset: 2px;
}

/* ============================================================
   Controls: dropdown
   ============================================================ */

.data-pick {
  display: grid;
  grid-template-columns: auto minmax(0, 1fr);
  align-items: center;
  gap: var(--s2);
  margin-bottom: var(--s1);
}
.dd-title { font-weight: 600; }

.dropdown { position: relative; min-width: 0; }

/* DROPDOWN button (the custom one) */
.dd-btn {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s2);
  padding: 0 var(--s2);
  text-align: left;
  color: var(--ink);
  background: #fff;
  border-color: var(--ink);
  box-shadow: 3px 3px 0 var(--line);
  cursor: pointer;
  transition: transform 0.15s var(--ease), box-shadow 0.15s var(--ease);
}
.dd-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--line); }
.dropdown.open .dd-btn { box-shadow: 3px 3px 0 color-mix(in srgb, var(--accent) 45%, transparent); }

.dd-current {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-weight: 600;
}
.dd-current.flip { animation: flip 0.3s var(--ease); }

.dd-caret {
  flex: none;
  width: 0.55rem;
  height: 0.55rem;
  margin-top: -0.2rem;
  border-right: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
  transform: rotate(45deg);
  transition: transform 0.25s var(--spring), margin 0.25s var(--spring);
}
.dropdown.open .dd-caret { transform: rotate(225deg); margin-top: 0.2rem; }

.dd-list {
  position: absolute;
  z-index: 20;
  top: calc(100% + 8px);
  left: 0; right: 0;
  margin: 0;
  padding: var(--s1);
  list-style: none;
  background: #fff;
  border: var(--bw) solid var(--ink);
  border-radius: var(--r);
  box-shadow: 4px 4px 0 var(--line);
  transform-origin: top center;
  animation: unfold 0.22s var(--ease);
}
.dd-list[hidden] { display: none; }

/* DROPDOWN items in the list */
.dd-item {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--s2);
  min-height: var(--control);
  padding: 0 var(--s2);
  border-radius: 3px;
  cursor: pointer;
  background: linear-gradient(var(--marker), var(--marker)) no-repeat left / 0% 100%;
  transition: background-size 0.3s var(--ease);
  animation: rise-sm 0.28s var(--ease) calc(var(--i) * 40ms) both;
}
.dd-item.active { background-size: 100% 100%; }
.dd-item[aria-selected="true"] { font-weight: 600; }

.dd-tick {
  color: var(--good);
  font-weight: 700;
  transform: scale(0);
}
.dd-item[aria-selected="true"] .dd-tick { animation: pop 0.4s var(--spring) 0.15s forwards; }

/* ============================================================
   Points table
   ============================================================ */

/* POINTS TABLE where you type x and y */
.points {
  width: 100%;
  table-layout: fixed;
  border-collapse: separate;
  border-spacing: 0 var(--s1);
  margin: 0 0 var(--s2);
}

.points th {
  padding: 0 0 0 2px;
  text-align: left;
  font-family: var(--math);
  font-style: italic;
  font-weight: 400;
  font-size: 1.1rem;
  color: var(--muted);
}
.points th:first-child,
.points td.idx { width: 2.75rem; }
.points th:last-child,
.points td.del { width: calc(var(--control) + var(--s1)); }

.points td { padding: 0; vertical-align: middle; }
.points td + td { padding-left: var(--s1); }

.points td.idx {
  font-family: var(--math);
  font-size: 0.95rem;
  color: var(--muted);
}

.points input { font-family: var(--math); font-size: 1.05rem; }
.points input.bad {
  border-color: var(--bad);
  background: #fff6f6;
  animation: shake 0.4s;
}

.points tr.enter td { animation: rise-sm 0.4s var(--ease) calc(var(--i, 0) * 70ms) both; }
.points tr.leaving td { animation: leave 0.22s ease-in both; }

/* the x button that removes a row */
.remove {
  width: var(--control);
  padding: 0;
  background: #fff;
  color: var(--muted);
  font-size: 1.4rem;
  line-height: 1;
  cursor: pointer;
  transition: transform 0.3s var(--spring), color 0.15s, border-color 0.15s, background 0.15s;
}
@media (hover: hover) {
  .remove:hover {
    color: #fff;
    background: var(--bad);
    border-color: var(--bad);
    transform: rotate(90deg);
  }
}
.remove:active { transform: scale(0.88); }

/* ============================================================
   Controls: sticker buttons
   ============================================================ */

/* row of buttons (add point, clear, solve) */
.actions {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: var(--s2);
}

.btn {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--s1);
  padding: 0 var(--s3);
  font-weight: 600;
  color: var(--ink);
  background: #fff;
  border-color: var(--ink);
  box-shadow: 3px 3px 0 var(--ink);
  cursor: pointer;
  transition: transform 0.15s var(--ease), box-shadow 0.15s var(--ease), background 0.25s, color 0.25s;
}

/* highlighter that swipes across on hover */
/* STICKER BUTTONS. lift on hover, press flat on click */
.btn::before {
  content: "";
  position: absolute;
  inset: 0;
  z-index: -1;
  background: var(--marker);
  transform: scaleX(0);
  transform-origin: left;
  transition: transform 0.35s var(--ease);
}

@media (hover: hover) {
  .btn:hover {
    transform: translate(-1px, -1px);
    box-shadow: 4px 4px 0 var(--ink);
  }
  .btn:hover::before { transform: scaleX(1); }
}
.btn:active {
  transform: translate(3px, 3px);
  box-shadow: 0 0 0 var(--ink);
}

.btn .plus,
.btn .spin {
  display: inline-block;
  font-size: 1.25rem;
  line-height: 1;
  transition: transform 0.4s var(--spring);
}
@media (hover: hover) {
  .btn:hover .plus { transform: rotate(180deg) scale(1.15); }
  .btn:hover .spin { transform: rotate(360deg); }
}

.btn.small { min-height: 2.25rem; padding: 0 var(--s2); box-shadow: 2px 2px 0 var(--ink); }

/* the main button */
.btn.solid {
  grid-column: 1 / -1;
  color: #fff;
  background: var(--ink);
  box-shadow: 3px 3px 0 var(--accent);
}
.btn.solid::before { background: var(--accent); }
@media (hover: hover) {
  .btn.solid:hover { box-shadow: 4px 4px 0 var(--accent); }
  .btn.solid:hover .pencil { animation: write 0.7s ease-in-out infinite; }
}
.btn.solid:active { box-shadow: 0 0 0 var(--accent); }
.btn.solid .lbl { display: inline-block; }

.btn.solid.done { background: var(--good); box-shadow: 3px 3px 0 var(--ink); }
.btn.solid.done::before { transform: scaleX(0); }
.btn.solid.done .lbl { animation: pop 0.45s var(--spring); }
.btn.solid.done .pencil { display: none; }

/* click ripple (added by the script) */
.ripple {
  position: absolute;
  z-index: 0;
  border-radius: 50%;
  background: currentColor;
  pointer-events: none;
  animation: ripple 0.6s ease-out forwards;
}

/* error message (shakes) */
.error {
  min-height: 1.5em;
  margin: var(--s2) 0 0;
  color: var(--bad);
  font-weight: 600;
}
.error:empty { min-height: 0; margin: 0; }
.error.shake { animation: shake 0.4s; }

/* ============================================================
   Math
   ============================================================ */

.math {
  margin: var(--s1) 0;
  font-family: var(--math);
  font-size: 1.15rem;
  overflow-wrap: anywhere;
}
.math.big { font-size: clamp(1.15rem, 4.6vw, 1.5rem); line-height: 1.6; }

.math i, .eq-line i, .eq-box i, .value i { font-style: italic; }
sup { font-size: 0.7em; line-height: 0; }

/* every term stays whole, lines only break between terms */
.t { white-space: nowrap; }

.eq-block { margin: 0 0 var(--s3); }
.eq-block:last-child { margin-bottom: 0; }

/* EQUATION line. wraps on phones so no sideways scroll */
.eq-line {
  margin: 0 0 var(--s1);
  font-family: var(--math);
  font-size: clamp(1rem, 4vw, 1.15rem);
  line-height: 1.7;
}

.eq-row {
  display: flex;
  align-items: center;
  gap: var(--s2);
}

/* the boxed equation with the colored pen border */
.eq-box {
  flex: 0 1 auto;
  min-width: 0;
  padding: 0.25rem var(--s2);
  border: 2px solid var(--pen);
  border-radius: 2px;
  background: linear-gradient(
      color-mix(in srgb, var(--pen) 12%, #fff),
      color-mix(in srgb, var(--pen) 12%, #fff)
    ) no-repeat left / 100% 100%;
  font-family: var(--math);
  font-size: clamp(1.05rem, 4.2vw, 1.2rem);
  line-height: 1.5;
}
.eq-block.in .eq-box { animation: swipe 0.8s var(--ease) 0.3s backwards; }

.eq-num {
  flex: none;
  width: 1.75rem;
  height: 1.75rem;
  display: grid;
  place-items: center;
  border: var(--bw) solid var(--ink);
  border-radius: 50%;
  font-family: var(--hand);
  font-size: 1.25rem;
  line-height: 1;
}
.eq-block.in .eq-num { animation: pop 0.5s var(--spring) 0.8s backwards; }

.ink-0 { --pen: var(--pen-0); }
.ink-1 { --pen: var(--pen-1); }
.ink-2 { --pen: var(--pen-2); }
.ink-3 { --pen: var(--pen-3); }
.ink-4 { --pen: var(--pen-4); }
.ink-5 { --pen: var(--pen-5); }
.ink-6 { --pen: var(--pen-6); }
.ink-7 { --pen: var(--pen-7); }

/* the point inside P(x) gets underlined in its pen color */
/* the underline under the point, same pen color as the box */
.eq-line .pt {
  background: linear-gradient(var(--pen), var(--pen)) no-repeat left bottom / 100% 3px;
}
.eq-block.in .pt { animation: underline 0.5s var(--ease) 0.2s backwards; }

/* ============================================================
   Elimination steps
   ============================================================ */

.step { margin: 0 0 var(--s3); }
.step-title { margin: 0 0 var(--s1); font-family: var(--math); }

details {
  margin: 0 0 var(--s3);
  padding: var(--s2) 0 0;
  border-top: 1px solid var(--line);
}
/* folded boxes (row operations) */
summary {
  display: flex;
  align-items: center;
  gap: var(--s1);
  min-height: var(--control);
  font-weight: 600;
  cursor: pointer;
  list-style: none;
}
summary::-webkit-details-marker { display: none; }
summary::before {
  content: "\25B8";
  display: inline-block;
  transition: transform 0.25s var(--spring);
}
details[open] > summary::before { transform: rotate(90deg); }
details[open] > summary { margin-bottom: var(--s2); }
details > .step:last-child { margin-bottom: 0; }

/* MATRIX box. scrolls inside itself if it's too wide */
.matrix-wrap {
  max-width: 100%;
  overflow-x: auto;
  -webkit-overflow-scrolling: touch;
}

table.matrix {
  border-collapse: collapse;
  border-left: 2px solid var(--ink);
  border-right: 2px solid var(--ink);
  font-family: var(--math);
  font-size: clamp(0.9rem, 3.6vw, 1.05rem);
}
.matrix th {
  padding: 2px var(--s2);
  text-align: right;
  font-weight: 400;
  font-style: italic;
  color: var(--muted);
}
.matrix td {
  padding: 3px var(--s2);
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
}
.matrix .rhs { border-left: var(--bw) dashed var(--muted); }
.matrix tr.hl td { background: #fff7d6; }

/* cells that just changed flash once */
.step.in td.chg { animation: flash 1.8s ease-out 0.4s backwards; }

/* ============================================================
   Answer
   ============================================================ */

/* SOLUTION card (a, b, c, d) */
.answer {
  border-color: var(--good);
  box-shadow: 4px 4px 0 #bfe3cb;
}

.values {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 9.5rem), 1fr));
  gap: var(--s1);
  margin: 0 0 var(--s2);
}
/* each answer value */
.value {
  padding: 0.25rem var(--s2);
  border: 2px solid var(--good);
  border-radius: 2px;
  background: #f1faf4;
  font-family: var(--math);
  font-size: 1.2rem;
  overflow-wrap: anywhere;
  opacity: 0;
}
.answer.in .value { animation: pop 0.55s var(--spring) calc(0.2s + var(--i) * 0.09s) forwards; }
.value small {
  display: block;
  font-family: var(--body);
  font-size: 0.8rem;
  line-height: 1.3;
  color: var(--muted);
}
.value .num { font-variant-numeric: tabular-nums; }

.answer .math.big { opacity: 0; }
.answer.in .math.big { animation: rise-sm 0.6s var(--ease) 0.7s forwards; }

.check { margin-top: var(--s2); font-size: 0.95rem; }
/* the check list (put x back in) */
.check ul {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 11rem), 1fr));
  gap: 2px var(--s3);
  margin: var(--s1) 0 0;
  padding: 0;
  list-style: none;
  font-family: var(--math);
}
.check li { opacity: 0; }
.answer.in .check li { animation: rise-sm 0.4s var(--ease) calc(0.9s + var(--i) * 0.08s) forwards; }
.check .ok,
.check .no { display: inline-block; margin-right: var(--s1); font-weight: 700; }
.check .ok { color: var(--good); }
.check .no { color: var(--bad); }
.answer.in .check .ok { animation: pop 0.45s var(--spring) calc(1s + var(--i) * 0.08s) backwards; }

/* little dots that fly out when the answer shows up */
.burst {
  position: absolute;
  top: 2.2rem;
  left: 4.5rem;
  width: 0;
  height: 0;
  pointer-events: none;
  z-index: 3;
}
/* colored dots that fly out of the Solution heading */
.burst span {
  position: absolute;
  width: 9px;
  height: 9px;
  margin: -4.5px 0 0 -4.5px;
  border-radius: 50%;
  background: var(--c);
  animation: burst 0.9s var(--ease) forwards;
}

/* ============================================================
   Graph
   ============================================================ */

canvas {
  display: block;
  width: 100%;
  height: 22rem;
  border: var(--bw) solid var(--line);
  border-radius: var(--r);
  background: #fff;
}

/* ============================================================
   Footer
   ============================================================ */

/* FOOTER: Made by dawinan and dimaro */
footer {
  padding-top: var(--s2);
  padding-bottom: calc(var(--s4) + env(safe-area-inset-bottom, 0px));
  text-align: center;
  font-family: var(--hand);
  font-size: 1.5rem;
  color: var(--muted);
}
footer p { margin: 0; }
footer strong { color: var(--ink); font-weight: 700; }

.credit {
  display: inline-block;
  padding: 0 0.2em;
  background: linear-gradient(var(--marker), var(--marker)) no-repeat left bottom / 0% 45%;
  transition: background-size 0.4s var(--ease), transform 0.3s var(--spring);
}
@media (hover: hover) {
  .credit:hover { background-size: 100% 45%; transform: rotate(-3deg) scale(1.06); }
}

/* ============================================================
   Larger screens
   ============================================================ */

@media (min-width: 36rem) {
  .actions { display: flex; flex-wrap: wrap; }
  .actions .btn.solid { margin-left: auto; min-width: 10rem; }
}

/* BIGGER SCREENS: wider layout, Solve button on the right */
@media (min-width: 64rem) {
  :root { --wrap: 54rem; }
}

/* ============================================================
   Very small phones
   ============================================================ */

@media (max-width: 22rem) {
  .points td.idx,
  .points th:first-child { width: 2.25rem; }
  .data-pick { grid-template-columns: 1fr; gap: var(--s1); }
}

/* ============================================================
   Reduced motion: show everything, move nothing.
   Works from the system setting or from the "Motion" switch on the page.
   ============================================================ */

html[data-motion="off"] *,
html[data-motion="off"] *::before,
/* MOTION OFF: turns every animation off */
html[data-motion="off"] *::after {
  animation-duration: 0.01ms !important;
  animation-delay: 0s !important;
  animation-iteration-count: 1 !important;
  transition-duration: 0.01ms !important;
  transition-delay: 0s !important;
  scroll-behavior: auto !important;
}

@media (prefers-reduced-motion: reduce) {
  html:not([data-motion="on"]) *,
  html:not([data-motion="on"]) *::before,
  html:not([data-motion="on"]) *::after {
    animation-duration: 0.01ms !important;
    animation-delay: 0s !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
    transition-delay: 0s !important;
    scroll-behavior: auto !important;
  }
}

/* ============================================================
   Print
   ============================================================ */

/* PRINT: clean paper version */
@media print {
  body { background: #fff; }
  .actions, .remove, .data-pick, #input-section, .hero-art, .btn, .steps-nav, .tools, .progress, .board { display: none; }
  .reveal, .value, .check li, .answer .math.big, .top h1 .ch { opacity: 1 !important; animation: none !important; }
  .sheet { box-shadow: none; break-inside: avoid; }
  details > summary { display: none; }
}

/* ============================================================
   LESSON ADDITIONS
   The lesson sits on "chalkboards" (like the slides in class),
   the solver stays on graph paper.
   ============================================================ */

:root {
  --board: #1d2124;
  --board-line: rgba(243, 239, 226, 0.28);
  --chalk: #f3efe2;
  --chalk-dim: rgba(243, 239, 226, 0.65);
  --chalk-y: #ffd84d;
}

html { scroll-behavior: smooth; }
html[data-size="1"] { font-size: 115%; }
html[data-size="2"] { font-size: 130%; }

[hidden] { display: none !important; }

/* text only screen readers can see */
.sr-only {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0 0 0 0);
  white-space: nowrap;
}

/* ---------- skip link, progress bar ---------- */

.skip {
  position: absolute;
  left: -999px;
  top: var(--s2);
  z-index: 100;
  padding: var(--s1) var(--s3);
  background: #fff;
  border: var(--bw) solid var(--ink);
  border-radius: var(--r);
  font-weight: 600;
}
.skip:focus { left: var(--s2); }

/* progress line at the very top */
.progress {
  position: fixed;
  inset: 0 0 auto 0;
  z-index: 60;
  height: 4px;
  pointer-events: none;
}
#progress-bar {
  display: block;
  height: 100%;
  background: var(--accent);
  transform: scaleX(0);
  transform-origin: left;
}

/* ---------- display tools (text size, motion) ---------- */

/* buttons for text size and motion */
.tools {
  grid-column: 1 / -1;
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: var(--s1);
}
.tool {
  display: inline-flex;
  align-items: center;
  gap: var(--s1);
  min-height: 2.5rem;
  padding: 0 var(--s2);
  font: inherit;
  font-size: 0.9rem;
  font-weight: 600;
  color: var(--ink);
  background: #fff;
  border: var(--bw) solid var(--ink);
  border-radius: var(--r);
  cursor: pointer;
  touch-action: manipulation;
  transition: background 0.2s, color 0.2s, transform 0.15s var(--ease);
}
.tool:hover { background: #eef3f8; }
.tool:active { transform: scale(0.96); }
.tool[aria-pressed="true"] { background: var(--marker); }
.tool .aa { font-family: var(--math); font-size: 1.05rem; }
.tool:focus-visible { outline: 3px solid color-mix(in srgb, var(--accent) 45%, transparent); outline-offset: 2px; }

.cta { display: flex; flex-wrap: wrap; gap: var(--s2); margin-top: var(--s3); animation: rise-sm 0.6s var(--ease) 1.1s both; }
.cta .btn.solid { grid-column: auto; }

/* ---------- sticky step bar ---------- */

/* STEP BAR that stays at the top while you scroll */
.steps-nav {
  position: sticky;
  top: 0;
  z-index: 50;
  margin-top: var(--s2);
  background: color-mix(in srgb, var(--paper) 94%, transparent);
  border-top: var(--bw) solid var(--line);
  border-bottom: var(--bw) solid var(--line);
  backdrop-filter: blur(6px);
}
.steps-nav ol {
  display: flex;
  gap: var(--s1);
  max-width: var(--wrap);
  margin: 0 auto;
  padding: var(--s1) calc(var(--side) + env(safe-area-inset-right, 0px)) var(--s1) calc(var(--side) + env(safe-area-inset-left, 0px));
  list-style: none;
  overflow-x: auto;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.steps-nav ol::-webkit-scrollbar { display: none; }
.steps-nav li { flex: none; }

.steps-nav a {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  min-height: var(--control);
  padding: 0 0.85rem 0 0.5rem;
  color: var(--muted);
  font-weight: 600;
  text-decoration: none;
  white-space: nowrap;
  border: var(--bw) solid transparent;
  border-radius: 999px;
  transition: color 0.2s, background 0.2s, border-color 0.2s;
}
.steps-nav a .n {
  display: grid;
  place-items: center;
  width: 1.6rem;
  height: 1.6rem;
  border: var(--bw) solid currentColor;
  border-radius: 50%;
  font-size: 0.85rem;
  transition: background 0.25s, color 0.25s, transform 0.3s var(--spring);
}
.steps-nav a:hover { color: var(--ink); background: #eef3f8; }
.steps-nav a.active { color: var(--ink); border-color: var(--ink); background: var(--marker); }
.steps-nav a.active .n { background: var(--ink); border-color: var(--ink); color: #fff; transform: scale(1.12); }
.steps-nav a:focus-visible { outline: 3px solid color-mix(in srgb, var(--accent) 45%, transparent); outline-offset: 1px; }

section[id], .workshop { scroll-margin-top: 4.25rem; }

/* ============================================================
   Chalkboard sections
   ============================================================ */

@keyframes chalk {
  from { clip-path: inset(0 100% 0 0); }
  to   { clip-path: inset(0 0 0 0); }
}
@keyframes bump {
  0%   { transform: scale(1.9); color: #fff; }
  100% { transform: scale(1); }
}
@keyframes stamp {
  from { opacity: 0; transform: scale(3) rotate(-25deg); }
  to   { opacity: 1; transform: scale(1) rotate(-12deg); }
}
@keyframes pulse {
  0%, 100% { box-shadow: 0 0 0 0 color-mix(in srgb, var(--pen) 60%, transparent); }
  50%      { box-shadow: 0 0 0 8px transparent; }
}
@keyframes glow {
  0%, 100% { box-shadow: 0 0 0 0 rgba(255, 216, 77, 0.5); }
  50%      { box-shadow: 0 0 0 10px rgba(255, 216, 77, 0); }
}

.board {
  position: relative;
  min-width: 0;
  margin-bottom: var(--s3);
  padding: clamp(1rem, 4vw, 1.75rem);
  color: var(--chalk);
  background-color: var(--board);
  background-image: radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1.3px);
  background-size: 6px 6px;
  border: var(--bw) solid #0c0e10;
  border-radius: var(--r);
  box-shadow: 4px 4px 0 rgba(29, 39, 64, 0.2);
}
.board > :last-child { margin-bottom: 0; }

/* CHALKBOARD titles (the chalk writing effect) */
.board h2 {
  display: flex;
  align-items: center;
  gap: var(--s2);
  margin: 0 0 var(--s2);
  font-family: var(--hand);
  font-size: clamp(1.8rem, 6.5vw, 2.5rem);
  font-weight: 700;
  line-height: 1.1;
  color: var(--chalk-y);
}
.board h3.sub {
  margin: var(--s4) 0 var(--s1);
  font-family: var(--hand);
  font-size: clamp(1.5rem, 5vw, 1.9rem);
  line-height: 1.1;
  color: var(--chalk-y);
}

/* step number badge */
.badge {
  flex: none;
  display: grid;
  place-items: center;
  width: 2.3rem;
  height: 2.3rem;
  border: 2px solid currentColor;
  border-radius: 50%;
  font-size: 1.5rem;
  line-height: 1;
}
.board.in .badge { animation: pop 0.6s var(--spring) 0.1s backwards; }
.chalk-title { display: inline-block; }
.board.in .chalk-title { animation: chalk 0.9s ease-out 0.25s backwards; }

.board .lead { margin: 0 0 var(--s2); font-size: 1.05rem; }
.board .side { margin: 0 0 var(--s2); font-size: 0.95rem; color: var(--chalk-dim); }
.board .tip {
  margin: var(--s3) 0 var(--s2);
  font-family: var(--hand);
  font-size: 1.5rem;
  line-height: 1.2;
  color: var(--chalk-y);
}
.board .hint { margin: var(--s2) 0 0; font-size: 0.9rem; color: var(--chalk-dim); min-height: 1.4em; }

.board b { color: #fff; }
/* math text on the board */
.m {
  font-family: var(--math);
  padding: 0 0.3em;
  border-radius: 3px;
  background: rgba(255, 255, 255, 0.09);
}
.m i, .board .math i { font-style: italic; }
.m sub, .m sup { font-size: 0.75em; }

/* buttons on the board are drawn in chalk */
.board .btn {
  color: var(--chalk);
  background: transparent;
  border-color: var(--chalk);
  box-shadow: 3px 3px 0 rgba(243, 239, 226, 0.35);
}
.board .btn::before { background: var(--chalk-y); }
@media (hover: hover) {
  .board .btn:hover { color: #1d2124; box-shadow: 4px 4px 0 rgba(243, 239, 226, 0.45); }
}
.board .btn:active { box-shadow: 0 0 0 transparent; }
.board .btn.go {
  color: #1d2124;
  background: var(--chalk-y);
  border-color: var(--chalk-y);
}
.board .btn.go::before { background: #fff; }
.board .btn:focus-visible { outline-color: rgba(255, 216, 77, 0.7); }

.btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none !important; box-shadow: none !important; }
.btn:disabled::before { display: none; }

/* canvas pictures in the lessons */
.board canvas {
  height: 18rem;
  background: transparent;
  border-color: var(--board-line);
  touch-action: none;
}
.board canvas:focus-visible { outline: 3px solid rgba(255, 216, 77, 0.7); outline-offset: 3px; }
.plot { position: relative; }

.board .math.big { color: var(--chalk); }
.board .t { color: inherit; }

/* ---------- 1. playground ---------- */

.pg-info { margin: var(--s2) 0 var(--s3); }
.pg-rule {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.4rem;
  margin: 0;
  font-size: 1.25rem;
}
/* lesson 1: dot counter */
.pg-n {
  display: inline-block;
  min-width: 1ch;
  text-align: center;
  font-family: var(--hand);
  font-size: 2.6rem;
  line-height: 1;
  color: var(--chalk-y);
}
.pg-name { color: var(--chalk-dim); }
.bump { animation: bump 0.5s var(--spring); }

/* ---------- 2. guessing ---------- */

.fails {
  display: grid;
  gap: var(--s2);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 16rem), 1fr));
}
/* lesson 2: the wrong guess cards */
.fail {
  position: relative;
  overflow: hidden;
  padding: var(--s2) var(--s3) var(--s3);
  border: var(--bw) dashed var(--board-line);
  border-radius: var(--r);
}
.fail-title { margin: 0 0 var(--s2); padding-right: 3.5rem; }
.fail-work { margin-top: var(--s2); animation: rise-sm 0.4s var(--ease); }
.fail-work p { margin: 0 0 var(--s1); }
.fail .work { display: block; padding: var(--s1) var(--s2); }
.fail .stamp {
  position: absolute;
  right: 0.8rem;
  top: 0.3rem;
  font-family: var(--hand);
  font-size: 4rem;
  line-height: 1;
  color: #ff6b6b;
  opacity: 0;
  pointer-events: none;
}
.fail.tested { animation: shake 0.4s; }
.fail.tested .stamp { animation: stamp 0.5s var(--spring) forwards; }

.fail-after { margin: var(--s3) 0 var(--s2); font-family: var(--hand); font-size: 1.5rem; color: var(--chalk-y); animation: rise-sm 0.4s var(--ease); }

/* lesson 2: 'n points -> degree n-1' box */
.rule-box {
  display: grid;
  gap: var(--s1);
  margin: var(--s3) 0;
  padding: var(--s2) var(--s3);
  text-align: center;
  font-family: var(--hand);
  font-size: clamp(1.4rem, 5vw, 1.8rem);
  line-height: 1.25;
  color: var(--chalk-y);
  border: 2px dashed var(--chalk-y);
  border-radius: var(--r);
}
.rule-box.lit { animation: glow 1.6s ease-in-out 2; }
.rule-box b { color: var(--chalk-y); }
.rule-ex { font-family: var(--body); font-size: 1rem; color: var(--chalk); }

.gs-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s2) var(--s3);
  margin: var(--s2) 0 0;
}
.lights { display: flex; gap: 0.5rem; }
/* lesson 2: light that turns on when the curve hits a dot */
.light {
  width: 1.2rem;
  height: 1.2rem;
  border: 2px solid var(--pen);
  border-radius: 50%;
  transition: background 0.25s, transform 0.3s var(--spring);
}
.light.on { background: var(--pen); transform: scale(1.3); }
.gs-msg { flex: 1 1 14rem; margin: 0; font-weight: 600; }

.knobs { margin: var(--s2) 0 var(--s3); }
.knob {
  display: grid;
  grid-template-columns: 2rem minmax(0, 1fr) 4.75rem;
  align-items: center;
  gap: var(--s2);
}
.knob label { font-family: var(--math); font-size: 1.5rem; text-align: center; color: var(--pen); }
.knob output { font-family: var(--math); text-align: right; font-variant-numeric: tabular-nums; }

/* lesson 2: the sliders (knobs) */
input[type="range"] {
  -webkit-appearance: none;
  appearance: none;
  width: 100%;
  height: var(--control);
  margin: 0;
  background: transparent;
  cursor: pointer;
}
input[type="range"]::-webkit-slider-runnable-track {
  height: 4px;
  border-radius: 2px;
  background: rgba(243, 239, 226, 0.4);
}
input[type="range"]::-moz-range-track {
  height: 4px;
  border-radius: 2px;
  background: rgba(243, 239, 226, 0.4);
}
input[type="range"]::-webkit-slider-thumb {
  -webkit-appearance: none;
  width: 1.7rem;
  height: 1.7rem;
  margin-top: calc((4px - 1.7rem) / 2);
  border: 3px solid var(--board);
  border-radius: 50%;
  background: var(--pen);
  box-shadow: 0 0 0 2px var(--pen);
  transition: transform 0.2s var(--spring), box-shadow 0.2s;
}
input[type="range"]::-moz-range-thumb {
  width: 1.7rem;
  height: 1.7rem;
  border: 3px solid var(--board);
  border-radius: 50%;
  background: var(--pen);
  box-shadow: 0 0 0 2px var(--pen);
}
input[type="range"]:active::-webkit-slider-thumb { transform: scale(1.2); }
input[type="range"]:focus-visible { outline: none; }
input[type="range"]:focus-visible::-webkit-slider-thumb { box-shadow: 0 0 0 2px var(--pen), 0 0 0 6px rgba(255, 255, 255, 0.55); }
input[type="range"]:focus-visible::-moz-range-thumb { box-shadow: 0 0 0 2px var(--pen), 0 0 0 6px rgba(255, 255, 255, 0.55); }

/* ---------- 3. equation stepper ---------- */

.chips { display: flex; flex-wrap: wrap; gap: var(--s1); margin: var(--s2) 0; }
.chip {
  padding: 0.15rem 0.75rem;
  font-family: var(--math);
  border: 2px solid var(--pen);
  border-radius: 999px;
  opacity: 0.55;
  transition: background 0.25s, color 0.25s, opacity 0.25s, transform 0.3s var(--spring);
}
.chip.done { opacity: 1; background: color-mix(in srgb, var(--pen) 28%, transparent); }
/* lesson 3: the point chips (active one) */
.chip.active {
  opacity: 1;
  color: #1d2124;
  background: var(--pen);
  transform: scale(1.08);
  animation: pulse 1.4s ease-in-out infinite;
}

.eq-stage { margin: var(--s2) 0; min-height: 3rem; }
.board .eq-line { color: var(--chalk); }
.board .eq-box { color: #1d2124; }
.board .eq-num { color: var(--chalk); border-color: var(--chalk); }
.eq-block.fresh { animation: rise 0.5s var(--ease) calc(var(--d, 0) * 120ms) both; }
.eq-stage .eq-block:last-child { margin-bottom: var(--s2); }

.say {
  min-height: 3em;
  margin: var(--s2) 0;
  padding: var(--s1) var(--s2);
  border-left: 4px solid var(--chalk-y);
  background: rgba(255, 255, 255, 0.05);
  border-radius: 0 var(--r) var(--r) 0;
}
.say.swap { animation: rise-sm 0.35s var(--ease); }

/* ---------- 4. matrix form ---------- */

/* lesson 4: matrix form */
.mform {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--s2) var(--s2);
  margin: var(--s3) 0 var(--s2);
}
.mf-col { display: grid; justify-items: center; gap: var(--s1); }
.mf-cap { font-family: var(--hand); font-size: 1.5rem; color: var(--chalk-y); }
.mf-op { font-family: var(--math); font-size: 1.8rem; color: var(--chalk-dim); }

table.mf {
  border-collapse: separate;
  border-spacing: 0;
  border-left: 2px solid var(--chalk);
  border-right: 2px solid var(--chalk);
  font-family: var(--math);
  font-size: clamp(1rem, 4vw, 1.2rem);
}
/* lesson 4: matrix cells (they light up on hover) */
.mf td {
  padding: 0.4rem 0.8rem;
  text-align: right;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  transition: background 0.2s, opacity 0.2s;
}
.mf td:first-child { border-left: 4px solid var(--pen); }
.mf tr { outline-offset: -2px; cursor: default; }
.mf tr:focus-visible { outline: 3px solid rgba(255, 216, 77, 0.8); }
.mf tr.hot td { background: color-mix(in srgb, var(--pen) 32%, transparent); }
.mform.has-hot .mf tr:not(.hot) td { opacity: 0.35; }
.board.in .mf tr { animation: rise-sm 0.45s var(--ease) calc(var(--r) * 90ms) backwards; }

.mf-say { text-align: left; }

details.aug { margin: var(--s2) 0 var(--s3); border-top-color: var(--board-line); }
details.aug summary { color: var(--chalk); }
.board table.matrix { border-color: var(--chalk); }
.board .matrix th { color: var(--chalk-dim); }
.board .matrix .rhs { border-left-color: var(--chalk-dim); }

/* ---------- 5. COVID challenge ---------- */

.cases-wrap { margin: 0 0 var(--s3); overflow-x: auto; }
.cases {
  width: 100%;
  min-width: 26rem;
  border-collapse: collapse;
  font-size: 0.95rem;
  color: #111;
  background: #fff;
}
/* lesson 5: COVID table */
.cases caption {
  padding: 0.5rem;
  color: #fff;
  background: #000;
  font-weight: 600;
  caption-side: top;
}
.cases th, .cases td { padding: 0.5rem 0.6rem; text-align: left; border: 1px solid #ddd; }
.cases th { background: #f1f1f1; }

.how {
  display: grid;
  gap: var(--s2);
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  margin: 0 0 var(--s3);
  padding: 0;
  list-style: none;
  counter-reset: how;
}
/* lesson 5: how-to steps */
.how li {
  position: relative;
  padding: var(--s2) var(--s2) var(--s2) 3rem;
  border: var(--bw) solid var(--board-line);
  border-radius: var(--r);
  counter-increment: how;
}
.how li::before {
  content: counter(how);
  position: absolute;
  left: var(--s2);
  top: var(--s2);
  display: grid;
  place-items: center;
  width: 1.7rem;
  height: 1.7rem;
  font-family: var(--hand);
  font-size: 1.3rem;
  line-height: 1;
  color: #1d2124;
  background: var(--chalk-y);
  border-radius: 50%;
}
.board.in .how li { animation: rise-sm 0.5s var(--ease) calc(var(--n, 0) * 120ms + 0.3s) backwards; }
.how li:nth-child(2) { --n: 1; }
.how li:nth-child(3) { --n: 2; }

/* ---------- 6. solver intro ---------- */

.workshop { margin-top: var(--s4); }
.ws-head { margin-bottom: var(--s3); }
/* solver heading */
.ws-head h2 {
  display: flex;
  align-items: center;
  gap: var(--s2);
  margin: 0 0 var(--s1);
  font-family: var(--hand);
  font-size: clamp(1.8rem, 6.5vw, 2.5rem);
  line-height: 1.1;
}
.ws-head .badge { background: var(--ink); color: #fff; border-color: var(--ink); }
.ws-head .lead { margin: 0; color: var(--muted); max-width: 56ch; }

/* ---------- table with date labels (COVID) ---------- */

.points.labeled th:first-child,
.points.labeled td.idx { width: 4.5rem; }
.points .lab { display: block; font-family: var(--body); font-size: 0.8rem; line-height: 1.1; }

/* ---------- predict ---------- */

.predict-row { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s2); }
.predict-row label { font-family: var(--math); font-style: italic; font-size: 1.15rem; }
.predict-row input { width: 9rem; font-family: var(--math); font-size: 1.05rem; }

.predictions {
  display: grid;
  gap: var(--s1);
  margin: var(--s2) 0 0;
  padding: 0;
  list-style: none;
}
.predictions:empty { display: none; }
/* PREDICT box */
.pred {
  display: flex;
  align-items: center;
  gap: var(--s2);
  padding: 0.3rem var(--s2);
  background: #fff;
  border: 2px solid var(--pen);
  border-radius: 2px;
  animation: pop 0.45s var(--spring) calc(var(--i) * 90ms) backwards;
}
.pred-tag {
  flex: none;
  padding: 0 0.7rem;
  color: #fff;
  background: var(--pen);
  border-radius: 999px;
  font-size: 0.9rem;
  font-weight: 600;
}
.pred-expr { flex: 1; min-width: 0; font-family: var(--math); font-size: 1.15rem; overflow-wrap: anywhere; }
.pred-expr b { font-variant-numeric: tabular-nums; }
/* the x you want to predict */
.pred-x {
  flex: none;
  width: 2.25rem;
  height: 2.25rem;
  padding: 0;
  font-size: 1.3rem;
  line-height: 1;
  color: var(--muted);
  background: #fff;
  border: var(--bw) solid var(--line);
  border-radius: var(--r);
  cursor: pointer;
  touch-action: manipulation;
  transition: transform 0.3s var(--spring), color 0.15s, border-color 0.15s;
}
.pred-x:hover { color: var(--bad); border-color: var(--bad); transform: rotate(90deg); }

.warn {
  margin: var(--s2) 0 0;
  padding: var(--s2);
  background: #fff6ea;
  border-left: 4px solid var(--pen-5);
  border-radius: 0 var(--r) var(--r) 0;
  animation: rise-sm 0.4s var(--ease);
}

a.btn { text-decoration: none; }

/* ============================================================
   History
   ============================================================ */

#history-sheet { --u: var(--pen-4); }

/* HISTORY panel (saved point sets) */
.history {
  display: grid;
  gap: var(--s2);
  margin: 0;
  padding: 0;
  list-style: none;
}
.history:empty { display: none; }

.hist {
  display: grid;
  gap: var(--s2);
  padding: var(--s2);
  background: #fff;
  border: var(--bw) solid var(--line);
  border-left: 6px solid var(--pen);
  border-radius: var(--r);
  animation: rise-sm 0.4s var(--ease) calc(var(--i) * 60ms) backwards;
}
.hist.fresh { animation: rise-sm 0.4s var(--ease) backwards, flash 1.6s ease-out 0.3s backwards; }
.hist.leaving { animation: leave 0.22s ease-in both; }

.hist-name { margin: 0; font-weight: 600; }
.hist-n { margin-left: 0.4rem; font-size: 0.9rem; font-weight: 400; color: var(--muted); }
.hist-pts { margin: 2px 0 0; font-family: var(--math); overflow-wrap: anywhere; }
.hist-time { margin: 2px 0 0; font-size: 0.85rem; color: var(--muted); }
.hist-actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--s1); }

.empty { margin: 0; color: var(--muted); }

@media (min-width: 36rem) {
  .hist { grid-template-columns: minmax(0, 1fr) auto; align-items: center; }
}

/* ============================================================
   Final answer card (first thing in the results)
   ============================================================ */

.final {
  position: relative;
  min-width: 0;
  margin-bottom: var(--s3);
  padding: clamp(1rem, 4vw, 1.5rem);
  background: #f1faf4;
  border: 2px solid var(--good);
  border-radius: var(--r);
  box-shadow: 4px 4px 0 #bfe3cb;
  scroll-margin-top: 1rem;
}
/* FINAL ANSWER card (green, top of results) */
.final h3 {
  margin: 0 0 var(--s1);
  font-family: var(--hand);
  font-size: clamp(1.8rem, 6vw, 2.3rem);
  line-height: 1.1;
  color: #1f6b3a;
}
.final .math.big { margin: 0 0 var(--s2); }
.final .note { margin: 0; }

.final-list {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: var(--s1);
  margin: 0;
  padding: 0;
  list-style: none;
}
/* predictions inside the final answer card */
.final-list li {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s1) var(--s2);
  padding: 0.35rem var(--s2);
  background: #fff;
  border: 2px solid var(--pen);
  border-radius: 2px;
  font-family: var(--math);
  font-size: 1.2rem;
  animation: pop 0.5s var(--spring) calc(var(--i) * 100ms) backwards;
}
.final-list b { font-variant-numeric: tabular-nums; }
.final-list .pred-tag { font-family: var(--body); }
.final-links { margin: var(--s2) 0 0; font-size: 0.95rem; }
.final-links a { color: var(--accent); font-weight: 600; }

/* ============================================================
   Lots of points (no limit): counter, paste box, wider results
   ============================================================ */

/* small numbers under a letter, like a9, a8 ... a0 */
sub { line-height: 0; }

/* "7 points -> degree 6" under the input table */
.count {
  margin: var(--s2) 0;
  font-family: var(--math);
  font-size: 0.95rem;
  color: var(--muted);
}

/* paste box */
/* paste box for lots of points */
textarea {
  display: block;
  width: 100%;
  min-height: 8rem;
  padding: var(--s2);
  resize: vertical;
  color: var(--ink);
  background: #fff;
  border: var(--bw) solid var(--line);
  border-radius: var(--r);
  font: inherit;
  font-family: var(--math);
  font-size: 1.05rem;
  line-height: 1.5;
  touch-action: manipulation;
  transition: border-color 0.15s, box-shadow 0.2s var(--ease), transform 0.2s var(--ease);
}
textarea:hover { border-color: var(--muted); }
textarea:focus {
  outline: none;
  border-color: var(--ink);
  box-shadow: 3px 3px 0 color-mix(in srgb, var(--accent) 45%, transparent);
  transform: translate(-1px, -1px);
}

/* paste box buttons */
.paste-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s2);
  margin-top: var(--s2);
}
.paste-msg { font-weight: 600; color: var(--good); }
.paste-msg.bad { color: var(--bad); }

/* the "Show 20 more" buttons under the row operations */
.more-steps {
  display: flex;
  flex-wrap: wrap;
  gap: var(--s1);
  margin: 0 0 var(--s2);
}
.more-steps:empty { margin: 0; }

/* things that are only built when you open them */
.lazy-body > :last-child { margin-bottom: 0; }

.graph-note { margin: var(--s2) 0 0; }

/* Results grow with the number of points. The script sets data-scale on
   #output: "normal" (8 points or fewer), "wide" (9 to 20), "xl" (21+).
   On bigger screens the box breaks out of the narrow page column and is
   centered again, so the equations, matrices and graph get more room. */
@media (min-width: 52rem) {
  #output[data-scale="wide"] { --out: 72rem; }
  #output[data-scale="xl"] { --out: 96rem; }

  #output[data-scale="wide"],
  #output[data-scale="xl"] {
    --out-w: min(var(--out), 100vw - 2 * var(--side) - 1rem);
    width: var(--out-w);
    margin-left: calc(50% - var(--out-w) / 2);
  }
}

/* with more room, the equations sit side by side instead of in one long list */
#output[data-scale="wide"] #equations-out,
#output[data-scale="wide"] #equations-out .lazy-body,
#output[data-scale="xl"] #equations-out,
#output[data-scale="xl"] #equations-out .lazy-body {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(100%, 26rem), 1fr));
  gap: var(--s3);
}
#output[data-scale="wide"] #equations-out > details,
#output[data-scale="xl"] #equations-out > details { grid-column: 1 / -1; }
#output[data-scale="wide"] .eq-block,
#output[data-scale="xl"] .eq-block { margin: 0; min-width: 0; }

/* A term like 18147938995722229825035501303900985a44 can be wider than the
   whole screen when there are lots of points. As an inline-block it stays in
   one piece while it fits, and only breaks inside itself if it really has to. */
/* results area for lots of points */
#output .t {
  display: inline-block;
  max-width: 100%;
  white-space: normal;
  overflow-wrap: anywhere;
  vertical-align: baseline;
}

.more-count { align-self: center; font-size: 0.9rem; color: var(--muted); }

/* when "Solve" scrolls to the results, keep the heading below the sticky step bar */
#output { scroll-margin-top: 4.5rem; }

/* ============================================================
   Method picker: through every point / best-fit (least squares)
   ============================================================ */

/* fieldset reset, so it looks like the other boxes on the sheet */
.method {
  margin: var(--s3) 0 0;
  padding: 0;
  border: 0;
  min-width: 0;
}
.method legend {
  padding: 0;
  margin-bottom: var(--s1);
  font-weight: 600;
}

/* two big choices side by side (stacked on small phones) */
.method-opts {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  gap: var(--s1);
}
.mopt { position: relative; display: block; }

/* the real radio is hidden but still works with keyboard and screen readers */
.mopt input {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  margin: 0;
  opacity: 0;
  cursor: pointer;
}
.mbox {
  display: grid;
  gap: 2px;
  align-content: center;
  min-height: 44px;
  padding: 0.55rem var(--s2);
  border: var(--bw) solid var(--line);
  border-radius: var(--r);
  background: var(--sheet);
  transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease, background 0.18s ease;
}
.mbox small { color: var(--muted); }
.mopt input:checked + .mbox {
  border-color: var(--accent);
  background: #eef4ff;
  box-shadow: 3px 3px 0 var(--accent);
  transform: translate(-1px, -1px);
}
.mopt input:focus-visible + .mbox {
  outline: 3px solid var(--accent);
  outline-offset: 2px;
}
@media (hover: hover) {
  .mopt input:not(:checked):hover + .mbox { border-color: var(--ink); }
}

/* degree picker: - 2 + */
.degree-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--s1);
  margin-top: var(--s2);
}
.degree-row[hidden] { display: none; }
.degree-name { font-weight: 600; }
.stepper {
  width: 44px;
  height: 44px;
  padding: 0;
  font: inherit;
  font-size: 1.4rem;
  line-height: 1;
  color: var(--ink);
  background: var(--sheet);
  border: var(--bw) solid var(--ink);
  border-radius: var(--r);
  cursor: pointer;
  transition: transform 0.15s ease, box-shadow 0.15s ease, opacity 0.15s ease;
}
.stepper:hover:not(:disabled) { transform: translate(-1px, -1px); box-shadow: 2px 2px 0 var(--ink); }
.stepper:active:not(:disabled) { transform: none; box-shadow: none; }
.stepper:disabled { opacity: 0.4; cursor: not-allowed; }
.stepper:focus-visible { outline: 3px solid var(--accent); outline-offset: 2px; }
.degree-out {
  min-width: 2ch;
  text-align: center;
  font-family: var(--hand);
  font-size: 1.8rem;
  line-height: 1;
}
.degree-hint { flex: 1 1 12rem; color: var(--muted); font-size: 0.95rem; }

/* the "which one should I use" table */
.compare { margin-top: var(--s2); }
.cmp {
  width: 100%;
  border-collapse: collapse;
  margin: var(--s1) 0;
  font-size: 0.95rem;
}
.cmp th, .cmp td {
  padding: 0.5rem 0.6rem;
  text-align: left;
  vertical-align: top;
  border-bottom: var(--bw) solid var(--line);
}
.cmp th { color: var(--muted); font-weight: 600; }

/* the "how good is the fit" lines after a best-fit solve */
.fit-stats {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9.5rem), 1fr));
  gap: var(--s1);
  margin: var(--s1) 0;
}
.fit-stats div {
  padding: 0.5rem var(--s2);
  border: var(--bw) solid var(--line);
  border-radius: var(--r);
  background: var(--sheet);
}
.fit-stats small { display: block; color: var(--muted); }
.fit-stats b { font-variant-numeric: tabular-nums; }
.check .off { color: var(--muted); }

@media print { .method { display: none; } }
