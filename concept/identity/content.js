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
      ["Languages", "C++, Python, Rust, Swift, Lua, TypeScript"],
      ["Embedded", "MoTeC M1, CAN, STM32, UART, CMake, Make"],
      ["Tools and libraries", "Git, GitHub Actions, Neovim, Tree-sitter, SwiftUI"],
    ],
    intro: "I went to school in Cairns and now study electrical engineering and computer science at the University of Queensland in Brisbane.",
    about: "My favourite part of working on the cars is following a signal from a sensor, through the wiring, all the way to the number on the dash. I also like making my own tools. I wrote a Neovim plugin so I could flash an STM32 board without leaving my editor.",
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
        "I integrated sensors on EV26 and worked on perception, vehicle control and simulation for AV26.",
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
      platform: "C++, CUDA, Python, ROS 2 and Open3D",
      credit: "UQ Racing",
      creditUrl: "../uq-racing.html",
      overview: {
        name: "UQ Racing",
        kind: "Formula SAE",
        href: "uq-racing.html",
        cars: true,
        what: "I integrated tyre temperature and ride height sensors on our electric car. On our driverless car, I worked on LiDAR perception, steering control and vehicle dynamics.",
        recordingsHref: "uq-racing.html#recordings",
      },
      status: "Team project",
      what: "Check UQ Racing's cone detector against hand-labelled LiDAR scans.",
      resume: {
        stack: "C++, CUDA, Python, ROS 2, Open3D",
        bullets: [
          "Implemented point filtering, ground removal and cone clustering on the GPU with CUDA.",
          "Built a 3D labelling tool to measure precision, recall and position error on recorded scans.",
          "Scored only the labelled range of each scan to avoid false positives from distant cones.",
        ],
      },
      summary:
        "I worked on AV26's GPU cone detector and built a tool to check it against LiDAR scans I labelled by hand.",
      notes: [
        "The car moves while the LiDAR sweeps across the track. A cone at the start of a scan and one at the end are seen from slightly different positions. I used the timing of each point and the car's motion to correct the scan before labelling it.",
        "I marked cone positions in a 3D view and recorded how far I'd checked. That let me score a partially labelled scan without treating every detection beyond the last area I reviewed as a mistake.",
        "Pairing detections with labels took some care. Minimising the total distance first could lose a valid match when I discarded pairs that were too far apart. I changed the scoring to find as many pairs as possible within tolerance, then pick the combination with the smallest total error.",
      ],
      path: [
        { label: "Label", note: "Mark cone positions in a 3D view of a recorded scan." },
        { label: "Replay", note: "Run the detector on the same recording." },
        { label: "Compare", note: "Measure precision, recall and position error at different distances from the car." },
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
        "Ned Lane and I build open-source tools for M1 Script, the language used to program MoTeC vehicle controllers. I can edit a script in Neovim, feed it sensor readings on my laptop and check when it runs before I connect to the car.",
      filter: {
        title: "How much delay does a filter add?",
        intro: "I ran the same simulated sensor trace through m1-eval three times. A stronger filter smooths out the noise but reacts more slowly to the jump from 0 to 100. The dot marks the first reading of 90 or more.",
        source: at("m1-tools", m1Revision, "tests/acceptance-corpus/Scripts/Sensors.Filter.m1scr"),
        before: "Raw=Raw Level;\nlocal delta=Raw-Filtered;\nFiltered=Filtered+delta*Filter Alpha;",
        script: "Raw = Raw Level;\nlocal delta = Raw - Filtered;\nFiltered = Filtered + delta * Filter Alpha;",
      },
      canSource: at("m1-eval", "4c13e7db93d02d8d05fab45ac3b5c4ec90b08ecd", "tests/virtual_can.rs"),
      timingSource: at("m1-tools", m1Revision, "scripts/eval-golden.sh"),
      editorFix: `${gh}nvim-m1/commit/1bde1c47b0688caaecb355207518871fba2f5bb6`,
      links: [
        ["Neovim plugin", `${gh}nvim-m1`],
        ["VS Code extension", "https://github.com/nedlane/m1-vscode"],
        ["Formatter", `${gh}m1-fmt`],
        ["Type checker", `${gh}m1-typecheck`],
        ["CI checks", `${gh}m1-ci`],
        ["Offline evaluator", `${gh}m1-eval`],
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
      "Lead the software team for the 2027 Formula SAE season.",
      "Integrated IZZE tyre temperature and ride height sensors with MoTeC M1 over CAN.",
      "Compared steering controllers in simulation using the same racing line and target speeds.",
    ],
    summary: "I joined the University of Queensland's Formula SAE team in 2026 to work on the electronics and software in both cars. I'm leading the software team for the 2027 season.",
    renders: [
      {
        id: "e42",
        model: "EV26",
        caption: "Electric · E42",
        alt: "Three-quarter view of the electric car showing its carbon fibre front wing and sidepods.",
        topics: [
          {
            title: "Tyre temperature",
            notes: [
              "I helped connect our IZZE sensors to EV26's CAN bus and wrote the MoTeC M1 code that reads them. The IRTS sensors measure temperature in bands across each front tyre, so we can compare the inside edge, centre and outside edge.",
            ],
          },
          {
            title: "Ride height and steering",
            notes: [
              "The IRRHS sensors measure the distance to the track. I wrote a faster read loop for them so we can follow the car's pitch and roll under braking and through corners. I also brought both steering position signals from the dash into the controller.",
            ],
          },
        ],
      },
      {
        id: "a48",
        model: "AV26",
        caption: "Autonomous · A48",
        alt: "Three-quarter view of the autonomous car with a carbon fibre seat and a purple stripe along the bodywork.",
        topics: [
          {
            title: "Perception",
            notes: [
              "I wrote CUDA code to filter LiDAR points, separate the ground from the rest of the scan and group the remaining points into possible cones.",
              "To check the detector, I built a 3D labelling tool. When I only labelled nearby cones, a correct detection further away could count as a false positive. The tool now saves how far I checked each scan and scores only that area.",
              "On a tight bend, a cone can be close to the car but a long way ahead along the track. I recreated a test course in the simulator and measured where each cone first appeared on the planner's map. The simulator mapped cones earlier on bends than the real car did.",
            ],
          },
          {
            title: "Vehicle control",
            notes: [
              "I combined model predictive contouring control with Stanley steering. The first part predicts how the car will take the next bend. The second corrects for how far the car is off line and where it's pointing.",
              "I wrote the controller in Python, ported it to C++ and tested both against the team's pure pursuit controller in simulation. All three had the same racing line and target speeds. In those runs the C++ port tracked the line more closely than pure pursuit with less steering movement.",
              "One tracking error could also reduce the target speed twice, once for the whole lap and again for that section. I changed the controller to apply the tighter limit.",
            ],
          },
          {
            title: "Vehicle dynamics",
            notes: [
              "A spinning car can have zero forward speed and still be sliding sideways. Our simulator could stop that slide instantly. I changed the model to check the motion of both axles before treating the car as stationary.",
              "The suspension model runs several times between readings from the simulated inertial sensor. Sampling just the last update could make a descent look like a climb. I changed it to average acceleration over the full interval.",
              "I also prototyped a torque vectoring controller. It uses the curvature of the road ahead to calculate how to split torque between the left and right wheels. The prototype reports the split without driving the motors.",
            ],
          },
          {
            title: "From AUX buttons to a D-pad",
            notes: [
              "I rewrote the dash controls to replace the old AUX buttons with a D-pad. We can now scroll to a setting like the torque map, change it with the left and right buttons and press the centre button to confirm.",
              "I wrote the menu logic in MoTeC M1 and generated the layouts for the C125 dash. At first, the dash and controller counted button presses separately. One missed press could leave them a row apart.",
              "The dash already knew which row was on screen, so I had it send that row back to the controller over CAN.",
            ],
          },
        ],
      },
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
