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
