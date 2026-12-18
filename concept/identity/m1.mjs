// Captured with m1-eval 0.6.1 using the public Sensors.Filter example.
// Each entry is one execution, 20 ms apart. See README.md for the scenario.
const interval = 20;
const raw = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  100, 100, 100, 100, 100, 100, 100, 100, 100, 100,
  100, 100, 100, 100, 100, 100, 100, 100, 100, 100,
  100, 100, 100, 100, 100, 95, 83, 88, 71, 74,
  61, 52, 57, 40, 48, 31, 42, 34, 39, 27,
  38, 25, 34, 28, 32, 40, 32, 43, 38, 52,
  55, 64, 51, 73, 68, 76, 68, 86, 74, 81,
  80, 87, 72, 83, 77, 81, 70, 84, 69, 75,
  63, 67, 55, 48, 53, 36, 27, 35, 21, 18,
  7, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0,
];
const runs = [
  {
    label: "Light",
    alpha: 0.5,
    values: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      50, 75, 87.5, 93.75, 96.88, 98.44, 99.22, 99.61, 99.8, 99.9,
      99.95, 99.98, 99.99, 99.99, 100, 100, 100, 100, 100, 100,
      100, 100, 100, 100, 100, 97.5, 90.25, 89.13, 80.06, 77.03,
      69.02, 60.51, 58.75, 49.38, 48.69, 39.84, 40.92, 37.46, 38.23, 32.62,
      35.31, 30.15, 32.08, 30.04, 31.02, 35.51, 33.75, 38.38, 38.19, 45.09,
      50.05, 57.02, 54.01, 63.51, 65.75, 70.88, 69.44, 77.72, 75.86, 78.43,
      79.21, 83.11, 77.55, 80.28, 78.64, 79.82, 74.91, 79.45, 74.23, 74.61,
      68.81, 67.9, 61.45, 54.73, 53.86, 44.93, 35.97, 35.48, 28.24, 23.12,
      15.06, 7.53, 3.77, 1.88, 0.94, 0.47, 0.24, 0.12, 0.06, 0.03,
      0.01,
    ],
  },
  {
    label: "Medium",
    alpha: 0.2,
    values: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      20, 36, 48.8, 59.04, 67.23, 73.79, 79.03, 83.22, 86.58, 89.26,
      91.41, 93.13, 94.5, 95.6, 96.48, 97.19, 97.75, 98.2, 98.56, 98.85,
      99.08, 99.26, 99.41, 99.53, 99.62, 98.7, 95.56, 94.05, 89.44, 86.35,
      81.28, 75.42, 71.74, 65.39, 61.91, 55.73, 52.98, 49.19, 47.15, 43.12,
      42.1, 38.68, 37.74, 35.79, 35.03, 36.03, 35.22, 36.78, 37.02, 40.02,
      43.01, 47.21, 47.97, 52.98, 55.98, 59.98, 61.59, 66.47, 67.98, 70.58,
      72.46, 75.37, 74.7, 76.36, 76.49, 77.39, 75.91, 77.53, 75.82, 75.66,
      73.13, 71.9, 68.52, 64.42, 62.13, 56.91, 50.93, 47.74, 42.39, 37.51,
      31.41, 25.13, 20.1, 16.08, 12.87, 10.29, 8.23, 6.59, 5.27, 4.22,
      3.37,
    ],
  },
  {
    label: "Strong",
    alpha: 0.1,
    values: [
      0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
      10, 19, 27.1, 34.39, 40.95, 46.86, 52.17, 56.95, 61.26, 65.13,
      68.62, 71.76, 74.58, 77.12, 79.41, 81.47, 83.32, 84.99, 86.49, 87.84,
      89.06, 90.15, 91.14, 92.02, 92.82, 93.04, 92.04, 91.63, 89.57, 88.01,
      85.31, 81.98, 79.48, 75.53, 72.78, 68.6, 65.94, 62.75, 60.37, 57.04,
      55.13, 52.12, 50.31, 48.08, 46.47, 45.82, 44.44, 44.3, 43.67, 44.5,
      45.55, 47.39, 47.76, 50.28, 52.05, 54.45, 55.8, 58.82, 60.34, 62.41,
      64.16, 66.45, 67, 68.6, 69.44, 70.6, 70.54, 71.88, 71.6, 71.94,
      71.04, 70.64, 69.07, 66.97, 65.57, 62.61, 59.05, 56.65, 53.08, 49.57,
      45.32, 40.79, 36.71, 33.04, 29.73, 26.76, 24.08, 21.67, 19.51, 17.56,
      15.8,
    ],
  },
];

const step = raw.findIndex((value) => value === 100);
const lastTick = raw.length - 1;
const runsWithTiming = runs.map(({ label, alpha, values }) => {
  const tick = values.findIndex((value) => value >= 90);
  if (values.length !== raw.length || step < 0 || tick < step)
    throw new Error(`Invalid sensor trace for ${label}`);
  return { label, alpha, values, tick, delay: (tick - step) * interval };
});

