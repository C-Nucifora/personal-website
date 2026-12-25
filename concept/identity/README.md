# Portfolio sources

The portfolio starts with a LiDAR hero, then Selected work, About,
the timeline and Contact. The timeline covers Education, UQ Racing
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
Keep the Blender scenes, CAD, original photos and full-size PNGs outside
the public repository. The build copies WebPs listed in each car's
`details` or in an individual topic's `details`. The EV26 topics follow
the front hub photo, with ride height on the left and tyre temperature
on the right. The paired slick and wet tyre photos use their native
proportions. Keep the template measurements out of the wiring harness
crop. The AV26 section uses WebP copies of the launch cockpit photo and
the C125 setup screen.

## Links

- On the homepage, Skip to content targets `#main`. The LiDAR skip link
  jumps to Selected work at `#work`. The timeline is at `#log`.
- `#<id>` jumps to a featured project. `#website` links to the portfolio
  overview and `#other-projects` to the GitHub link below it.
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

Edit `featured` to choose the order of Selected work. The `uq-racing` entry
uses `racing` directly and links to `uq-racing.html`. The car renders and
the link back to `#uq-racing` use the same entry. AV26's perception section
contains the cone detection work and the LiDAR replays.
The M1 Toolchain preview shares the off-throttle example with
`/work/m1.html`. Its second link goes directly to the repository.
The NFC business card spans the next row. Its two Altium renders in `nfc/`
are lossless WebPs from matching 2120 × 1360 exports. The preview frames
the 85 × 53 mm board, and the images on `/work/nfc-business-card.html`
link to the full exports. The Trackdrive link appears only in builds
that include the replay.
The separate `website` entry adds a short row below the featured projects
and links to the portfolio source.

The M1 and NFC pages use separate templates. When adding another project
type, add its renderer to `projectPage` in `views.js`. Keep team repository
URLs private. The UQ Racing entry uses `recordingsHref` to link to the
LiDAR replays when the build includes them.

## M1 Toolchain

The torque and CI examples in `m1.mjs` share three saved runs of a
synthetic project. The test ends at the torque request and does not model
vehicle motion. No M1 code runs in the browser. Both revision pickers and
the warning setting work without JavaScript. `m1-demos.js` keeps the two
pickers in sync and announces how many checks passed.

To reproduce the comparison, create a project with the group `Root.Demo`
and four `f32` channels named `Pedal Demand`, `Yaw Rate`, `Correction` and
`Torque Request`. Set the channel properties to `Security="Tune"` and
`SelectedTags="Normal"`. Use the three scripts shown on the page as functions
in that group in the order Inputs, Estimate, Request. Trigger each with
`Root.Events.On 100Hz`. Put the scripts in `Scripts/`. For each version,
change only `Demo.Estimate.m1scr`.

