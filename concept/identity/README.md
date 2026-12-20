# Portfolio sources

The portfolio starts with a LiDAR hero, then Selected work, About,
the timeline and Contact. The timeline covers Education, UQRacing
and Employment. The UQ Racing page introduces both cars and includes a
recording carousel when replays are available.

## Build

```sh
npm run build:site
```

The build writes the portfolio and project pages to `dist/`. Its static pages
and links work without JavaScript. The timeline and recording controls use
JavaScript. Serve recorded playback over HTTP with the headers below.

`site.html` and `site.css` hold the homepage and portfolio styles.
`content.js` supplies the portfolio copy and data. `views.js` renders the
pages. `hero.css` styles the LiDAR hero, and `channels.js` and `channels.css`
hold the timeline interactions and styles.

The UQ Racing page pairs EV26 and AV26. The AV26 livery is a reconstruction
based on team photos and decals. Export each transparent 3:2 render to
`cars/` as WebP at 640, 1280 and 1920 pixels wide. Keep the tyres on the same
baseline. Each entry in `racing.renders` in `content.js` supplies the image,
caption and engineering topics for one car. The model names link to
`#ev26` and `#av26`. Only the car previews appear on the homepage.
Keep the Blender scenes, CAD, photos and full-size PNGs outside the public
repository.

## Links

- The skip link moves focus to `#work`. The timeline remains at `#log`.
- `#<id>` jumps to a featured project. `#other-projects` points to the GitHub
  link below Selected work.
- Each entry in `projects` generates a page at `/work/<id>.html`. Remove the
  entry to retire its URL. Editing `featured` only changes the homepage.
- `#YYYY-MM` sets the timeline month. Moving the cursor updates the link without
  adding a history entry. The range input takes arrow keys, Page Up and Down,
  Home and End. You can also tap or drag the chart.
- The interactive timeline starts in the year Christian started university.
  Open Options for earlier history, zoom, panning, compact mode and channel
  filters. All years includes school. Since 2024 restores the initial span.
  While Options is open, drag the overview or scroll sideways to pan.
  Shift-scroll pans and Alt-scroll zooms around the pointer. Escape closes
  Channels first, then Options. The static page shows the full history.

## Edit the timeline and featured projects

In `content.js`, `groups` sets the timeline's order, names, colours
and experience categories. A group's `pageHref` links its heading to the
organisation's page once for all its roles.

Add entries to `experience` with an ID, a `kind` listed in one of the groups,
a title, an organisation (`org`), a summary and `start: [year, month]`.
Use `end: [year, month]` for an inclusive end and `end: null` for an open
role. Omitting `end` marks a one-month milestone. Overlapping entries use
separate tracks inside their group.

About uses a 320 × 320 crop of Christian's original photo with E42.
Keep the camera file outside the repository and strip metadata from `christian.jpg`.

Edit `featured` to choose the projects in Selected work. A project's optional
`overview` sets its homepage name, kind, description (`what`) and link
(`href`). The UQ Racing entry links to the cars while the résumé describes
the LiDAR project. Set `overview.cars` to reuse the two car renders.
The M1 Toolchain preview shares the interactive filter chart with
`/work/m1.html`. Its second link goes directly to the repository.

For team work, omit `repo`, `source` and `rev` to link to local notes without
publishing an internal URL. Set `recordingsHref` to link to the LiDAR replays
when the build includes recordings.

## M1 Toolchain