// Repeat the previous value at the instant of the step so the plotted
// response starts at 0.2 s, not one sample earlier.
function points(values) {
  return values.map((value, tick) => {
    const x = (100 * tick) / lastTick;
    const start = tick === step ? `${x},100 ` : "";
    return `${start}${x},${+(100 - value).toFixed(2)}`;
  }).join(" ");
}

export function filterDemo() {
  const options = runsWithTiming.map(({ label, alpha, delay }) =>
    `<label><input class="visually-hidden" type="radio" name="strength" value="${label}"${alpha === 0.2 ? " checked" : ""}>
              <span>${label}<span class="visually-hidden">, ${delay} milliseconds to reach 90% of the input change</span></span></label>`,
  );
  const outputs = runsWithTiming.map(({ label, values, tick, delay, alpha }) =>
    `<div class="m1-response" data-strength="${label}">
              <div class="m1-chart" aria-hidden="true">
                <svg viewBox="0 0 100 100" preserveAspectRatio="none">
                  <polyline points="${points(values)}" />
                </svg>
                <i style="left:${(100 * tick) / lastTick}%;bottom:${values[tick]}%"></i>
              </div>
              <p><span><strong>${delay} ms</strong> to reach 90% after the jump</span> <code>Filter Alpha = ${alpha}</code></p>
            </div>`,
  );
  return `<fieldset class="m1-settings">
          <legend>Filter strength</legend>
          <div>${options.join("")}</div>
        </fieldset>
        <figure class="m1-trace">
          <figcaption><span>Raw input</span><span>Filtered output</span><code>m1-eval · 50 Hz</code></figcaption>
          <div class="m1-chart">
            <div class="m1-scale" aria-hidden="true"><span>100</span><span>75</span><span>50</span><span>25</span><span>0</span></div>
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" role="img" aria-label="The simulated input jumps from 0 to 100 at 0.2 seconds, then fluctuates and falls. Stronger filtering reduces the fluctuations and delays the response.">
              <path d="M0 0H100M0 25H100M0 50H100M0 75H100M0 100H100 M0 0V100M25 0V100M50 0V100M75 0V100M100 0V100" />
              <polyline points="${points(raw)}" />
            </svg>
            <div class="m1-time" aria-hidden="true"><span>0 s</span><span>0.5 s</span><span>1 s</span><span>1.5 s</span><span>2 s</span></div>
          </div>
          ${outputs.join("")}
        </figure>`;
}

// The two switches are independent. Formatting changes the operator spacing
// while the second switch changes the identifier the type checker resolves.
function scriptExample(filter, esc) {
  const code = (source) => esc(source).replace("Filter Alpha", "<mark>Filter<span> </span>Alpha</mark>");
  return `<figure class="m1-source">
          <figcaption>
            <a href="${esc(filter.source)}">Sensors.Filter.m1scr</a>
            <label><input type="checkbox" name="format" checked aria-controls="m1-code"> Formatted</label>
            <label><input type="checkbox" name="typo" aria-controls="m1-code m1-check"> Remove the space</label>
          </figcaption>
          <pre class="code" id="m1-code"><code class="m1-before">${code(filter.before)}</code><code class="m1-after">${code(filter.script)}</code></pre>
          <div id="m1-check" class="m1-result">
            <p class="m1-valid"><strong>No errors.</strong> The type checker found <code>Filter Alpha</code> in the project.</p>
            <p class="m1-invalid"><strong>Two errors.</strong> <code>T001</code> can’t resolve <code>FilterAlpha</code>. <code>T094</code> reports that nothing reads <code>Filter Alpha</code>.</p>
          </div>
          <span class="visually-hidden" role="status" id="m1-feedback"></span>
        </figure>`;
}

// Excerpts from the one-second acceptance run and two deliberately edited
// copies of its execution log. The edits leave the channel samples untouched.
function timingExample() {
  const logs = [
    { id: "original", label: "Original", counts: [1, 1, 1, 1, 1], total: 50, result: "Pass", note: "The filter ran once every 20 ms." },
    { id: "missing", label: "Missing", counts: [1, 1, 0, 1, 1], total: 49, result: "Fail", note: "The entry at 400 ms is missing." },
    { id: "duplicate", label: "Duplicate", counts: [1, 1, 0, 2, 1], total: 50, result: "Fail", note: "Two entries at 420 ms hide the missing call at 400 ms if you only check the total." },
  ];
  return `<div class="m1-timing">
          <fieldset class="m1-settings">
            <legend>Filter execution log</legend>
            <div>${logs.map(({ id, label, result, total, note }) =>
              `<label><input class="visually-hidden" type="radio" name="log" value="${id}"${id === "original" ? " checked" : ""}>
                <span>${label}<span class="visually-hidden">, ${result}, ${total} calls. ${note}</span></span></label>`,
            ).join("")}</div>
          </fieldset>
          <table>
            <caption class="visually-hidden">Filter calls at five consecutive updates</caption>
            <thead><tr><th scope="col">Time (ms)</th><th scope="col">360</th><th scope="col">380</th><th scope="col">400</th><th scope="col">420</th><th scope="col">440</th></tr></thead>
            <tbody>
              <tr><th scope="row">Expected</th><td>1</td><td>1</td><td>1</td><td>1</td><td>1</td></tr>
              ${logs.map(({ id, counts }) => `<tr data-log="${id}"><th scope="row">Logged</th>${counts.map(n =>
                `<td>${n === 1 ? n : `<strong>${n}</strong>`}</td>`,
              ).join("")}</tr>`).join("")}
            </tbody>
          </table>
          <div class="m1-result">${logs.map(({ id, result, total, note }) =>
            `<p data-log="${id}"><strong>${result} · ${total} calls.</strong> ${note}</p>`,
          ).join("")}</div>
        </div>`;
}

