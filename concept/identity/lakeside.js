// The recorded comparison is by distance. The animation has no telemetry clock.
(function () {
  const figure = document.getElementById("lakeside");
  const path = figure.querySelector("#lap-line");
  const car = figure.querySelector("#lap-car");
  const travelled = figure.querySelector("#lap-travel");
  const controls = figure.querySelector(".lap-controls");
  const button = controls.querySelector("button");
  const slider = controls.querySelector("input");
  const label = controls.querySelector("span");
  const length = path.getTotalLength();
  const lap = Number(slider.max);
  const duration = 10000;
  let frame;
  let start;

  function position(metres) {
    const offset = length * metres / lap;
    const point = path.getPointAtLength(offset);
    const ahead = path.getPointAtLength((offset + 1) % length);
    const angle = Math.atan2(ahead.y - point.y, ahead.x - point.x) * 180 / Math.PI;
    car.setAttribute("transform", `translate(${point.x} ${point.y}) rotate(${angle})`);
    travelled.setAttribute("stroke-dasharray", `${offset} ${length}`);
    travelled.setAttribute("opacity", metres > 0 ? "1" : "0");
    // The recorded lap mapped the group around 24–32 m into this bend.
    figure.dataset.view = metres === 0 || metres > 32 ? "both" : metres < 24 ? "sim" : "car";
    slider.value = metres;
    label.textContent = metres.toFixed(1) + " m";
    slider.setAttribute("aria-valuetext", label.textContent);
  }

  function pause() {
    cancelAnimationFrame(frame);
    frame = null;
    button.textContent = slider.valueAsNumber === lap ? "Replay" : "Play lap";
  }

  function tick(time) {
    const progress = Math.min(1, Math.max(0, (time - start) / duration));
    position(progress * lap);
    if (progress === 1) pause();
    else frame = requestAnimationFrame(tick);
  }

  button.addEventListener("click", () => {
    if (frame != null) return pause();
    const from = slider.valueAsNumber;
    start = performance.now() - (from === lap ? 0 : from / lap) * duration;
    button.textContent = "Pause";
    frame = requestAnimationFrame(tick);
  });
  slider.addEventListener("input", () => {
    pause();
    position(slider.valueAsNumber);
  });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) pause();
  });
  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) pause();
  }).observe(figure);
  position(slider.valueAsNumber);
  controls.hidden = false;
})();
