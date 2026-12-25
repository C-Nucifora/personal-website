// Portfolio templates are rendered to static HTML at build time.

(function (root) {
  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) =>
        ({
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        })[c],
    );
  const join = (list, fn) => list.map(fn).join("");
  const SHORT = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  const LONG = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const date = ([y, m]) => `${SHORT[m - 1]} ${y}`;
  const span = (x) =>
    `${date(x.start)} to ${x.end ? `${date(x.end)}${x.expectedEnd ? " (expected)" : ""}` : "present"}`;
  const period = (event) => !event.end && event.confirmedThrough && index(event.confirmedThrough) < SNAP
    ? `Started ${date(event.start)}` : span(event);
  const repo = (p) => `https://github.com/C-Nucifora/${p.repo}`;
  const projectNotes = (p) => `work/${p.id}.html`;
  const projectHref = (p) => p.href ?? (p.repo ? repo(p) : projectNotes(p));
  const headline = (person) => person.headline.map((line) => `<span>${esc(line)}</span>`).join(" ");
  const download = '<a href="resume.pdf" download="Christian-Nucifora-Resume.pdf">Download résumé (PDF)</a>';

  const notes = (topic) => join(topic.notes, (note) => `<p>${esc(note)}</p>`);
  const shared = (CN) => ({
    intro: esc(CN.person.intro),
    about: esc(CN.person.about),
    contact: `<p>${esc(CN.person.location)}</p>
          <a class="email" href="mailto:${esc(CN.person.email)}">${esc(CN.person.email)}</a>
          <ul class="elsewhere">
            <li><a href="${esc(CN.person.linkedin)}">LinkedIn</a></li>
            <li><a href="${esc(CN.person.github)}">GitHub</a></li>
            <li>${download}</li>
          </ul>`,
  });

  function pageMetadata(href, title, description) {
    const origin = "https://christiannucifora.com";
    const image = `${origin}/share.png`;
    const alt = "The name Christian Nucifora in white beside a mint waveform and a yellow dot.";
    return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${origin}/${esc(href)}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${image}" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="2400" />
    <meta property="og:image:height" content="1254" />
    <meta property="og:image:alt" content="${alt}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${image}" />
    <meta name="twitter:image:alt" content="${alt}" />`;
  }

  function doc({ metadata, css, body, head = "", base = "" }) {
    return `<!doctype html>
<html lang="en-AU">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    ${metadata}
    <link rel="icon" href="${base}favicon.svg" type="image/svg+xml" />
${head ? `    ${head}\n` : ""}${[css].flat().map((href) => `    <link rel="stylesheet" href="${href}" />`).join("\n")}
  </head>
  <body>
${body}
  </body>
</html>
`;
  }

  function themePicker() {
    return `<li class="theme-item"><label class="theme-picker" hidden>
      <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
        <g class="theme-system"><circle cx="12" cy="12" r="9"/><path fill="currentColor" d="M12 3a9 9 0 0 0 0 18Z"/></g>
        <g class="theme-light"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></g>
        <path class="theme-dark" d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>
      </svg>
      <select data-theme-select aria-label="Theme">
        <option value="system">System</option>
        <option value="light">Light</option>
        <option value="dark">Dark</option>
      </select>
    </label></li>`;
  }

  function coneOverlay(recording) {
    if (!recording?.cones) return "";
    return ` data-cone-overlay="${recording.classifiedCones ? "classified" : ""}"`;
  }

  function scanPoster(recording, hero = false) {
    if (!recording?.poster) return "";
    const classes = [
      "scan-poster",
      recording.lightPoster && "scan-light",
      hero && recording.portraitPoster && "scan-portrait",
      hero && recording.lightPortraitPoster && "scan-portrait-light",
    ].filter(Boolean).join(" ");
    const label = hero ? 'aria-hidden="true"' : 'role="img" aria-label="LiDAR returns and the planned path through the scene"';
    return `<div class="${classes}" ${label}></div>`;
  }

  function playButton(noun, sizeMB) {
    return `<button class="pause" type="button" hidden>
      <svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
        <circle cx="12" cy="12" r="10.5" fill="none" stroke="currentColor" stroke-width="1.5"/>
        <path class="play-icon" d="M9.5 7.5v9l7-4.5z"/>
        <path class="pause-icon" d="M8.5 8h2.5v8H8.5zm4.5 0h2.5v8H13z"/>
      </svg>
      <span class="scan-action">Play</span><span class="visually-hidden"> ${noun}</span>
      ${sizeMB ? `<span class="scan-size">${sizeMB} MB</span>` : ""}
    </button>`;
  }

  function hero(CN, recording) {
    const name = esc(CN.person.name);
    const skipLabel = recording ? "Skip LiDAR replay" : "Skip LiDAR scan";
    const skipArrow = `<svg aria-hidden="true" width="0.75em" height="0.875em" viewBox="0 0 12 14" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M6 2v10M2 8l4 4 4-4"/>
    </svg>`;
    const content = `<div class="scan-controls">
        ${recording ? '<p class="scan-status" role="status"></p>' : ""}
        ${playButton(recording ? "recording" : "scan", recording?.sizeMB)}
      </div>
      <div class="hero-text">
        <h1>${name}</h1>
        <p class="lede">${headline(CN.person)}</p>
        ${recording ? "" : `<p class="caption">${esc(CN.scan.simulated)}</p>`}
      </div>`;
    return `${scanPoster(recording, true)}<canvas class="scan"${coneOverlay(recording)} aria-hidden="true"></canvas><nav class="bar" aria-label="Primary"><a class="skip-replay" href="#work">${skipLabel}${skipArrow}</a>${navigation()}</nav>${content}`;
  }

  // Channels -----------------------------------------------------------------
  // Months are indexed from January 2018. Scrubbing moves the cursor but
  // keeps the boundary between past and future at the profile update.

  const FIRST_YEAR = 2018,
    LAST_YEAR = 2029;
  const TOTAL = (LAST_YEAR - FIRST_YEAR + 1) * 12;
  const index = ([y, m]) => (y - FIRST_YEAR) * 12 + (m - 1);
  const SNAP = index(root.CN.snapshot);
  const monthName = (i) => `${LONG[i % 12]} ${FIRST_YEAR + Math.floor(i / 12)}`;
  const eventsIn = (CN, group) =>
    CN.timeline.events
      .filter((event) => event.group === group.id)
      .map((event) => {
        const s = index(event.start);
        const end = event.timelineEnd ?? event.end;
        const milestone = end === undefined;
        const e = milestone ? s : end ? index(end) : TOTAL - 1;
        return { ...event, s, e, milestone };
      });

  // First fit by start month. An end month is inclusive, so events that
  // meet in that month still need separate tracks.
  function packTracks(events) {
    const tracks = [];
    for (const event of [...events].sort((a, b) => a.s - b.s)) {
      const track = tracks.find((items) => items.at(-1).e < event.s);
      if (track) track.push(event);
      else tracks.push([event]);
    }
    return tracks;
  }

  function geometry(CN, W, { start = 0, size = TOTAL, compact = false } = {}) {
    const narrow = W < 560;
    const left = narrow ? 80 : 92;
    const inset = 8;
    const top = 28;
    const trackH = compact ? 22 : narrow ? 34 : 46;
    const gap = compact ? 8 : narrow ? 12 : 18;
    const end = start + size;
    const x0 = left + inset;
    const x1 = W - inset;
    let H = top;
    const groups = CN.timeline.groups.map((group) => {
      const events = eventsIn(CN, group).filter((event) => event.s < end && event.e >= start);
      const tracks = packTracks(events);
      const height = Math.max(1, tracks.length) * trackH + gap;
      const layout = { ...group, tracks, top: H, height };
      H += height;
      return layout;
    });
    return {
      W,
      narrow,
      left,
      top,
      trackH,
      compact,
      start,
      size,
      end,
      groups,
      H: H + 8,
      x: (m) => x0 + ((m - start) / size) * (x1 - x0),
    };
  }

  function drawTrack(events, g, color, lo) {
    const { x } = g;
    const cutoff = x(SNAP + 0.5);
    const hi = lo - (g.compact ? 8 : g.narrow ? 12 : 16);
    let out = `<line class="trace" stroke="${color}" x1="${x(g.start)}" x2="${x(g.end)}" y1="${lo}" y2="${lo}" opacity=".38"/>`;
    for (const [position, event] of events.entries()) {
      if (event.milestone) {
        out += `<ellipse class="milestone" cx="${x(event.s + 0.5)}" cy="${lo}" rx="${Math.min(4, (x(1) - x(0)) / 3)}" ry="4" fill="${color}"><title>${esc(event.title)}</title></ellipse>`;
        continue;
      }
      const startsHere = event.s >= g.start;
      const endsHere = event.e < g.end;
      const start = x(Math.max(event.s, g.start));
      const end = x(Math.min(event.e + 1, g.end));
      const split = event.e <= SNAP ? end : Math.max(start, Math.min(end, cutoff));
      const labelStart = start + 4;
      const labelEnd = x(events[position + 1]?.s ?? g.end);
      if (!g.narrow && !g.compact && labelEnd > labelStart) {
        const label = esc(event.label || event.title);
        const clip = `label-${esc(event.id)}`;
        // The first label can move into the empty part of its track.
        const left = position === 0 ? x(g.start) : labelStart;
        const room = position === 0 ? ` style="--label-room:${labelEnd - labelStart}px"` : "";
        out += `<clipPath id="${clip}"><rect x="${left}" y="0" width="${labelEnd - left}" height="${g.H}"/></clipPath><g clip-path="url(#${clip})"><text class="pulse-label" x="${labelStart}" y="${hi - 5}"${room}>${label}</text></g>`;
      }
      if (split > start) {
        out += `<rect class="fill" x="${start}" y="${hi}" width="${split - start}" height="${lo - hi}" fill="${color}"/>`;
        out += `<path class="trace" stroke="${color}" d="M ${start} ${startsHere ? lo : hi} V ${hi} H ${split}${split === end && endsHere ? ` V ${lo}` : ""}"/>`;
      }
      if (end > split) {
        out += `<rect class="after" x="${split}" y="${hi}" width="${end - split}" height="${lo - hi}"/>`;
        out += `<path class="trace" stroke="${color}" stroke-dasharray="2 5" d="M ${split} ${split === start && startsHere ? lo : hi} V ${hi} H ${end}${endsHere ? ` V ${lo}` : ""}"/>`;
      }
    }
    return out;
  }

  const groupColor = (group) => `var(--channel-${esc(group.id)}, ${esc(group.color)})`;

  function chart(g, selected = SNAP) {
    const { W, x, H, top, narrow, start, end, size } = g;
    const labels = g.groups.map((group) => group.label).join(", ");
    const period = `${monthName(start)} to ${monthName(end - 1)}`;
    let out = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-labelledby="chart-title"><title id="chart-title">Timeline, ${period}. Groups: ${esc(labels)}. Selected events are listed below.</title><defs><pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="7" stroke="var(--grid)" stroke-width="2"/></pattern></defs>`;
    const monthly = size <= 24;
    const step = monthly ? (size > 12 ? 3 : size > 6 && narrow ? 2 : 1) : 12;
    // Keep the grid on calendar boundaries even when only some labels fit.
    const labelWidth = monthly ? 26 : narrow ? 18 : 32;
    let nextLabel = 0;
    for (let m = Math.ceil(start / step) * step; m < end; m += step) {
      const gx = x(m);
      out += `<line class="gridline" x1="${gx}" x2="${gx}" y1="${top - 6}" y2="${H - 2}"/>`;
      const labelX = Math.min(gx, W - labelWidth / 2 - 1);
      if (labelX < nextLabel) continue;
      nextLabel = labelX + labelWidth + 6;
      const year = FIRST_YEAR + Math.floor(m / 12);
      const tick = monthly ? SHORT[m % 12] : narrow ? `'${String(year).slice(2)}` : year;
      out += `<text class="tick" text-anchor="middle" x="${labelX}" y="${top - 10}">${tick}</text>`;
    }
    for (const group of g.groups) {
      out += `<line class="gridline" x1="0" x2="${W}" y1="${group.top + group.height}" y2="${group.top + group.height}"/>`;
      out += `<text class="lane-label" x="0" y="${group.top + group.height / 2 + 5}">${esc(group.label)}</text>`;
      group.tracks.forEach((track, i) => {
        out += drawTrack(track, g, groupColor(group), group.top + (i + 1) * g.trackH - 6);
      });
    }
    const cx = x(selected + 0.5);
    out += `<line class="cursor" x1="${cx}" x2="${cx}" y1="${top - 4}" y2="${H}"/><path class="cursor-cap" d="M -6 0 L 6 0 L 0 8 Z" transform="translate(${cx} ${top - 10})"/></svg>`;
    return out;
  }

  function readoutEvent(event, group) {
    // A linked channel names the organisation once for all its roles.
    const details = [];
    if (event.org && !group.pageHref) details.push(esc(event.org));
    if (event.source)
      details.push(`<a href="${esc(event.source.url)}">${esc(event.source.label)}</a>`);
    const when = event.milestone ? date(event.start) : period(event);
    return `<li class="readout-event">
      <strong>${esc(event.title)}</strong>
      <span class="readout-date">${esc(when)}</span>
      ${details.length ? `<span class="readout-detail">${details.join(" · ")}</span>` : ""}
      ${event.summary ? `<p>${esc(event.summary)}</p>` : ""}
    </li>`;
  }

  // An unselected (static) timeline lists every event within its group.
  function readout(CN, m) {
    const groups = CN.timeline.groups.flatMap((group) => {
      const events = eventsIn(CN, group)
        .filter((event) => m == null || (event.s <= m && m <= event.e))
        .sort((a, b) => b.s - a.s);
      if (!events.length) return [];
      const label = esc(group.label);
      const heading = group.pageHref ? `<a href="${esc(group.pageHref)}">${label}</a>` : label;
      return [`<li class="readout-group" style="--c:${groupColor(group)}">
        <h3>${heading}</h3>
        <ul>${join(events, (event) => readoutEvent(event, group))}</ul>
      </li>`];
    });
    return {
      month: m == null ? `${FIRST_YEAR} to ${LAST_YEAR}` : monthName(m),
      active: groups.join("") || `<li class="empty">${CN.timeline.groups.length ? "Nothing on record." : "No channels selected."}</li>`,
    };
  }

  function log(CN) {
    const all = readout(CN, null);
    return `<div class="log-head">
      <h2 id="log-h">Timeline <span id="timeline-years">${FIRST_YEAR} to ${LAST_YEAR}</span></h2>
      <p class="log-note"><span>Updated ${monthName(SNAP)}.</span> <span><a href="${esc(CN.person.linkedin)}">See more on LinkedIn</a>.</span></p>
      <button type="button" id="timeline-toggle" aria-expanded="false" aria-controls="timeline-controls timeline-navigator" hidden>
        <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true">
          <path d="M1 4.5h3m4 0h7M1 11.5h7m4 0h3"/><circle cx="6" cy="4.5" r="2"/><circle cx="10" cy="11.5" r="2"/>
        </svg>
        Options
      </button>
    </div>
    <div class="timeline-controls" id="timeline-controls" role="group" aria-label="Timeline view" hidden>
      <label class="timeline-zoom">Zoom
        <input id="timeline-zoom" type="range" min="0" max="${TOTAL - 3}" value="0" />
      </label>
      <button type="button" id="timeline-fit">All years</button>
      <div class="timeline-filters">
        <label class="timeline-compact"><input id="timeline-compact" type="checkbox" /> Compact</label>
        <details class="timeline-layers">
          <summary>
            <span class="channel-dots" aria-hidden="true">${join(CN.timeline.groups, (group) =>
              `<span style="--c:${groupColor(group)}"></span>`,
            )}</span>
            Channels
            <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"/></svg>
          </summary>
          <div class="timeline-options">
            ${join(CN.timeline.groups, (group) =>
              `<label style="--c:${groupColor(group)}">${esc(group.label)}<input type="checkbox" value="${esc(group.id)}" checked /></label>`,
            )}
            <div class="channel-actions">
              <span id="channel-count"></span>
              <button type="button">Show all</button>
            </div>
          </div>
        </details>
      </div>
      <p class="timeline-gestures">Drag to scrub. Scroll sideways to pan. Alt-scroll to zoom.</p>
    </div>
    <div class="chart" data-slot="chart">${chart(geometry(CN, 1200))}</div>
    <div class="scrub" hidden><label for="cursor" class="visually-hidden">Timeline month</label><input id="cursor" type="range" min="0" step="1" /></div>
    <div class="timeline-navigator" id="timeline-navigator" hidden>
      <div class="timeline-overview-heading">
        <label for="timeline-pan">Timeline overview</label>
        <span id="timeline-period"></span>
      </div>
      <input id="timeline-pan" type="range" min="0" step="1" />
      <div class="timeline-overview-years" aria-hidden="true">${join(
        [FIRST_YEAR, FIRST_YEAR + 3, FIRST_YEAR + 6, FIRST_YEAR + 9, LAST_YEAR],
        (year) => `<span style="--year-position:${((year - FIRST_YEAR) * 12 * 100) / TOTAL}%">${year}</span>`,
      )}</div>
    </div>
    <div class="readout" aria-live="polite"><p class="readout-month" data-slot="month">${all.month}</p><ul class="readout-list" data-slot="active">${all.active}</ul></div>`;
  }

  const channels = {
    TOTAL,
    SNAP,
    FIRST_YEAR,
    geometry,
    chart,
    readout,
    monthName,
    index: (y, m) => index([y, m]),
  };

  // Portfolio -----------------------------------------------------------------

  const siteNav = [
    ["work", "Work"],
    ["about", "About"],
    ["log", "Timeline"],
    ["contact", "Contact"],
  ];
  function navigation(base = "", resume = false) {
    return `<ul>${join(siteNav, ([id, name]) =>
      `<li><a href="${base}#${id}">${name}</a></li>`,
    )}<li><a href="${base}resume.html"${resume ? ' aria-current="page"' : ""}>Résumé</a></li>${themePicker()}</ul>`;
  }

  function sitePage(CN, { href, title, description, back, backLabel, body, base = "", script = "", resume = false, illustration = "", styles = [] }) {
    return doc({
      base,
      metadata: pageMetadata(href, `${title}, ${CN.person.name}`, description),
      css: [`${base}channels.css`, `${base}site.css`, ...(resume ? ["resume.css"] : []), ...styles],
      head: [
        `<script src="${base}theme.js"></script>`,
        `<link rel="preload" href="${base}fonts/barlow-regular.woff2" as="font" type="font/woff2" crossorigin />`,
        `<link rel="preload" href="${base}fonts/barlow-semibold.woff2" as="font" type="font/woff2" crossorigin />`,
        `<link rel="preload" href="${base}fonts/${resume ? "ibm-plex-sans-regular" : "barlow-condensed-extrabold"}.woff2" as="font" type="font/woff2" crossorigin />`,
      ].join("\n    "),
      body: `    <a class="skip" href="#main">Skip to content</a>
    <header class="top">
      <a class="mark" href="${base || "./"}">${esc(CN.person.name)}</a>
      <nav aria-label="Primary">${navigation(base || "./", resume)}</nav>
    </header>
    <main id="main">
      ${resume ? "" : `<section class="case-title${illustration ? " illustrated" : ""}" aria-labelledby="name">
        <p class="case-back"><a href="${back}">${backLabel}</a></p>
        <h1 id="name">${esc(title)}</h1>
        <p class="case-deck">${esc(description)}</p>${illustration}
      </section>`}
      ${body}
    </main>
    <footer class="foot"><p>${esc(CN.person.name)}</p></footer>
    ${script}`,
    });
  }

  const carId = (car) => esc(car.model.toLowerCase());

  function carDetails(details) {
    return `<div class="car-details">
      ${join(details, (item) => `<figure>
        <a href="${esc(item.image)}">
          <span class="visually-hidden">Open full image. </span>
          <img src="${esc(item.image)}" width="${item.width}" height="${item.height}"
            loading="lazy" alt="${esc(item.alt)}">
        </a>
        <figcaption>${esc(item.caption)}</figcaption>
      </figure>`)}
    </div>`;
  }

  function carTopic(topic, replays) {
    if (topic.layout === "overview")
      return `<header class="car-overview">${notes(topic)}${carDetails(topic.details)}</header>`;
    const copy = `<div class="case-notes${topic.wide ? " car-wide" : ""}">
              <h3${topic.id ? ` id="${esc(topic.id)}" tabindex="-1"` : ""}>${esc(topic.title)}</h3>
              ${topic.wide ? `<div>${notes(topic)}</div>` : notes(topic)}
            </div>`;
    if (!topic.layout) return copy +
      (topic.recordings && replays.length ? replayCarousel(replays) : "");
    return `<section class="car-${esc(topic.layout)}">
      ${copy}${topic.details ? carDetails(topic.details) : ""}
    </section>`;
  }

  function carPair(cars, preview = false) {
    const sizes = preview
      ? "(max-width: 760px) 46vw, (max-width: 1280px) 22vw, 278px"
      : "(max-width: 640px) min(92vw, 560px), (max-width: 1280px) 45vw, 576px";
    return `<div class="car-pair">
      ${join(cars, (car) => `<figure class="car-render">
        <img src="cars/${esc(car.id)}-640.webp"
          srcset="cars/${esc(car.id)}-640.webp 640w, cars/${esc(car.id)}-1280.webp 1280w, cars/${esc(car.id)}-1920.webp 1920w"
          sizes="${sizes}" width="1920" height="1280" ${preview ? 'loading="lazy"' : 'fetchpriority="high"'} alt="${esc(car.alt)}">
        <figcaption>
          <strong>${preview ? esc(car.model) : `<a href="#${carId(car)}">${esc(car.model)}</a>`}</strong>
          <span>${esc(car.caption)}</span>
        </figcaption>
      </figure>`)}
    </div>`;
  }

  function boardRender(face, preview = false) {
    return `<span class="board-render">
      <img src="${preview ? "" : "../"}${esc(face.image)}" width="2120" height="1360"${preview ? ' loading="lazy"' : ""} alt="${esc(face.alt)}">
    </span>`;
  }

  function boardPage(p, replays) {
    const trackdrive = replays.find((replay) => replay.href === "lidar-trackdrive.html");
    const [front, back] = p.board.faces;
    const figure = (face, link) => `<figure>
        <a href="../${esc(face.image)}">
          <span class="visually-hidden">View full-size render. </span>${boardRender(face)}
        </a>
        <figcaption class="case-notes">
          <h2>${esc(face.title)}</h2>
          <p>${esc(face.text)}</p>
          ${link}
        </figcaption>
      </figure>`;
    return {
      illustration: `<p class="board-status">${esc(p.board.status)}</p>
      <div class="board-pair">
        ${figure(front, trackdrive ? `<a href="../${esc(trackdrive.href)}">View Trackdrive replay</a>` : "")}
        ${figure(back, `<a href="${esc(repo(p))}">View Altium project on GitHub</a>`)}
      </div>`,
      body: "",
    };
  }

  const site = {
    slots(CN, { recording, demo }) {
      const portfolio = [CN.racing, ...CN.projects];
      const featured = CN.featured.map((id) => portfolio.find((p) => p.id === id));
      const common = shared(CN);
      const preview = (p) => {
        if (p.offThrottle) return demo;
        if (p.board)
          return `<a class="board-pair board-preview" href="${esc(projectNotes(p))}" aria-label="Explore the NFC business card">${join(p.board.faces, (face) => boardRender(face, true))}</a>`;
        if (p.renders)
          return `<a class="car-preview" href="${esc(p.href)}" aria-label="Explore the UQ Racing cars">${carPair(p.renders, true)}</a>`;
        return "";
      };
      const projectDetails = (p) => {
        if (p.repo)
          return `<a class="project-notes" href="${repo(p)}">View<span class="visually-hidden"> ${esc(p.name)}</span> on GitHub</a>`;
        if (recording && p.recordingsHref)
          return `<a class="project-notes" href="${esc(p.recordingsHref)}">View LiDAR recordings</a>`;
        return "";
      };
      return {
        ...common,
        metadata: pageMetadata(
          "",
          `${CN.person.name} | Electrical engineering and software`,
          `${CN.person.name} studies electrical engineering and computer science at the University of Queensland and leads software at UQ Racing.`,
        ),
        log: log(CN),
        hero: `<header class="hero">${hero(CN, recording)}</header>`,
        selected: join(
          featured,
          (p) => `<li class="project-brief${p.board ? " project-board" : ""}" id="${esc(p.id)}">
            <div>
              <h3><a href="${esc(p.href ?? projectNotes(p))}">${esc(p.name)}</a></h3>
              <p class="project-kind">${esc(p.kind)}</p>
            </div>
            <p class="project-summary">${esc(p.what)}</p>
            ${preview(p)}
            ${projectDetails(p)}
          </li>`,
        ),
        website: `<div class="site-name">
            <img src="favicon.svg" width="44" height="44" alt="">
            <div>
              <h3>${esc(CN.website.name)}</h3>
              <p class="project-kind">${esc(CN.website.kind)}</p>
            </div>
          </div>
          <p>${esc(CN.website.what)}</p>
          <a href="${repo(CN.website)}"><span>View source<span class="visually-hidden"> for this website</span> <span aria-hidden="true">↗</span></span></a>`,
        others: `<a href="${esc(CN.person.github)}?tab=repositories">More projects on GitHub <span aria-hidden="true">↗</span></a>`,
        signature: esc(CN.person.name),
      };
    },

    resumePage(CN) {
      const { person, experience, projects, racing } = CN;
      const find = (id) => experience.find((role) => role.id === id);
      const degree = find("uq");
      const electrical = find("uqr");
      const lead = find("uqr-software");
      const portfolio = [...projects, CN.website];
      const selected = person.resumeProjects.map((id) => portfolio.find((p) => p.id === id));
      const profile = (url) => `<a href="${esc(url)}">${esc(url.replace(/^https:\/\/(www\.)?/, "").replace(/\/$/, ""))}</a>`;
      const bullets = (items) => `<ul>${join(items, (item) => `<li>${esc(item)}</li>`)}</ul>`;
      const roleLine = (role) => `<div class="resume-row">
          <h4>${esc(role.title)}${role.resumeScope ? `, ${esc(role.resumeScope)}` : ""}</h4> <span>${period(role)}</span>
        </div>`;
      return sitePage(CN, {
        href: "resume.html",
        title: "Résumé",
        description: person.headline.join(" "),
        resume: true,
        body: `<article class="resume" aria-labelledby="resume-name">
        <header class="resume-head">
          <h1 id="resume-name">${esc(person.name)}</h1>
          <address>
            <div>
              <span>${esc(person.location)}</span>
              <a href="mailto:${esc(person.email)}">${esc(person.email)}</a>
            </div>
            <div>
              ${profile(person.github)}
              ${profile(person.linkedin)}
            </div>
          </address>
          <p class="resume-download">${download}</p>
        </header>
        <section>
          <h2>Education</h2>
          <div class="resume-entry">
            <div class="resume-row">
              <h3>${esc(degree.org)}</h3>
              <span>${period(degree)}</span>
            </div>
            <p class="resume-subtitle">${esc(degree.title)}</p>
            <p>${esc(degree.field)}</p>
          </div>
        </section>
        <section>
          <h2>Engineering experience</h2>
          <div class="resume-entry">
            <h3><a href="${esc(racing.href)}">${esc(lead.org)}</a> <span>${esc(racing.kind)}</span></h3>
            ${roleLine(lead)}
            ${roleLine(electrical)}
            ${bullets(electrical.resume)}
            ${join(racing.renders, (car) => `<h5><a href="${esc(racing.href)}#${carId(car)}">${esc(car.model)} · ${esc(car.resume.title)}</a></h5>
            ${bullets(car.resume.bullets)}`)}
          </div>
        </section>
        <section>
          <h2>Selected projects</h2>
          ${join(selected, (p) => `<div class="resume-entry">
            <h3><a href="${esc(projectHref(p))}">${esc(p.resume.name ?? p.name)}</a> <span>${esc(p.resume.stack)}</span></h3>
            ${bullets(p.resume.bullets)}
          </div>`)}
        </section>
        <section>
          <h2>Employment</h2>
          ${join([find("dataannotation"), find("st-leos")], (role) => `<div class="resume-entry">
            <div class="resume-row">
              <h3>${esc(role.title)} <span>${esc(role.org)}${role.engagement ? `, ${esc(role.engagement)}` : ""}</span></h3>
              <span>${period(role)}</span>
            </div>
            ${role.resume ? bullets(role.resume) : ""}
          </div>`)}
        </section>
        <section>
          <h2>Technical skills</h2>
          <dl>${join(person.skills, ([group, skills]) => `<div><dt>${esc(group)}</dt><dd>${esc(skills)}</dd></div>`)}</dl>
        </section>
      </article>`,
      });
    },

    projectPage(CN, p, renderToolchain, replays = []) {
      const home = CN.featured.includes(p.id) ? `../#${p.id}` : "../#work";
      const page = {
        href: projectNotes(p),
        title: p.name,
        description: p.summary,
        base: "../",
        back: home,
        backLabel: "Back to work",
      };
      if (p.offThrottle) return sitePage(CN, { ...page, ...renderToolchain(p, { esc, repo }) });
      if (p.board) return sitePage(CN, { ...page, ...boardPage(p, replays) });
      throw new Error(`No project page renderer for ${p.id}`);
    },

    teamPage(CN, replays) {
      const team = CN.racing;
      return sitePage(CN, {
        href: team.href,
        title: team.name,
        description: team.summary,
        back: `./#${team.id}`,
        backLabel: "Back to work",
        script: replays.length ? '<script type="module" src="recording.mjs"></script>' : "",
        styles: replays.length ? ["replay.css"] : [],
        illustration: carPair(team.renders),
        body: `<div class="car-links">
          <a href="${esc(team.cars)}">Explore UQ Racing's cars</a>
          ${replays.length ? '<a href="#recordings">View LiDAR recordings</a>' : ""}
        </div>
        ${join(team.renders, (car) => `<section class="car-story" id="${carId(car)}" aria-labelledby="${carId(car)}-h">
          <h2 id="${carId(car)}-h">${esc(car.model)}</h2>
          <div class="car-topics">
            ${join(car.topics, (topic) => carTopic(topic, replays))}
            ${car.details ? carDetails(car.details) : ""}
          </div>
        </section>`)}`,
      });
    },

    replayPage(CN, recording, replays) {
      const run = recording.id === "skidpad-full" ? "skidpad" : recording.id;
      return sitePage(CN, {
        href: recording.href,
        title: `${recording.title} LiDAR replay`,
        description: recording.description,
        back: `uq-racing.html?run=${esc(run)}#recordings`,
        backLabel: "Back to UQ Racing",
        script: '<script type="module" src="recording.mjs"></script>',
        styles: ["replay.css"],
        body: `${replays.length > 1 ? `<nav class="replay-nav" aria-label="LiDAR recordings">
        <ul>${join(replays, (replay) => `<li><a href="${esc(replay.href)}"${replay === recording ? ' aria-current="page"' : ""}>${esc(replay.title)}</a></li>`)}</ul>
      </nav>` : ""}
      ${replayPlayer(recording)}
      <section class="case-body" aria-labelledby="scene-h">
        <div class="case-notes">
          <h2 id="scene-h">What you’re seeing</h2>
          <p>${recording.stream ? "Stream groups LiDAR returns into 10 cm cells. Choose Original to see every return." : "Each point is a LiDAR return."}${recording.cones ? " Cone markers sit on the road surface estimated from the scans." : ""} The model shows AV26 in its A48 livery.</p>
          ${recording.map ? "<p>The SLAM map uses the recorded position and orientation of the car to align scans from the whole run. The highlighted points are the current scan.</p>" : ""}
          ${recording.pathStyles.length ? `<p>${pathGuide(recording)} The alignment is approximate.</p>` : ""}
        </div>
        <aside class="case-facts" aria-label="Recording details">
          <dl><dt>Recorded</dt><dd>${recordingDate(recording)}</dd>
          <dt>Duration</dt><dd>${replayLength(recording.duration)}</dd>
          <dt>Frames</dt><dd>${recording.frameCount.toLocaleString("en-AU")}</dd></dl>
        </aside>
      </section>`,
      });
    },
  };

  function recordingDate({ recorded }) {
    const [year, month, day] = recorded.split("-").map(Number);
    return `<time datetime="${recorded}">${day} ${date([year, month])}</time>`;
  }

  function pathGuide({ pathStyles }) {
    if (pathStyles.includes("solid") && pathStyles.includes("dashed"))
      return "The solid line shows the path visualisation. The dashed line shows the planned path.";
    if (pathStyles.includes("dashed")) return "Follow the dashed line to see where the car planned to go.";
    if (pathStyles.includes("solid")) return "Follow the solid line to see the route through the turn.";
    return "";
  }

  function replayTools() {
    const icon = (path) => `<svg aria-hidden="true" width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>`;
    return `<div class="replay-tools" hidden>
          <div class="camera-views" role="group" aria-label="Camera view">
            <button type="button" data-view="follow" aria-pressed="true">${icon("M4 18 9 5m11 13L15 5M12 6v2m0 4v2m0 4v2")}Follow</button>
            <button type="button" data-view="orbit" aria-pressed="false">${icon("M5 9a8 8 0 1 1 0 6M3 8v4h4m-4 0c0 4 18 4 18 0M12 10v.1")}Orbit</button>
            <button type="button" data-view="top" aria-pressed="false">${icon("M3 9V4h5m8 0h5v5m0 6v5h-5m-8 0H3v-5m9-7 3 8-3-1-3 1z")}Top</button>
          </div>
          <span class="camera-hint" aria-hidden="true"></span>
          <button type="button" class="slam-switch" data-slam role="switch" aria-checked="false" aria-describedby="slam-help" hidden>SLAM map<span aria-hidden="true"></span></button>
          <span class="visually-hidden" id="slam-help">Align scans from the whole run using the car's recorded positions. The current scan stays highlighted.</span>
        </div>`;
  }

  function replayCameraControls() {
    const control = (action, label, path) => `<button type="button" data-camera-action="${action}" aria-label="${label}" title="${label}"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg></button>`;
    return `<div class="camera-controls" role="group" aria-label="Camera controls" hidden>
            ${control("in", "Zoom in", "M5 12h14M12 5v14")}
            ${control("out", "Zoom out", "M5 12h14")}
            ${control("reset", "Reset view", "M3 10a9 9 0 1 1 2 8M3 4v6h6")}
          </div>
          <div class="orbit-controls" role="group" aria-label="Orbit camera" hidden>
            ${control("pan", "Pan mode", "M12 2v20M2 12h20M9 5l3-3 3 3M5 9l-3 3 3 3M19 9l3 3-3 3M9 19l3 3 3-3")}
            ${control("left", "Rotate left", "m15 5-7 7 7 7")}
            ${control("up", "Tilt up", "m5 15 7-7 7 7")}
            ${control("down", "Tilt down", "m5 9 7 7 7-7")}
            ${control("right", "Rotate right", "m9 5 7 7-7 7")}
          </div>
          <div class="map-key" hidden><span>Current scan</span><span>SLAM map</span><span>Driven line</span></div>
          <p class="map-status" role="status"></p>`;
  }

  function replayData(recording) {
    return `data-recording="${esc(recording.assetPath)}" data-point-count="${recording.stillPointCount}" data-duration="${recording.duration}" data-frames="${recording.frameCount}"${recording.map ? " data-has-map" : ""}${recording.stream ? " data-has-stream" : ""}${coneOverlay(recording)}`;
  }

  function replayPlayer(recording, inline = false) {
    const poster = recording.poster && !inline;
    return `<section class="replay" aria-label="LiDAR playback">
        ${replayTools()}
        <div class="replay-stage"${poster ? "" : " hidden"}>
          ${poster ? scanPoster(recording) : ""}
          <canvas class="scan replay-canvas" ${replayData(recording)} tabindex="0" role="group" aria-label="3D LiDAR view" aria-describedby="camera-help"></canvas>
          ${replayCameraControls()}
          <p class="scan-status" role="status"></p>
          <span id="camera-help" class="visually-hidden">Arrow keys rotate the view. Shift and arrows pan. Plus and minus zoom. Home resets the view. The car shows AV26’s position and heading.</span>
        </div>
        <div class="scan-controls replay-controls">
          ${playButton("recording")}
          <label class="replay-seek" hidden>
            <span class="visually-hidden">Recording position</span>
            <input type="range" data-replay-seek min="0" max="0" step="1" value="0" />
            <span data-replay-time aria-hidden="true"></span>
          </label>
          <label class="replay-quality" hidden><span>Quality</span>
            <select data-replay-quality aria-describedby="quality-help">
              <option value="stream">Stream</option>
              <option value="original">Original</option>
            </select>
          </label>
          <span class="visually-hidden" id="quality-help">Stream groups returns into 10 cm cells. Original loads every point and uses more data.</span>
          <button type="button" data-replay-fullscreen aria-label="Fullscreen" title="Fullscreen" hidden>
            <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
              <path d="M3 7V3h4m6 0h4v4m0 6v4h-4m-6 0H3v-4"/>
              <path d="M7 3v4H3m14 0h-4V3m0 14v-4h4M3 13h4v4"/>
            </svg>
          </button>
        </div>
        <noscript><p>Enable JavaScript to play the LiDAR recording.</p></noscript>
      </section>`;
  }

  function replayCarousel(allReplays) {
    const fullSkidpad = allReplays.find(({ href }) => href === "lidar-skidpad-full.html");
    const filtered = allReplays.filter((replay) => replay !== fullSkidpad);
    const replays = filtered.length ? filtered : allReplays;
    const arrow = `<svg aria-hidden="true" width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2 9h14m-6-6 6 6-6 6"/>
    </svg>`;
    return `<section class="replay-carousel" id="recordings" data-replay-carousel aria-labelledby="recordings-h" aria-roledescription="carousel">
      <a class="skip" href="#vehicle-control">Skip recordings</a>
      <div class="replay-carousel-bar">
        <h3 id="recordings-h">LiDAR recordings</h3>
        ${replays.length > 1 ? `
          <div class="replay-tabs" aria-label="Choose a recording" role="group" hidden data-replay-tabs>
            ${join(replays, (replay, index) => `<button type="button" data-replay-index="${index}" aria-pressed="${index === 0}">${esc(replay.title)}</button>`)}
          </div>
          <div class="replay-arrows" hidden data-replay-arrows>
            <button type="button" data-replay-step="-1" aria-label="Previous recording">${arrow}</button>
            <button type="button" data-replay-step="1" aria-label="Next recording">${arrow}</button>
          </div>` : ""}
      </div>
      ${replayPlayer(replays[0], true)}
      <div class="replay-cards" aria-live="polite" aria-atomic="true">
        ${join(replays, (replay, index) => `<div class="replay-card" data-replay-card="${esc(replay.id)}" ${replayData(replay)}${index ? " hidden" : ""}>
          <div>
            <h4 data-replay-title>${esc(replay.title)}</h4>
            <span>${recordingDate(replay)} · ${replayLength(replay.duration)}</span>
            <p>${esc(replay.description)}${replay.cones ? " The markers show detected cones." : ""} ${pathGuide(replay)}</p>
          </div>
          <div class="replay-links">
            <a href="${esc(replay.href)}">Open replay</a>
            ${replay.href === "lidar-skidpad.html" && fullSkidpad ? `<a href="${esc(fullSkidpad.href)}">Full four-lap run</a>` : ""}
          </div>
        </div>`)}
      </div>
      <noscript><ul class="replay-links">${join(allReplays, (replay) => `<li><a href="${esc(replay.href)}">${esc(replay.title)}</a></li>`)}</ul></noscript>
    </section>`;
  }

  function replayLength(seconds) {
    const rounded = Math.round(seconds);
    const minutes = Math.floor(rounded / 60);
    return minutes ? `${minutes} min ${rounded % 60} s` : `${rounded} s`;
  }

  // Fill empty [data-slot] elements; slots that already hold markup are left alone.
  root.CNViews = { channels, site };
})(typeof window === "undefined" ? globalThis : window);
