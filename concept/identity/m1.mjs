// Saved outputs from three runs of the same synthetic project. The trace
// stops at the request. See README.md for the tools and reproduction steps.
const runs = [
  {
    id: "original",
    label: "Original",
    lint: "L012",
    flow: "T080",
    output: "NaN",
    note: "The script checks the yaw rate for NaN, then uses the raw reading anyway. Adding NaN to zero gives NaN.",
  },
  {
    id: "lint",
    label: "Drop check",
    lint: null,
    flow: "T080",
    output: "NaN",
    note: "Deleting the unused check clears the lint warning. The type checker still traces NaN all the way to the torque request.",
  },
  {
    id: "guard",
    label: "Use check",
    lint: null,
    flow: null,
    output: "0",
    note: "Using the checked value gives a correction of zero. The yaw rate is still invalid, but the torque request stays at zero.",
  },
];

function revisionPicker(name, legend) {
  return `<fieldset class="m1-settings">
          <legend class="visually-hidden">${legend}</legend>
          <div>${runs.map(({ id, label, lint, flow, output }) =>
            `<label><input class="visually-hidden" type="radio" name="${name}" value="${id}"${id === "original" ? " checked" : ""}>
              <span>${label}<span class="visually-hidden">, lint ${lint ? "warning" : "passed"}, data flow ${flow ? "failed" : "passed"}, torque request ${output}</span></span></label>`,
          ).join("")}</div>
        </fieldset>`;
}

