// Public portfolio content. The timeline opens at the latest profile update.

(function () {
  const snapshot = [2026, 12];
  const gh = "https://github.com/C-Nucifora/";
  const at = (repo, commit, path = "README.md") =>
    `${gh}${repo}/blob/${commit}/${path}`;

  const person = {
    name: "Christian Nucifora",
    location: "Brisbane, Australia",
    email: "contact@christiannucifora.com",
    github: "https://github.com/C-Nucifora",
    linkedin: "https://www.linkedin.com/in/christian-nucifora-501432387/",
    headline: ["Electrical engineering student at UQ.", "Software Lead at UQ Racing."],
    resumeProjects: ["lidar-cone-evaluation", "m1"],
    skills: [
      ["Languages", "Rust, Swift, Lua, Python, TypeScript"],
      ["Embedded", "STM32, UART, CMake, Make"],
      ["Tools and libraries", "Git, GitHub Actions, Neovim, Tree-sitter, SwiftUI"],
    ],
    intro: [
      "I'm studying electrical engineering and computer science at the University of Queensland. I lead the software team at UQ Racing and work on the electrical systems of both our Formula SAE cars.",
      "My favourite part is getting the electronics and software working together on the cars, whether there's a driver at the wheel or the car is finding its own way around the track.",
      "I'm also interested in robotics, embedded software, electronics design and building tools for other developers.",
    ],
  };

  // Dates use [year, month]. An open role can have its own
  // confirmation date when only part of the profile has been updated.
  const experience = [
    {
      id: "school",
      kind: "school",
      title: "Student",
      org: "St Augustine's College, Cairns",
      start: [2018, 1],
      end: [2023, 11],
      summary: "Secondary school in Cairns.",
    },
    {
      id: "uq",
      kind: "study",
      title: "Bachelor of Engineering / Bachelor of Computer Science",
      field: "Electrical and Electronics Engineering",
      org: "The University of Queensland",
      start: [2024, 2],
      end: [2029, 7],
      expectedEnd: true,
      summary: "Dual degree in electrical engineering and computer science.",
    },
    {
      id: "st-leos",
      kind: "work",
      title: "IT Assistant",
      org: "St Leo's College, UQ",
      start: [2025, 2],
      end: [2025, 11],
      resume: "Provided first-line and after-hours IT support for college staff and residents.",
      summary:
        "Provided first-line IT support for college staff and residents, including after-hours troubleshooting.",
    },
    {
      id: "uqr",
      kind: "team",
      title: "Electrical and Software Member",
      org: "UQ Racing",
      pageHref: "uq-racing.html",
      start: [2026, 3],
      end: null,
      summary:
        "I work on perception for the autonomous car and electrical systems across both Formula SAE cars.",
    },
    {
      id: "dataannotation",
      kind: "work",
      title: "Software Engineer",
      org: "DataAnnotation",
      start: [2026, 8],
      end: null,
      confirmedThrough: [2026, 8],
      engagement: "remote contract",
      summary: "Remote contract with an AI training platform.",
    },
    {
      id: "uqr-software",
      kind: "team",
      title: "Software Lead",
      org: "UQ Racing",
      pageHref: "uq-racing.html",
      start: [2026, 12],
      end: [2027, 12],
      summary: "I lead the software team alongside my work on perception and electrical systems.",
    },
  ];

  // Public projects link to a README at a specific revision. Team projects
  // can use a start month and local notes without publishing a repository.
  const projects = [
    {
      id: "lidar-cone-evaluation",
      name: "LiDAR cone evaluation",
      started: [2026, 5],
      kind: "UQ Racing",
      platform: "Python, ROS 2 and Open3D",
      credit: "UQ Racing",
      creditUrl: "../uq-racing.html",
      overview: {
        name: "UQ Racing cars",
        kind: "Formula SAE",
        href: "uq-racing.html",
        what: "I work on the electrical systems of both cars and the software that helps the autonomous car find its way between the cones.",
        recordingsHref: "uq-racing.html#recordings",
      },
      status: "Team project",
      what: "Check UQ Racing's cone detector against hand-labelled LiDAR scans.",
      resume: {
        stack: "Python, ROS 2, Open3D",
        bullets: [
          "Built a 3D tool to label cones in LiDAR scans from UQ Racing's autonomous car.",
          "Matched detections to labelled cones to measure precision, recall and position error.",
          "Scored only the area reviewed in each scan to avoid counting unlabelled cones as errors.",
        ],
      },
      summary:
        "I built tools to check which cones UQ Racing's autonomous car missed and how accurately it located the ones it found.",
      notes: [
        "If we only labelled cones near the car, a real cone further away could count as a false positive. I made the tool save the labelled range for each scan and score only that area.",
      ],
      path: [
        { label: "Label", note: "Mark cone positions in a 3D view of a recorded scan." },
        { label: "Replay", note: "Run the detector on the same recording." },
        { label: "Compare", note: "Match detections to labels and measure position error by distance from the car." },
      ],
    },
    {
      id: "m1",
      name: "M1 Toolchain",
      repo: "m1-tools",
      repositoryCreated: "2026-05-31",
      rev: "a8fc3dd",
      source: at("m1-tools", "a8fc3dd83fd09ad1c21f6988637e9d2ad13ecb98"),
      kind: "Language tooling",
      platform: "CLI, language server, editors and CI",
      credit: "Co-developed with Ned Lane",
      creditUrl: "https://github.com/nedlane",
      status: "Independent community project, no MoTeC affiliation",
      what: "Format and check MoTeC M1 Script in the editor and in CI using the same project rules.",
      resume: {
        stack: "Rust, Tree-sitter",
        bullets: [
          "Co-developed a formatter and language server for MoTeC M1 Script with Ned Lane.",
          "Neovim, VS Code and CI use the same Tree-sitter grammar and project rules.",
          "The formatter skips files with syntax errors and checks that a second pass makes no edits.",
        ],
      },
      summary:
        "A community toolchain for M1 Script, the language for MoTeC M1 engine and vehicle controllers. Shared parsing and project analysis feed command-line checks, a language server and editor integrations, so a team's committed rules apply in the editor and in CI.",
      example: {
        before: "local spare=1+2;\nlocal value=3+4;\nvalue=value*2;",
        formatted: "local spare = 1 + 2;\nlocal value = 3 + 4;\nvalue = value * 2;",
        diagnostic: "Example.m1scr:1:7: warning[L012]: local `spare` is never used",
        fixed: "local value = 3 + 4;\nvalue = value * 2;",
        checks: "m1-fmt --check Example.m1scr\nm1-lint --select L012 Example.m1scr",
        ci: "https://github.com/C-Nucifora/m1-ci",
      },
      notes: [
        "One Tree-sitter grammar feeds syntax and diagnostics. Formatting, linting, type checking, documentation and project inspection are separate tools on top of it.",
        "The main repository lists the tools in a vcstool manifest. Developers can use the same release versions as the shared CI workflow.",
        "Offline evaluation is a model, not an ECU emulator. The numeric overlays in the visualiser are experimental and are not calibration evidence.",
      ],
      path: [
        { label: "Tree-sitter grammar", note: "One parse of M1 Script" },
        { label: "Project analysis", note: "Shared m1-tools.toml rules" },
        { label: "Format, lint, type-check", note: "Separate domain tools" },
        { label: "Language server", note: "Editor operations" },
        { label: "Neovim, VS Code and CI", note: "Same rules everywhere" },
      ],
    },
    {
      id: "wavelength",
      name: "Wavelength",
      repo: "wavelength",
      repositoryCreated: "2026-10-16",
      rev: "1e65113",
      source: at("wavelength", "1e651133b0f65336d6336af12cc0a9aab0f58869"),
      kind: "macOS app",
      platform: "macOS 14+, SwiftUI with a local Bun engine",
      status: "Experimental, source builds only",
      what: "Discover music and review a playlist draft before saving it to Apple Music.",
      summary:
        "An experimental macOS app that turns genres, artist seeds and discographies into playlist drafts. Nothing is written to Apple Music until the listener reviews the draft and asks for it.",
      notes: [
        "Genre discovery uses the largely historical Every Noise map with current Apple metadata. Artist discovery uses MusicBrainz and ListenBrainz. Drafts keep their sources and their uncertain matches.",
        "A playlist job saves its write intent and the returned playlist identity. Additions are checked against the playlist's actual contents instead of trusting an HTTP 200, and an ambiguous create is never blindly resent.",
        "The native helper holds the Keychain item and session credentials; the Bun engine on loopback never sees them. Apple does not support this session route and could break it at any time.",
      ],
      path: [
        {
          label: "Genres, artists, discographies",
          note: "Every Noise, MusicBrainz, ListenBrainz",
        },
        { label: "Local Bun engine", note: "Builds a draft with sources" },
        { label: "Listener review", note: "Pick tracks, check storefront" },
        { label: "Playlist job", note: "Write intent saved first" },
        { label: "Apple Music", note: "Contents read back and compared" },
      ],
    },
    {
      id: "islet",
      name: "Islet",
      repo: "islet",
      repositoryCreated: "2026-07-22",
      rev: "608b327",
      source: at("islet", "608b32779cda8026f3a080fcfaf153ee97320d61"),
      kind: "macOS utility",
      platform: "macOS 26 or later",
      credit: "Co-developed with Ned Lane",
      creditUrl: "https://github.com/C-Nucifora/islet/graphs/contributors",
      status: "Active development, build from source",
      what: "Control music, check timers and move files between apps at the top of a MacBook display.",
      resume: {
        stack: "Swift, SwiftUI",
        bullets: [
          "Built Islet with Ned Lane to track command-line Xcode builds at the MacBook notch.",
          "It shows the failing test or source line while the full log stays in the terminal.",
        ],
      },
      summary:
        "A native utility that opens from the top edge of the screen with Now Playing, timers, clipboard history, a file shelf, and battery and port state. A Home view collects events and actions for the current app and session.",
      notes: [
        "Pulse lets local programs report progress, such as a command-line Xcode build, by sending bounded JSON. Islet owns presentation, expiry and allowed actions; providers get explicit permissions, not the run of the app.",
        "Setup asks for each permission where the activity that needs it is enabled. Calendar and Reminders data stay on the Mac, and clipboard history drops concealed and likely-credential content.",
      ],
      path: [
        { label: "Pointer reaches top edge", note: "Or click to pin" },
        { label: "Activity area", note: "Media, timers, clipboard, shelf" },
        { label: "Home view", note: "Events and actions for this session" },
        { label: "Pulse providers", note: "Bounded JSON from local tools" },
      ],
    },
    {
      id: "mozaproxy",
      name: "mozaproxy",
      repo: "mozaproxy",
      repositoryCreated: "2026-10-16",
      rev: "57e0e7e",
      source: at("mozaproxy", "57e0e7ea6966b31f36b22f6be6e2e157fe23ebd9"),
      kind: "Linux desktop app",
      platform: "Python and Qt 6, evdev and uinput",
      status: "Hardware and game validation in progress",
      what: "A Linux control panel for MOZA racing wheels.",
      summary:
        "Live input monitoring and settings for MOZA wheel bases on Linux, plus an optional virtual-wheel relay for games. Reading the device, applying settings and starting the relay are separate steps, so opening the app never quietly changes the wheel.",
      notes: [
        "I can save a different wheel profile for each game. By default I choose when to apply it. The app reads the settings back from the wheel to check the change.",
        "The relay creates a uinput wheel and forwards the force-feedback parameters a game actually sends. It does not invent road feel. Custom sampled waveforms are excluded because they point into the sending process's memory.",
        "The compatibility notes record attended tests for Forza Horizon 5 and JDM under specific setups. That is not a promise for every firmware, wheel or Proton version.",
      ],
      path: [
        { label: "MOZA base", note: "Steering, pedals, paddles" },
        { label: "Live monitor", note: "Read-only evdev input" },
        { label: "Settings", note: "Apply, then read back" },
        { label: "Optional relay", note: "uinput virtual wheel" },
        { label: "Game", note: "Force feedback passed through" },
      ],
    },
    {
      id: "nvim-stm32",
      name: "nvim-stm32",
      repo: "nvim-stm32",
      repositoryCreated: "2026-09-04",
      rev: "83565c5",
      source: at("nvim-stm32", "83565c54decb4e10611fc2081939aa0f3217becd"),
      kind: "Neovim plugin",
      platform: "Neovim 0.11+, CMake or Make",
      status: "Needs a physical-board acceptance run",
      what: "Build, flash and monitor STM32 firmware from Neovim.",
      resume: {
        stack: "Lua, CMake, STM32",
        bullets: [
          "Wrote a Neovim plugin to build and flash STM32 firmware and monitor UART output.",
          "Used CubeMX settings, linker scripts and compiler flags to identify the target microcontroller.",
          "Added checks for stale firmware, mismatched targets and overlapping erase sectors.",
        ],
      },
      summary:
        "Finds the nearest STM32 project from the open file, keeps build output tied to the selected configuration, and puts inspection, programming and UART monitoring in the editor.",
      notes: [
        ":STM32Plan flash shows the target, probe, image layout, tool and exact arguments before anything touches the board. Programming checks target identity and that the image is fresh.",
        "The plugin checks the flash size on STM32F401 boards. A supported move to a larger device needs one-time confirmation. It blocks the reverse mismatch.",
        "Multi-image flashes reject overlapping erase sectors. Closing the UART monitor ends only the session it started.",
        "Fake programmer executables test the process handling. They cannot prove USB reliability or what ended up in flash, so the release still waits on a run against a NUCLEO-F429ZI.",
      ],
      code: ":STM32Info\n:STM32Plan flash\n:checkhealth nvim-stm32",
      path: [
        { label: "Current buffer", note: "Walk up to the Git root" },
        { label: "Target evidence", note: "CubeMX, linker script, defines" },
        { label: "Build configuration", note: "Kept per project and image" },
        { label: "Flash plan", note: "Shown before it runs" },
        { label: "Board and UART", note: "Identity and freshness checked" },
      ],
    },
    {
      id: "mountd",
      name: "mountd",
      repo: "mountd",
      repositoryCreated: "2026-07-29",
      rev: "5646312",
      source: at("mountd", "56463123b18f6d873ff640c69080ceac05c4224c"),
      kind: "macOS daemon",
      platform: "Rust, Swift, AppKit, NFS and SMB",
      status: "Available from source",
      what: "Mount network drives on macOS when the file server is reachable.",
      summary:
        "A per-user mount manager for shares that are not always reachable. It waits for the right network and a successful file-service probe before mounting, then keeps checking the mount is healthy.",
      notes: [
        "Each mount has conditions and an ordered list of endpoints, so a LAN address can win over Tailscale. A network change triggers a fresh pass; it does not prove the share is ready.",
        "The menu bar app shows the state of each drive. For more detail, mountctl explain reports which conditions passed and which server responded.",
      ],
      code: "mountctl status\nmountctl explain nas-media",
      path: [
        { label: "Network event", note: "Or wake from sleep" },
        { label: "Conditions", note: "Network, dependencies" },
        { label: "Service probe", note: "TCP 445 or 2049" },
        { label: "Mount", note: "Best surviving endpoint" },
      ],
    },
    {
      id: "reconcile",
      name: "Reconcile",
      repo: "reconcile-app",
      repositoryCreated: "2026-10-16",
      rev: "13fece9",
      source: at("reconcile-app", "13fece900d952963f0390296d704b86206b70e34"),
      kind: "Web app",
      platform: "Browser only, no accounts",
      status: "Data stays in the browser",
      what: "Shared expenses into balances and a settlement plan.",
      summary:
        "Split costs equally, by amount, percentage, shares or item by item. The engine works in integer cents and produces a repeatable list of transfers.",
      notes: [
        "Settlement matches the largest debt with the largest credit, breaking ties by identifier. The plan is predictable, though the greedy method doesn't guarantee the fewest transfers.",
      ],
      path: [
        { label: "Expenses", note: "Equal, exact, percent, items" },
        { label: "Integer cents", note: "Deterministic rounding" },
        { label: "Balances", note: "Net position per person" },
        { label: "Transfers", note: "Greedy, repeatable" },
      ],
    },
    {
      id: "ci-runner-console",
      name: "CI Runner Console",
      repo: "ci-runner-console",
      repositoryCreated: "2026-08-15",
      rev: "4ac5c0d",
      source: at(
        "ci-runner-console",
        "4ac5c0ded3cd1f3e191ece5574ea6c23afa7f207",
      ),
      kind: "Infrastructure",
      platform: "Node, GitHub API, restricted SSH",
      status: "Self-hosted",
      what: "Self-hosted GitHub Actions runners, reconciled against systemd.",
      summary:
        "Compares what GitHub thinks is registered with what systemd is actually running on the runner VM, and names every disagreement instead of guessing.",
      notes: [
        "Each runner gets its own GitHub registration, service account and systemd unit on the same virtual machine. The console shows existing runners it didn't create as read-only.",
      ],
      path: [
        { label: "GitHub registrations", note: "One account of the runners" },
        { label: "systemd units", note: "The other account" },
        { label: "Reconcile", note: "Disagreements named" },
        { label: "Forced SSH command", note: "Allowlisted actions" },
      ],
    },
    {
      id: "artifact-platform",
      name: "Artifact Platform",
      repo: "artifact-platform",
      repositoryCreated: "2026-07-23",
      rev: "defe312",
      source: at(
        "artifact-platform",
        "defe312919ef574f2ad9d1e1605ab409dd5400c0",
      ),
      kind: "Infrastructure",
      platform: "Caddy, Python, Tailscale",
      status: "Self-hosted",
      what: "A catalog of small HTML tools spread across my devices.",
      summary:
        "Drop a directory with an index.html and it is served. A discovery service reads the other nodes' manifests over Tailscale SSH and assembles one catalog.",
      notes: [
        "Publishing and administration are separate: Funnel can publish the catalog, while admin routes need an optional OIDC overlay.",
      ],
      path: [
        { label: "A directory", note: "index.html and metadata" },
        { label: "Caddy", note: "Served immediately" },
        { label: "Discovery", note: "Manifests over Tailscale SSH" },
        { label: "One catalog", note: "Written atomically" },
      ],
    },
    {
      id: "gphotos",
      name: "Album downloader",
      repo: "gphotos-album-downloader",
      repositoryCreated: "2026-06-23",
      rev: "4a4e747",
      source: at(
        "gphotos-album-downloader",
        "4a4e7471a05e34059205a691b3b6fc4f8db753e4",
      ),
      kind: "Command line",
      platform: "Python, web API and Playwright",
      status: "Depends on undocumented behaviour",
      what: "Resumable downloads of large shared Google Photos albums.",
      summary:
        "Tracks every item through enumeration, download and retry, with a browser fallback for when the undocumented API changes. Likely preview copies are flagged rather than counted as done.",
      notes: [
        "Saving shared items uses the account's storage. Cleanup is skipped wherever ownership is unclear, and the API backend never empties Trash.",
      ],
      path: [
        { label: "Shared album", note: "API or browser enumeration" },
        { label: "Manifest", note: "Per-item progress" },
        { label: "Download", note: "Resumes after failure" },
        { label: "Fidelity check", note: "Flags preview copies" },
      ],
    },
  ];

  // The homepage shows these projects in order. Other project notes keep their URLs.
  const featured = ["lidar-cone-evaluation", "m1"];

  const scan = {
    simulated:
      "Simulated LiDAR sweep of a cone track, generated in the browser. Not UQ Racing data.",
    recorded: "Recorded LiDAR and planner paths. Path alignment is approximate.",
    withCones: "Recorded LiDAR, cones and planner paths. Alignment is approximate.",
    reprocessed: "We reran the cone detector on this LiDAR recording. The lines show the planned paths. Alignment is approximate.",
  };

  const racing = {
    resume: [
      "Lead the software team and work on perception for the autonomous car.",
      "Contribute to electrical systems for both the autonomous and electric cars.",
    ],
    summary: "UQ Racing is the University of Queensland's Formula SAE team. I lead the software team and work on the electrical systems in both cars.",
    electric: "A driver races the electric car around a course marked by cones. I work on the electronics that connect the driver's controls and the car's sensors to its control systems.",
    autonomous: "Our autonomous car uses LiDAR to find the cones and plan a path between them. I label cones in recorded scans by hand, then check which ones our software missed and how accurately it placed the rest.",
    cars: "https://www.uqracing.com/cars",
  };

  // Add, reorder or rename groups here. Experience retains its original kinds
  // for the other layouts.
  const groups = [
    {
      id: "education",
      label: "Education",
      color: "#1f5fd6",
      kinds: ["school", "study"],
    },
    { id: "team", label: "UQRacing", color: "#7a5cc2", kinds: ["team"] },
    { id: "work", label: "Employment", color: "#0e9f75", kinds: ["work"] },
    { id: "projects", label: "Projects", color: "#e5452f", kinds: [] },
  ];
  const events = [
    ...experience.map((event) => ({
      ...event,
      group: groups.find((group) => group.kinds.includes(event.kind)).id,
      label: event.kind === "team" ? event.title : event.org,
      confirmedThrough: event.confirmedThrough ?? snapshot,
    })),
    ...projects
      .filter((project) => project.repositoryCreated || project.started)
      .map((project) => ({
        id: project.id,
        group: "projects",
        title: project.name,
        start: project.started ?? project.repositoryCreated.split("-").slice(0, 2).map(Number),
        summary: project.what,
        projectId: project.id,
        source: project.started
          ? { label: "Project started", url: `work/${project.id}.html` }
          : { label: "GitHub repository created", url: gh + project.repo },
      })),
  ];

  window.CN = {
    person,
    experience,
    projects,
    featured,
    scan,
    racing,
    timeline: { groups, events },
    snapshot,
  };
})();