function canExample() {
  const weights = [128, 64, 32, 16, 8, 4, 2, 1];
  return `<form class="m1-byte">
          <fieldset disabled>
            <legend>CAN frame 0x123 · one data byte</legend>
            <div class="m1-bits">${weights.map((weight, i) =>
              `<label><input class="visually-hidden" type="checkbox" value="${weight}" aria-label="Bit ${7 - i}, value ${weight}"${weight === 2 ? " checked" : ""}>
                <span aria-hidden="true"></span>${weight}</label>`,
            ).join("")}</div>
          </fieldset>
          <output aria-atomic="true">
            <span>Byte <strong data-hex>0x02</strong></span>
            <span>Count <span data-equation>2 × 2 + 1</span> = <strong data-count>5</strong></span>
          </output>
          <div class="m1-byte-actions" hidden>
            <span>Toggle a bit to change the count.</span>
            <button type="button">Reset byte</button>
          </div>
        </form>`;
}

// Build the article here so its examples don't ship in the homepage scripts.
export function toolchainPage(p, { esc, repo }) {
  return {
    styles: ["../m1.css", "../m1-article.css"],
    script: '<script src="../m1-demos.js"></script>',
    illustration: `
      <section class="m1-demo" aria-labelledby="filter-h">
        <div class="m1-question">
          <h2 id="filter-h">${esc(p.filter.title)}</h2>
          <p>${esc(p.filter.intro)}</p>
        </div>
        ${filterDemo()}
      </section>`,
    body: `<section class="m1-story" aria-labelledby="script-h">
        <div class="m1-question">
          <h2 id="script-h">One space, two errors</h2>
          <p>Every 20 ms the script closes part of the gap between the sensor reading and the filtered value. At the medium setting it closes 20% each time, so the first three readings after the jump are 20, 36 and 48.8.</p>
          <p>Our formatter uses Tree-sitter to find where each name ends. The spaces around <code>*</code> are optional. The space in <code>Filter Alpha</code> is part of the parameter name.</p>
        </div>
        ${scriptExample(p.filter, esc)}
      </section>
      <section class="m1-story" aria-labelledby="timing-h">
        <div class="m1-question">
          <h2 id="timing-h">Did the filter run on time?</h2>
          <p>The filter should run 50 times a second. Our test used to calculate that number from the schedule, so it could miss a skipped update.</p>
          <p>I changed the <a href="${esc(p.timingSource)}">timing check</a> to compare each logged call with its scheduled time. Both altered logs keep the original final reading of 41.9994. Only one keeps the call count.</p>
        </div>
        ${timingExample()}
      </section>
      <section class="m1-story" aria-labelledby="can-h">
        <div class="m1-question">
          <h2 id="can-h">A CAN bus on my laptop</h2>
          <p>On the car, controllers exchange short messages over a CAN bus. I wrote a virtual bus for m1-eval so I could feed a script a message and inspect what it read and sent back.</p>
          <p>In this <a href="${esc(p.canSource)}">example project</a>, the receiver doubles the byte and adds one to get the count. The decoder here matches m1-eval for all 256 possible inputs.</p>
        </div>
        ${canExample()}
      </section>
      <section class="case-body m1-editor" aria-labelledby="editor-h">
        <div class="case-notes">
          <h2 id="editor-h">Back in the editor</h2>
          <p>Our VS Code and Neovim plugins use the same Rust language server. Both editors and the pull request checks read the project’s formatting and lint rules from <code>m1-tools.toml</code>.</p>
          <p>In Neovim, a warning could reappear after I’d fixed the line. The linter had started before my edit and finished afterwards. I <a href="${esc(p.editorFix)}">changed the plugin</a> to remember which file and revision it checked and discard the result if either has changed.</p>
        </div>
        <aside class="m1-links" aria-label="Toolchain links">
          <a href="${esc(repo(p))}">M1 Toolchain on GitHub</a>
          ${p.links.map(([label, href]) => `<a href="${esc(href)}">${esc(label)}</a>`).join("")}
          <p>This community project is independent of MoTeC.</p>
        </aside>
      </section>`,
  };
}