`m1.mjs` builds the chart from three runs of the public
[`Sensors.Filter` script](https://github.com/C-Nucifora/m1-tools/blob/a8fc3dd83fd09ad1c21f6988637e9d2ad13ecb98/tests/acceptance-corpus/Scripts/Sensors.Filter.m1scr).
The filter, formatter, type checker and timing examples use saved results.
Their controls work without JavaScript. `m1-demos.js` also announces changes to
the type check and enables the CAN bit switches. The site never runs M1 Script
in the browser.

To regenerate the traces, use `m1-eval` 0.6.1 with `Project.m1prj` and
`parameters.m1cfg` from `tests/acceptance-corpus` in `m1-tools` at `a8fc3dd`.
Run a whole-project scenario for 2.02 seconds with `Root.Sensors.Filtered`
initialised to zero. Set `Root.Sensors.Raw Level` to the `raw` series in
`m1.mjs`, starting at zero seconds and stepping by 20 ms. Run once for
each constant `Root.Sensors.Filter Alpha` value (0.5, 0.2 and 0.1).

Read `Root.Sensors.Filtered` at the `base_tick` of each `Root.Sensors.Filter`
entry in `schedule_executions`. Round each of the 101 readings to two decimal
places. The chart measures the time from the input step at 0.2 s to the first
reading of at least 90.

To reproduce the other examples, use the same public project unless noted.

- Run `m1-fmt` 0.18.3 on `filter.before` from `content.js`. Check the original
  and formatted snippets as `Scripts/Sensors.Filter.m1scr` with
  `m1-typecheck` 0.52.1. Replacing `Filter Alpha` with `FilterAlpha` produces
  T001 (unresolved reference) and T094 (unused parameter) in both.
- Use `whole-project.scenario.toml` for the separate one-second timing run.
  The filter runs 50 times. In copies of the log, remove its execution at
  base tick 40, then duplicate its execution at tick 42 in the second copy.
  Leave the channel samples unchanged. Both edited logs fail the comparison
  in `scripts/eval-golden.sh` even though the second contains 50 calls.
- For CAN, use `tests/fixtures/virtual_can` in `m1-eval` 0.6.1. Follow the
  scenario in `tests/virtual_can.rs` with a duration of 2.56 seconds. Send
  a one-byte message on bus 0, ID `0x123`, every 10 ms starting at zero.
  Increment the byte from 0 to 255. The 256 samples in
  `Root.CAN Demo.Rx Value` match the page's calculation, `byte * 2 + 1`.

## Update the résumé

Edit the contact details, skills and experience in `content.js`. Set
`person.resumeProjects` to the project IDs in the order you want them to
appear. Each selected project needs a `resume.stack` label and a
`resume.bullets` list. The web résumé and PDF share the same HTML and
`resume.css`. The PDF keeps email and public web links. Site-relative links
appear as plain text in the PDF.

The layout adapts [Jake Gutierrez’s résumé](https://github.com/jakegut/resume)
for A4. The résumé uses [IBM Plex Sans](https://www.ibm.com/design/language/typography/typeface/).
The regular, italic, semibold and bold Latin WOFF2 files come from
`@fontsource/ibm-plex-sans` 5.3.1. See [the template and font licences](resume-licenses.txt).

Use Node.js 24 and the repository's Playwright version to refresh the PDF.

```sh
npm ci
npx playwright install chromium --only-shell
npm run build:resume
```

Check the A4 layout and links in `concept/identity/resume.pdf` before
committing it with the source changes. Regular builds copy the reviewed
PDF to `dist/resume.pdf`. Serve it as `application/pdf` and the site icon
as `image/svg+xml`.

## Build the hero with the recorded scan

Point the build at the verified recording bundle.

```sh
SWEEP_RECORDING_DIR=/home/christian/Downloads/personal-site-lidar npm run build:site
```

The build copies `manifest.json`, `lidar.bin.br`, `paths.json.gz` and
`decode.mjs` to `dist/recording/`. If `cones.json.gz`
is present, the build checks its timestamps against the cloud manifest and
copies it alongside the other assets. The source export stays outside Git.

The homepage loads one poster for the viewport and theme. Only Play
starts the recording download. Skipping the replay or moving the player
off screen cancels an unfinished transfer. Switching themes repaints the
current frame, even when paused. The simulated scan also starts with a still.

The UQ Racing page
(`uq-racing.html#recordings`) features an inline carousel that draws a
recorded scan for the selected run in the active theme. Standalone replay
pages also show the themed still before Play. The build
prefers a scan with visible blue and yellow cones and a recorded planner path
and exports its still and matching overlays. These players fetch the full
recording on Play. Controls sit over the lower right of the scan on desktop
and below it on narrow screens, with a seek slider and fullscreen where supported.

All players stream the original XYZ points and draw at the recorded timestamps.
The first cloud loads alongside the overlays. Playback starts when the measured
transfer rate for both bytes and complete frames suggests the rest of the part
can arrive in time. A paused seek needs only the requested frame. For runs
split across files, the player keeps the current part and preloads the next one.
Switching runs discards both and cancels any pending requests.

Without `SWEEP_RECORDING_DIR`, the hero builds the simulation and omits the recordings.

Serve the recorded build over HTTP. Set these headers on the compressed
assets, relative to the site root, so the browser handles decompression:

| Asset | Content-Type | Content-Encoding |
| --- | --- | --- |
| `recording/**/*.bin.br` | `application/octet-stream` | `br` |
| `recording/**/*.json.gz` | `application/json` | `gzip` |

The cone overlay also works when served as a plain gzip file.
For browsers that omit Brotli from `Accept-Encoding`, the preview server can
transcode a cloud response to gzip, or mark a decoded response with
`Content-Encoding: identity`. Vary the response on `Accept-Encoding`.

Serve `.mjs` as `text/javascript`. Use an HTTP server to preview the whole site locally.

The build calculates the download size for each bundle. Timed playback
follows the original timestamps, pauses off screen and draws each frame in
order. Each scan's inverse `mapFromLaserRowMajor` transform brings the
recorded planner paths into the sensor frame. Path alignment is approximate.

The November trackdrive excerpt uses consecutive scans with per-point
motion correction to the middle of each sweep. The cone detector ran offline
on those same scans. Capture the landscape and portrait WebPs in both
themes from the first frame with its final overlays.

Include `cones-observed.json.gz` with the same frame and timestamp schema
to use the exact LiDAR-frame detector marker positions. A recorded map
colour transfers only for a unique one-to-one match within 0.25 m in XY on
the same scan. Other measured markers render grey. Map-only positions are
omitted from runs with measured markers.

### Add a recording

Put each verified export in `$SWEEP_RECORDING_DIR/runs/<id>/`. Add an entry
to `$SWEEP_RECORDING_DIR/runs.json`, an array of objects with an `id`,
`title` and `description`. The build adds a slide to the UQ Racing carousel
and a standalone page at `lidar-<id>.html`.

Each run uses the same `manifest.json` format and shared decoder. For
segmented exports, replace the manifest's `data` field with `chunks`, an
ordered list of `.bin.br` filenames. Each frame has a zero-based `chunk`
index and a byte offset within that chunk. The player fetches the segment
needed for the current position and preloads its successor. Include
`paths.json.gz` and `cones.json.gz` when the recording supports them.
All data stays outside Git.

### Vercel

`npm run build:vercel` writes the portfolio to `dist/` at the domain root.
Vercel passes `--require-recordings` so a hosted build fails if the recording
source, run catalog, or any of Trackdrive, Skidpad and EBS is missing.
It checks planner-path data and stream-checks each LiDAR file against its
frame index before writing the site.
`vercel.json` sets Brotli and gzip response headers for recordings and
disables automatic Git deployments until launch. Browsers fetch compressed
chunks on demand.

For a Vercel deployment with recordings, upload the derived replay files to
a private Blob store under a versioned prefix, keeping their directory
structure. Include the homepage `manifest.json`, `lidar.bin.br` and
`decode.mjs`, the `runs.json` catalog, and each listed run's manifest, chunks
and available path and cone overlays. An optional `recording-poster.webp`
at the bundle root provides the hero's still. Add an optional
`recording-poster-portrait.webp` for tall viewports. Include
`recording-poster-light.webp` and `recording-poster-portrait-light.webp`
to match the light canvas palette. Older bundles use a CSS filter on the
dark poster until playback starts. The catalog entry
`skidpad-full` adds a linked full run alongside the short Skidpad carousel
clip. Exclude original MCAP bags
and logs.

Set `SWEEP_RECORDING_BLOB_PREFIX` to the release prefix and
`SWEEP_RECORDING_BLOB_TOKEN` to the private store's token in the
deployment environment. The build streams the assets into a temporary
directory, validates them and includes the replays in the static output.
Recording URLs use the same access settings as the site. Without a
recording source a local build displays the simulation.

Use `SWEEP_RECORDING_DIR` with `npm run build:vercel -- --require-recordings`
for a local check before uploading. CI exercises that build with a small
synthetic bundle.

## Type scales

The portfolio uses [Barlow by Jeremy Tribby](https://tribby.com/fonts/barlow/) across
the navigation, caption, timeline, Work and project pages. Regular and semibold
use the standard width. The hero name uses Barlow Condensed ExtraBold. Code uses
the system monospace. The three Latin WOFF2 files come from Google Fonts and
are served locally with the SIL Open Font License.

## Content and claims

`content.js` uses the August 2026 LinkedIn history and the December 2026
profile update. Christian joined UQ Racing as an Electrical and Software
Member in March 2026. His Software Lead term runs from December 2026
through December 2027. The degree and the member track share
`expectedGraduation`. The membership's `timelineEnd` sets the last month
shown on the chart. Its open `end` keeps the role current in both the
timeline details and the résumé.

The timeline opens at `snapshot`. All active tracks switch from solid fill
to hatching at that marker, even when you select another month.
If `confirmedThrough` predates `snapshot`, the readout and résumé show
only the start date for an open role.

- The M1 Toolchain page credits Ned Lane as co-developer and describes the
  project as independent of MoTeC.
- The DataAnnotation entry gives the contract start date and omits private
  assignments and clients.
- Project notes link to the source revision where available. The LiDAR
  evaluation entry covers motion correction, labelling and scoring. The
  UQ Racing page distinguishes steering trials in simulation and an advisory
  torque vectoring prototype from work on the cars. Keep team source files,
  calibration details and benchmark data private.
- Only the simulated hero shows a caption. The UQ Racing entry links to the recordings.
- `personal-website` (the rack itself) and the reserved hardware placeholder are left out on purpose.

## Behaviour and checks

- Responsive from 320 px upward with no horizontal overflow, checked at 320, 390 and 1440 px in headless Chromium.
- Visible focus styles and a skip link on every page.
- With reduced motion, the simulation draws a still, recorded playback starts on Play, and smooth scrolling is off.
- The hero pauses playback offscreen.