Use the tools pinned by the example's `ci.release` in `content.js` and
`m1-eval` 0.6.1. The pin identifies the recorded run and can stay fixed
when new releases ship. Run each command separately from the project
directory. The first four correspond to the default jobs in
[`m1-ci`](https://github.com/C-Nucifora/m1-ci). The last two tools produce
the explanation and the CSV values displayed on the page.

```sh
m1-fmt --check Scripts/*.m1scr
m1-lint Scripts/*.m1scr
m1-typecheck --project Project.m1prj Scripts/*.m1scr
m1-project validate --project Project.m1prj
m1-typecheck --project Project.m1prj --explain "Demo.Torque Request" Scripts/*.m1scr
printf 'mode = "whole-project"\nduration_s = 0.01\n' > off.toml
m1-eval --project "$PWD/Project.m1prj" --scenario off.toml --out trace.csv
```

| Version | Lint | Data flow | Yaw rate | Correction | Torque request |
| --- | --- | --- | --- | --- | --- |
| Original | L012 warning | T080 error | NaN | NaN | NaN |
| Drop check | Pass | T080 error | NaN | NaN | NaN |
| Use check | Pass | Pass | NaN | 0 | 0 |

Format and project validation pass for every version. The type checker
returns 1 for T080. L012 leaves the linter's exit code at zero. Turning
on `fail-on-warning` fails the lint job for Original, dropping the total
from three passing jobs to two. The other two totals stay at three and four.
The CI example applies that policy to the local runs without calling GitHub.

`m1-demos.js` enables the CAN bit switches. To reproduce that example, use
`tests/fixtures/virtual_can` in `m1-eval` 0.6.1. Follow the scenario in
`tests/virtual_can.rs` with a duration of 2.56 seconds. Send a one-byte
message on bus 0, ID `0x123`, every 10 ms starting at zero. Increment the
byte from 0 to 255. The 256 samples in `Root.CAN Demo.Rx Value` match the
page's calculation, `byte * 2 + 1`.

## Update the résumé

Edit the contact details, skills and experience in `content.js`. The UQ Racing
roles come from `experience`. Each car in `racing.renders` has its own
`resume.title` and `resume.bullets` and links to the matching car section.
Set `person.resumeProjects` to the project IDs in the order you want them
to appear. Use `website` for the portfolio itself. Each selected project needs a
`resume.stack` label and a `resume.bullets` list. Set `resume.name` when
the heading needs to stand alone in print. The web résumé and PDF share the same HTML and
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
SWEEP_RECORDING_DIR="$HOME/Downloads/personal-site-lidar" npm run build:site
```

The build copies `manifest.json`, `lidar.bin.br`, `paths.json.gz` and
`decode.mjs` to `dist/recording/`. If `cones.json.gz`
is present, the build checks its timestamps against the cloud manifest and
copies it alongside the other assets. The source export stays outside Git.

The homepage loads one poster for the viewport and theme. Only Play
starts the recording download. Skipping the replay or moving the player
off screen cancels an unfinished transfer. Switching themes repaints the
current frame, even when paused. The simulated scan also starts with a still.

### Explore the AV26 recordings

The carousel at `uq-racing.html#recordings` follows Perception. Each run
opens on one 3D scan with the matching overlays. The build prefers a scan
with blue and yellow cones and a recorded planner path. You can move the
camera before pressing Play. The standalone pages use the same viewer.
Their back links restore the selected run, including Skidpad for the
full four-lap replay.

- Follow keeps the camera behind the car. Orbit lets you drag around it.
  Top looks straight down.
- On a phone, swipe between recordings in Follow or Top. In Orbit,
  drag to rotate, pinch to zoom or move two fingers together to pan.
- With the canvas focused, use the arrow keys to rotate, Shift and the
  arrows to pan, plus or minus to zoom and Home to reset. The buttons
  also support rotation, panning, zoom and reset without dragging.
- SLAM map opens a top view of the entire selected recording, even before
  Play. Grey points show the map, green points show the current scan and
  the purple line traces the driven route. Choose Follow or Orbit for a
  closer view. Switching the map off restores the previous camera.

The build uses each scan's recorded `mapFromLaserRowMajor` transform to
align the points. It stores one point per occupied 20 cm grid cell and
the full sequence of car positions in `recording/runs/<id>/map.bin.br`.
The browser fetches this file the first time you enable the map for that
run. It uses WebGL when available and falls back to Canvas if the browser
blocks, emulates or loses the WebGL context. A recording without a valid
pose for every scan still supports 3D navigation with the map switch hidden.

The build fits a road plane to the returns near the car. It estimates
each cone's base from the surrounding pavement, using other scans of the
same cone or the fitted plane where coverage is sparse. The tyres and
planner paths use the same plane. These heights are estimates. When
successive scans label the same cone at the same map coordinates, the
marker moves smoothly between the two estimated ground positions.

The viewer draws AV26 from a simplified A48 exterior and a WebP texture.
The car and its shadows appear at 85% scale. The scan, cones and route
keep their recorded scale.
Keep the Blender scene, rig, source mesh and CAD out of the site.
`cars/a48-exterior.bin.br` contains two little-endian Uint32 counts for
vertices and indices, followed by 16-byte vertices and Uint16 indices.
Each vertex holds three Int16 coordinates in millimetres, three signed
normal bytes, one ambient light byte, two Uint16 texture coordinates,
a material byte and a padding byte. Both renderers use this buffer.
The heading arrow marks the car while the model loads.

The opening scan uses the original XYZ points. Playback defaults to Stream
for runs with recorded poses. The build groups each scan into 10 cm cells
and writes the occupied cells in one-second files. `stream.json.gz` indexes
the frames. Original reads the full-resolution files in `manifest.json`.
Both options use the same timestamps, recorded poses, paths and detections.
When the same course labels recur throughout a run, the build stores
them once in the Stream index. It verifies the position and colour of
every detection before replacing the per-scan lists.
Between scans the viewer interpolates the car's position and orientation.
Follow and Orbit move with it. The points stay at their measured positions.
The map overview keeps the camera fixed as the car moves along the route.

Drag the timeline before or during playback to load the part containing
that frame. Changing quality keeps the selected frame, camera and map.
While the player is visible and playing, Stream fetches successive parts
and keeps them for seeking or replay. Original buffers the current file
and the next one. Switching runs releases those buffers and cancels
pending transfers.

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
`vercel.json` sets Brotli and gzip response headers for recordings.
Browsers fetch compressed chunks on demand.

The Vercel project `nucifora/personal-website` uses `main` as its production
branch. Each push to `main` triggers a production build. The
`git.deploymentEnabled` rules skip automatic builds for other branches,
including branches with slashes in their names.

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
  project as independent of MoTeC. The diagnostic and CAN examples link to
  specific source revisions.
- The DataAnnotation entry gives the contract start date and omits private
  assignments and clients.
- The EV26 section covers sensor integration and the midyear harness
  rebuild. The AV26 section distinguishes the competition software from
  prototypes and simulator work. Keep team source files, calibration
  details and benchmark data private.
- The 2026 season ended on 10 December. The vehicle dynamics section
  identifies the simulator work that followed competition.
- Only the simulated hero shows a caption. The UQ Racing entry links to the recordings.

## Behaviour and checks

- Responsive from 320 px upward with no horizontal overflow, checked at 320, 390 and 1440 px in headless Chromium.
- Visible focus styles and a skip link on every page.
- With reduced motion, the simulation draws a still, recorded playback starts on Play, and smooth scrolling is off.
- The hero pauses playback offscreen.
