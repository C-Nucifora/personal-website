// Public portfolio content. The timeline opens at the latest profile update.

(function () {
  const snapshot = [2026, 12];
  const universityStart = [2024, 2];
  const expectedGraduation = [2029, 7];
  const gh = "https://github.com/C-Nucifora/";
  const at = (repo, commit, path = "README.md") =>
    `${gh}${repo}/blob/${commit}/${path}`;
  const m1Revision = "a8fc3dd83fd09ad1c21f6988637e9d2ad13ecb98";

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
      "I went to school in Cairns and now study electrical engineering and computer science at the University of Queensland in Brisbane.",
      "My favourite part of working on the cars is following a signal from a sensor, through the wiring, all the way to the number on the dash. I also like making my own tools. I wrote a Neovim plugin so I could flash an STM32 board without leaving my editor.",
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
      start: universityStart,
      end: expectedGraduation,
      expectedEnd: true,
      summary: "Electrical and electronics engineering with computer science.",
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
      start: [2026, 3],
      end: null,
      timelineEnd: expectedGraduation,
      summary:
        "I integrated sensors over CAN and built tools to test the driverless car's cone detector.",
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
      start: [2026, 12],
      end: [2027, 12],
      summary: "I lead UQ Racing's software team for the 2027 season.",
    },
  ];

  // Each entry publishes a page at /work/<id>.html.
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
        name: "UQ Racing",
        kind: "Formula SAE",
        href: "uq-racing.html",
        cars: true,
        what: "I integrated tyre temperature and ride height sensors on our electric car. On our driverless car, I built tools to check which cones the software misses.",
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
      kind: "Language tooling",
      what: "Ned Lane and I built tools to test MoTeC scripts without a car. Try changing the filter strength to see how it affects the response time of a simulated sensor.",
      resume: {
        stack: "Rust, Tree-sitter",
        bullets: [
          "Co-developed a formatter and language server for MoTeC M1 Script with Ned Lane.",
          "Neovim, VS Code and CI use the same Tree-sitter grammar and project rules.",
          "The formatter skips files with syntax errors and checks that a second pass makes no edits.",
        ],
      },
      summary:
        "Ned Lane and I build open-source tools for M1 Script, the language used to program MoTeC’s engine and vehicle controllers. We can write a script in Neovim or VS Code and test it without connecting to a car.",
      filter: {
        title: "How much delay does a filter add?",
        intro: "I fed the same simulated sensor readings into m1-eval at three filter settings. A stronger filter smooths out more noise but responds more slowly. The dot marks when the output first reaches 90% of the jump.",
        source: at("m1-tools", m1Revision, "tests/acceptance-corpus/Scripts/Sensors.Filter.m1scr"),
        before: "Raw=Raw Level;\nlocal delta=Raw-Filtered;\nFiltered=Filtered+delta*Filter Alpha;",
        script: "Raw = Raw Level;\nlocal delta = Raw - Filtered;\nFiltered = Filtered + delta * Filter Alpha;",
      },
      links: [
        ["Neovim plugin", `${gh}nvim-m1`],
        ["VS Code extension", "https://github.com/nedlane/m1-vscode"],
        ["Formatter", `${gh}m1-fmt`],
        ["Pull request checks", `${gh}m1-ci`],
        ["Offline evaluator", `${gh}m1-eval`],
        ["Timing check", at("m1-tools", m1Revision, "scripts/eval-golden.sh")],
      ],
    },
  ];

  // The homepage shows these projects in order.
  const featured = ["lidar-cone-evaluation", "m1"];

  const scan = {
    simulated:
      "Simulated LiDAR sweep of a cone track, generated in the browser. Not UQ Racing data.",
  };

  const racing = {
    resume: [
      "Lead the software team and work on perception for the autonomous car.",
      "Contribute to electrical systems for both the autonomous and electric cars.",
    ],
    summary: "UQ Racing is the University of Queensland's Formula SAE team. I lead the software team and work on the electrical systems in both cars.",
    renders: [
      {
        id: "e42",
        model: "EV26",
        caption: "Electric · E42",
        alt: "Three-quarter view of the electric car showing its carbon fibre front wing and sidepods.",
      },
      {
        id: "a48",
        model: "AV26",
        caption: "Autonomous · A48",
        alt: "Three-quarter view of the autonomous car with a carbon fibre seat and a purple stripe along the bodywork.",
      },
    ],
    // Placeholder paragraphs for the cars and my involvement with the team.
    body: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat.",
      "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.",
    ],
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
    { id: "team", label: "UQRacing", color: "#7a5cc2", kinds: ["team"], pageHref: "uq-racing.html" },
    { id: "work", label: "Employment", color: "#0e9f75", kinds: ["work"] },
  ];
  const events = experience.map(({ timelineEnd, ...event }) => ({
    ...event,
    ...(timelineEnd ? { end: timelineEnd, expectedEnd: true } : {}),
    group: groups.find((group) => group.kinds.includes(event.kind)).id,
    label: event.kind === "team" ? event.title : event.org,
  }));

  window.CN = {
    person,
    experience,
    projects,
    featured,
    scan,
    racing,
    timeline: { groups, events, startYear: universityStart[0] },
    snapshot,
  };
})();
