// Saved outputs from three runs of the same synthetic project. The trace
// stops at the request. See README.md for the tools and reproduction steps.
const runs = [
  {
    id: "original",
    label: "Original",
    lint: "L012",
    flow: "T080",
    output: "NaN",
    note: "The script checks for NaN but never uses the result. The raw yaw rate still reaches the torque request.",
  },
  {
    id: "lint",
    label: "Drop check",
    lint: null,
    flow: "T080",
    output: "NaN",
    note: "Deleting the unused variable clears the lint error. The NaN still reaches the torque request.",
  },
  {
    id: "guard",
    label: "Use check",
    lint: null,
    flow: null,
    output: "0",
    note: "The correction uses the checked value. With the pedal released, the torque request stays at zero.",
  },
];

function comparison(showCodes = false) {
  return `<div class="m1-results">
        <fieldset class="m1-settings">
          <legend class="visually-hidden">Compare off-throttle scripts</legend>
          <div>${runs.map(({ id, label, lint, flow, output }) =>
            `<label><input class="visually-hidden" type="radio" name="revision" value="${id}"${id === "original" ? " checked" : ""}>
              <span>${label}<span class="visually-hidden">, lint ${lint ? "failed" : "passed"}, data flow ${flow ? "failed" : "passed"}, torque request ${output}</span></span></label>`,
          ).join("")}</div>
        </fieldset>
        ${versions((run) => trace(run) + checks(run, showCodes))}
      </div>`;
}

// Stack the versions in a single grid cell so switching never moves the controls.
function versions(render) {
  return `<div class="m1-versions">${runs.map((run) =>
    `<div data-version="${run.id}">${render(run)}</div>`,
  ).join("")}</div>`;
}

function trace({ output }) {
  const readings = [["Yaw rate", "NaN"], ["Correction", output], ["Torque request", output]];
  return `<dl class="m1-path">${readings.map(([name, value]) =>
    `<div><dt>${name}</dt><dd class="${value === "NaN" ? "m1-error" : "m1-pass"}">${value}</dd></div>`,
  ).join("")}</dl>`;
}

function checks({ lint, flow, note }, showCodes) {
  const result = (code) => code
    ? `<strong class="m1-error">Fail${showCodes ? " · " + code : ""}</strong>`
    : '<strong class="m1-pass">Pass</strong>';
  return `<div class="m1-checks">
          <span>Lint ${result(lint)}</span>
          <span>Data flow ${result(flow)}</span>
        </div>
        <p class="m1-note">${note}</p>`;
}

export function flowPreview() {
  return `<div class="m1-compare m1-preview">${comparison()}</div>`;
}

function estimate({ id }) {
  const guard = id === "lint"
    ? "// Unused yaw check removed."
    : "local <mark>yaw</mark> = (Calculate.IsNAN(Yaw Rate)) ? 0.0 : Yaw Rate;";
  const input = id === "guard" ? "yaw" : "Yaw Rate";
  return `<pre><code>${guard}
Correction = <mark>${input}</mark> * 0.1;</code></pre>`;
}

function codeExample() {
  return `<div class="m1-source">
          <div>Demo.Inputs.m1scr</div>
          <pre><code>Pedal Demand = 0.0;
Yaw Rate = Calculate.NAN();</code></pre>
          <div>Demo.Estimate.m1scr</div>
          ${versions(estimate)}
          <div>Demo.Request.m1scr</div>
          <pre><code>// @m1:safety-critical
Torque Request = Pedal Demand + Correction;</code></pre>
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
  const test = p.offThrottle;
  return {
    styles: ["../m1.css", "../m1-article.css"],
    script: '<script src="../m1-demos.js"></script>',
    illustration: `
      <section class="m1-demo m1-compare" aria-labelledby="torque-h">
        <div class="m1-question">
          <h2 id="torque-h">${esc(test.title)}</h2>
          <p>${esc(test.intro)}</p>
          <p>I simplified the fault to three scripts. With pedal demand at zero and an invalid yaw rate, does the torque request stay at zero?</p>
        </div>
        ${comparison(true)}
        ${codeExample()}
      </section>`,
    body: `<section class="m1-rules" aria-labelledby="rules-h">
        <h2 id="rules-h">What the tools caught</h2>
        <div>
          <h3><a href="${esc(test.lint)}">L012 · Unused variable</a></h3>
          <p><code>m1-lint</code> flags <code>yaw</code> because the script calculates it and never reads it. Deleting the line and using the value both satisfy the rule.</p>
        </div>
        <div>
          <h3><a href="${esc(test.flow)}">T080 · Invalid value in a critical channel</a></h3>
          <p>I marked the request as safety-critical. <code>m1-typecheck</code> traces it back through the correction to the sensor. <code>m1-eval</code> shows the actual values for this test.</p>
        </div>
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