function comparison(showCodes = false) {
  return `<div class="m1-results">
        ${revisionPicker("revision", "Compare off-throttle scripts")}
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
  const result = (code, label, style) => code
    ? `<strong class="m1-${style}">${label}${showCodes ? " · " + code : ""}</strong>`
    : '<strong class="m1-pass">Pass</strong>';
  return `<div class="m1-checks">
          <span>Lint ${result(lint, "Warning", "warning")}</span>
          <span>Data flow ${result(flow, "Fail", "error")}</span>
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

function typeTrace() {
  return `<details class="m1-trace">
          <summary>Show the type checker’s trace</summary>
          <div class="m1-source">
            <div>Original and Drop check</div>
            <pre><code>Root.Demo.Torque Request: can be NaN/Inf
  \`Root.Demo.Torque Request\` is written by \`Demo.Request.m1scr\` from \`Root.Demo.Correction\`
  \`Root.Demo.Correction\` is written by \`Demo.Estimate.m1scr\` from \`Root.Demo.Yaw Rate\`
  \`Root.Demo.Yaw Rate\` is written by \`Demo.Inputs.m1scr\`: \`Calculate.NAN()\` (explicit NaN)</code></pre>
            <div>Use check</div>
            <pre><code>Root.Demo.Torque Request: no invalid-value (NaN/Inf) path found — finite as far as the cross-script analysis can see</code></pre>
          </div>
          <p class="m1-caption">Run <code>m1-typecheck --project Project.m1prj --explain "Demo.Torque Request" Scripts/*.m1scr</code> to trace the request back to its inputs.</p>
        </details>`;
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
            <span>Checked against all 256 byte values in m1-eval.</span>
            <button type="button">Reset byte</button>
          </div>
        </form>`;
}

// The lint warning only fails CI when the caller enables fail-on-warning.
function byPolicy(normal, strict) {
  return `<span class="m1-default">${normal}</span><span class="m1-strict">${strict}</span>`;
}

function jobs({ lint, flow }) {
  const pass = '<strong class="m1-pass">Pass</strong>';
  const fail = '<strong class="m1-error">Fail</strong>';
  const passed = flow ? 3 : 4;
  const job = (name, detail, status) =>
    `<div><dt>${name}</dt><dd><span>${detail}</span>${status}</dd></div>`;
  return `<dl class="m1-jobs">
            ${job("Format", "All three scripts match the formatter", pass)}
            ${job("Lint", lint ? "L012 warning · Demo.Estimate.m1scr, line 1" : "No unused variables", lint ? byPolicy(pass, fail) : pass)}
            ${job("Type check", flow ? "T080 · Demo.Request.m1scr, line 2" : "No invalid value reaches the request", flow ? fail : pass)}
            ${job("Project", "Project.m1prj passes validation", pass)}
          </dl>
          <p class="m1-total">${lint ? byPolicy(passed, passed - 1) : passed} of 4 checks passed</p>`;
}

function pullRequest(ci) {
  return `<div class="m1-ci m1-compare m1-results">
          ${revisionPicker("ci-revision", "Compare pull request checks")}
          <label class="m1-policy"><input type="checkbox"> Fail on warnings</label>
          ${versions(jobs)}
          <details>
            <summary>Show the GitHub Actions workflow</summary>
            <div class="m1-source">
              <div>.github/workflows/m1.yml</div>
              <pre><code>name: M1
on: [push, pull_request]
jobs:
  check:
    uses: C-Nucifora/m1-ci/.github/workflows/check.yml@${ci.release}
    with:
      scripts-path: Scripts
      project-file: Project.m1prj
      fail-on-warning: <mark>${byPolicy("false", "true")}</mark></code></pre>
            </div>
          </details>
          <p class="m1-caption">Saved local results with the checks from m1-ci ${ci.release}.</p>
          <span class="visually-hidden" role="status"></span>
        </div>`;
}

function formatExample() {
  return `<figure>
          <div class="m1-source">
            <div>Demo.Estimate.m1scr · Before formatting</div>
            <pre><code>local yaw=(Calculate.IsNAN(Yaw Rate))?0.0:Yaw Rate;
Correction=yaw*0.1;</code></pre>
            <div>After m1-fmt</div>
            <pre><code>local yaw = (Calculate.IsNAN(Yaw Rate)) ? 0.0 : Yaw Rate;
Correction = yaw * 0.1;</code></pre>
          </div>
          <figcaption>The formatter spaces out the operators in the checked version of the script.</figcaption>
        </figure>`;
}

// Build the article here so its examples don't ship in the homepage scripts.
export function toolchainPage(p, { esc, repo }) {
  const test = p.offThrottle;
  const ci = p.ci;
  const workflow = `${ci.url}/blob/${ci.release}/.github/workflows`;
  return {
    styles: ["../m1.css", "../m1-article.css"],
    script: '<script src="../m1-demos.js"></script>',
    illustration: `
      <nav class="m1-nav" aria-label="M1 Toolchain topics">
        <a href="#ci">CI/CD</a>
        <a href="#editor">Editors</a>
        <a href="#can">Virtual CAN</a>
        <a href="#source">Source</a>
      </nav>
      <section id="torque" class="m1-demo m1-compare" aria-labelledby="torque-h">
        <div class="m1-question">
          <h2 id="torque-h">${esc(test.title)}</h2>
          <p>${esc(test.intro)}</p>
          <p>Compare three versions with the pedal released and an invalid yaw rate. Which one keeps the torque request at zero?</p>
        </div>
        ${comparison(true)}
        ${codeExample()}
        <div class="m1-rules">
          <section>
            <h3><a href="${esc(test.lint)}">L012 · Unused variable</a></h3>
            <p>In the original script, <code>yaw</code> gets a fallback of zero. The next line reads <code>Yaw Rate</code> directly. The linter spots the unused variable, but it can’t tell which value we meant to use.</p>
          </section>
          <section>
            <h3><a href="${esc(test.flow)}">T080 · Invalid value in a critical channel</a></h3>
            <p>The <code>@m1:safety-critical</code> comment tells the type checker that the request must be finite. It follows the correction back through all three scripts and flags the line where NaN can reach the request.</p>
          </section>
        </div>
        ${typeTrace()}
        <p class="m1-caption">The values above come from running the example in <code>m1-eval</code>. The test ends at the torque request and doesn’t simulate how the car moves.</p>
      </section>`,
    body: `<section class="m1-story m1-chapter" id="ci" aria-labelledby="ci-h">
        <div class="m1-question">
          <h2 id="ci-h">Checks on every pull request</h2>
          <p>Only <code>Demo.Estimate</code> changes between versions, yet the error appears in <code>Demo.Request</code>. That’s why our <a href="${workflow}/check.yml">GitHub Actions workflow</a> checks types across the whole project, even when we limit formatting and lint to the files in a pull request.</p>
          <p>The four jobs run in parallel. With <strong>Original</strong> selected, switch on <strong>Fail on warnings</strong> to see the lint job fail alongside the type check. Then try <strong>Use check</strong>.</p>
          <h3 id="releases">Shipping a new set of checks</h3>
          <p>When we merge a version bump, our <a href="${workflow}/release.yml">release workflow</a> publishes a new <a href="${ci.url}/releases">m1-ci release</a>. Pinning the same release in GitHub Actions and our <a href="${ci.url}/blob/${ci.release}/.pre-commit-hooks.yaml">local Git hooks</a> keeps everyone on the same tools until we choose to upgrade.</p>
        </div>
        ${pullRequest(ci)}
      </section>
      <section class="m1-story m1-chapter" id="editor" aria-labelledby="editor-h">
        <div class="m1-question">
          <h2 id="editor-h">Catching mistakes as we edit</h2>
          <p>Our VS Code and Neovim plugins share a Rust language server. Both editors and CI read the project’s formatting and lint rules from <code>m1-tools.toml</code>. A teammate using a different editor can format the same file without filling a review with whitespace changes.</p>
          <p>In Neovim, a warning sometimes came back after I’d fixed the line. The linter had started before my edit and finished afterwards. I <a href="${esc(p.editorFix)}">changed the plugin</a> to discard results if the file or its revision had changed.</p>
        </div>
        ${formatExample()}
      </section>
      <section class="m1-story" id="can" aria-labelledby="can-h">
        <div class="m1-question">
          <h2 id="can-h">A CAN bus on my laptop</h2>
          <p>On the car, controllers exchange short messages over a CAN bus. I wrote a virtual bus for <code>m1-eval</code> so I could send a script a message and inspect its reply without wiring up a controller.</p>
          <p>In this <a href="${esc(p.canSource)}">receiver test</a>, the script doubles the incoming byte and adds one. Turn on the bit worth 128. The byte changes from <code>0x02</code> to <code>0x82</code> and the count jumps from 5 to 261.</p>
        </div>
        ${canExample()}
      </section>
      <section class="m1-story m1-chapter" id="source" aria-labelledby="source-h">
        <div class="m1-question">
          <h2 id="source-h">Source code</h2>
          <p><a href="${esc(repo(p))}">M1 Toolchain on GitHub</a></p>
          <p class="m1-caption">This community project is independent of MoTeC.</p>
        </div>
        <div class="m1-links">
          ${p.links.map(([label, href]) => `<a href="${esc(href)}">${esc(label)}</a>`).join("")}
        </div>
      </section>`,
  };
}
