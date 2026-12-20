// Timeline interactions for the portfolio.
(function () {
  const V = CNViews.channels;
  const CN = window.CN;
  const slot = (name) => document.querySelector(`[data-slot="${name}"]`);

  // Timeline ----------------------------------------------------------------
  // The month can be linked as #YYYY-MM. Moving the cursor replaces the hash
  // rather than adding history entries, so Back still leaves the page.

  const chart = slot("chart");
  const controls = document.getElementById("timeline-controls");
  const toggle = document.getElementById("timeline-toggle");
  const years = document.getElementById("timeline-years");
  const cursor = document.getElementById("cursor");
  const scrub = cursor.parentElement;
  const zoom = document.getElementById("timeline-zoom");
  const compact = document.getElementById("timeline-compact");
  const fit = document.getElementById("timeline-fit");
  const pan = document.getElementById("timeline-pan");
  const picker = controls.querySelector(".timeline-layers");
  const trigger = picker.querySelector("summary");
  const options = picker.querySelector(".timeline-options");
  const layers = [...picker.querySelectorAll("input")];
  const dots = picker.querySelectorAll(".channel-dots span");
  const count = document.getElementById("channel-count");
  const showAll = picker.querySelector("button");
  const period = document.getElementById("timeline-period");
  const range = pan.closest(".timeline-navigator");
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  const universityStart = V.index(CN.timeline.startYear, 1);
  let month = V.SNAP;
  let start = universityStart;
  let size = V.TOTAL - start;
  let geometry;
  let renderedMonth;
  let visibleCN = CN;

  function drawChart() {
    geometry = V.geometry(visibleCN, chart.clientWidth, { start, size, compact: compact.checked });
    chart.innerHTML = V.chart(geometry, month);
    scrub.style.setProperty("--plot-left", `${geometry.left}px`);
    scrub.style.setProperty("--month-inset", `${(geometry.x(1) - geometry.x(0)) / 2}px`);
    cursor.min = String(start);
    cursor.max = String(start + size - 1);
    cursor.value = String(month);
    const first = V.FIRST_YEAR + Math.floor(start / 12);
    const last = V.FIRST_YEAR + Math.floor((start + size - 1) / 12);
    years.textContent = first === last ? String(first) : `${first} to ${last}`;
    fit.textContent = size === V.TOTAL ? `Since ${CN.timeline.startYear}` : "All years";
    range.hidden = controls.hidden || size === V.TOTAL;
    zoom.value = String(V.TOTAL - size);
    zoom.setAttribute("aria-valuetext", size === V.TOTAL ? "All years" : `${size} months`);
    if (!range.hidden) {
      const dates = `${V.monthName(start)} to ${V.monthName(start + size - 1)}`;
      period.textContent = dates;
      pan.max = String(V.TOTAL - size);
      pan.value = String(start);
      range.style.setProperty("--plot-left", `${geometry.left}px`);
      pan.style.setProperty("--window-width", `${(pan.clientWidth * size) / V.TOTAL}px`);
      pan.setAttribute("aria-valuetext", dates);
    }
    updateReadout();
  }

  function updateReadout() {
    if (renderedMonth === month) return;
    renderedMonth = month;
    const r = V.readout(visibleCN, month);
    cursor.setAttribute("aria-valuetext", r.month);
    slot("month").textContent = r.month;
    slot("active").innerHTML = r.active;
  }

  const monthHash = (m) =>
    `#${V.FIRST_YEAR + Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  function shareMonth() {
    history.replaceState(null, "", monthHash(month));
  }

  function centerOn(m) {
    start = clamp(m - Math.floor(size / 2), 0, V.TOTAL - size);
  }

  function setMonth(value, share = true) {
    const next = clamp(value, 0, V.TOTAL - 1);
    if (next === month && geometry) return;
    month = next;
    if (!geometry || month < start || month >= start + size) {
      centerOn(month);
      drawChart();
    } else {
      const cx = geometry.x(month + 0.5);
      const line = chart.querySelector(".cursor");
      line.setAttribute("x1", cx);
      line.setAttribute("x2", cx);
      chart.querySelector(".cursor-cap")
        .setAttribute("transform", `translate(${cx} ${geometry.top - 10})`);
      cursor.value = String(month);
      updateReadout();
    }
    if (share) shareMonth();
  }

  cursor.addEventListener("input", () => setMonth(Number(cursor.value)));
  function zoomTo(nextSize, anchor = month + 0.5, fraction = 0.5) {
    if (size === nextSize) return;
    size = nextSize;
    start = clamp(Math.round(anchor - size * fraction), 0, V.TOTAL - size);
    keepCursorInView();
  }

  function keepCursorInView() {
    const previous = month;
    month = clamp(month, start, start + size - 1);
    drawChart();
    if (month !== previous) shareMonth();
  }

  zoom.addEventListener("input", () => zoomTo(V.TOTAL - zoom.valueAsNumber));
  fit.addEventListener("click", () => {
    start = size === V.TOTAL ? universityStart : 0;
    size = V.TOTAL - start;
    if (month < start) setMonth(V.SNAP);
    drawChart();
  });
  function toggleOptions() {
    controls.hidden = !controls.hidden;
    toggle.setAttribute("aria-expanded", String(!controls.hidden));
    if (controls.hidden) picker.open = false;
    drawChart();
  }
  toggle.addEventListener("click", toggleOptions);
  compact.addEventListener("change", drawChart);
  pan.addEventListener("input", () => {
    start = pan.valueAsNumber;
    keepCursorInView();
  });

  function applyChannels() {
    const enabled = new Set(layers.filter((input) => input.checked).map((input) => input.value));
    layers.forEach((input, index) => dots[index].classList.toggle("off", !input.checked));
    count.textContent = `${enabled.size} of ${layers.length} visible`;
    trigger.setAttribute("aria-label", `Channels, ${count.textContent}`);
    showAll.disabled = enabled.size === layers.length;
    visibleCN = { ...CN, timeline: { ...CN.timeline, groups: CN.timeline.groups.filter((group) => enabled.has(group.id)) } };
    renderedMonth = undefined;
    drawChart();
  }

  function closePicker() {
    picker.open = false;
    trigger.focus({ preventScroll: true });
  }

  picker.addEventListener("toggle", () => {
    if (!picker.open) return;
    const { top, bottom } = picker.parentElement.getBoundingClientRect();
    const below = innerHeight - bottom;
    const height = options.offsetHeight + 6;
    picker.classList.toggle("above", below < height && top >= height);
    // On short screens the panel may not fit on either side of the button.
    if (Math.max(top, below) < height)
      options.scrollIntoView({ block: "nearest", behavior: "instant" });
  });
  picker.addEventListener("change", applyChannels);
  showAll.addEventListener("click", () => {
    for (const input of layers) input.checked = true;
    applyChannels();
    closePicker();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    if (picker.open) closePicker();
    else if (!controls.hidden && event.target.closest("#log")) {
      toggleOptions();
      toggle.focus({ preventScroll: true });
    }
  });

  function dismissOutside(event) {
    if (!picker.open || picker.contains(event.target)) return;
    // Pressing a label can focus the enclosing #log before its checkbox.
    if (event.type === "focusin" && event.target.contains(picker)) return;
    picker.open = false;
  }
  document.addEventListener("pointerdown", dismissOutside);
  document.addEventListener("focusin", dismissOutside);

  function plotFraction(clientX) {
    const box = chart.getBoundingClientRect();
    const px = ((clientX - box.left) / box.width) * geometry.W;
    return clamp((px - geometry.x(start)) / (geometry.x(start + size) - geometry.x(start)), 0, 1);
  }

  let panRemainder = 0;
  chart.addEventListener("wheel", (event) => {
    if (controls.hidden) return;
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? chart.clientWidth : 1;
    if (event.altKey && event.deltaY) {
      event.preventDefault();
      const fraction = plotFraction(event.clientX);
      const delta = event.deltaY * unit;
      const step = Math.max(1, Math.round(size * Math.abs(delta) / 800));
      zoomTo(clamp(size + Math.sign(delta) * step, 3, V.TOTAL), start + size * fraction, fraction);
      return;
    }
    const horizontal = event.shiftKey ? event.deltaX || event.deltaY : event.deltaX;
    if (size === V.TOTAL || !horizontal || (!event.shiftKey && Math.abs(horizontal) < Math.abs(event.deltaY))) return;
    event.preventDefault();
    panRemainder += horizontal * unit / (geometry.x(1) - geometry.x(0));
    const offset = Math.trunc(panRemainder);
    panRemainder -= offset;
    const next = clamp(start + offset, 0, V.TOTAL - size);
    if (next === start) return;
    start = next;
    keepCursorInView();
  }, { passive: false });

  // The chart and range hit area share pointer gestures. The native range
  // still handles keyboard input and exposes the selected month.
  const scrubAt = (event) =>
    setMonth(start + Math.min(size - 1, Math.floor(plotFraction(event.clientX) * size)));
  const touchSlop = 8;
  for (const surface of [chart, scrub]) {
    let touch;
    surface.addEventListener("pointerdown", (event) => {
      if (event.button || !event.isPrimary) return;
      surface.setPointerCapture(event.pointerId);
      if (event.pointerType === "touch") touch = { id: event.pointerId, x: event.clientX, y: event.clientY };
      else {
        if (surface === scrub) {
          event.preventDefault();
          cursor.focus({ preventScroll: true });
        }
        scrubAt(event);
      }
    });
    surface.addEventListener("pointermove", (event) => {
      if (!surface.hasPointerCapture(event.pointerId)) return;
      if (touch?.id === event.pointerId) {
        const dx = Math.abs(event.clientX - touch.x);
        const dy = Math.abs(event.clientY - touch.y);
        if (!touch.direction && Math.max(dx, dy) >= touchSlop)
          touch.direction = dx > dy ? "horizontal" : "vertical";
        if (touch.direction !== "horizontal") return;
      }
      scrubAt(event);
    });
    surface.addEventListener("pointerup", (event) => {
      if (touch?.id !== event.pointerId) return;
      const withinTap = Math.abs(event.clientX - touch.x) < touchSlop &&
        Math.abs(event.clientY - touch.y) < touchSlop;
      if (!touch.direction && withinTap) scrubAt(event);
      touch = undefined;
    });
    surface.addEventListener("lostpointercapture", (event) => {
      if (touch?.id === event.pointerId) touch = undefined;
    });
  }

  toggle.hidden = false;
  scrub.hidden = false;
  applyChannels();
  new ResizeObserver(() => {
    // Redrawing can change the SVG height. Finish the resize notification first.
    if (chart.clientWidth !== geometry.W) requestAnimationFrame(drawChart);
  }).observe(chart);

  function fromHash(scroll) {
    const month = /^#(\d{4})-(\d{2})$/.exec(location.hash);
    if (month) {
      const monthNumber = Number(month[2]);
      const m = V.index(Number(month[1]), monthNumber);
      if (monthNumber < 1 || monthNumber > 12 || m < 0 || m >= V.TOTAL)
        return;
      setMonth(m, false);
      if (scroll) document.getElementById("log").scrollIntoView();
    }
  }
  window.addEventListener("hashchange", () => fromHash(true));
  fromHash(true);
})();
