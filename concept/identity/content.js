// Public portfolio content. The timeline opens at the latest profile update.

(function () {
  const snapshot = [2026, 12];
  const universityStart = [2024, 2];
  const expectedGraduation = [2029, 7];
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
      ["Languages", "C++, Python, Rust, Swift, Lua, TypeScript"],
      ["Embedded", "MoTeC M1, CAN, STM32, UART, CMake, Make"],
      ["Tools and libraries", "Git, GitHub Actions, Neovim, Tree-sitter, SwiftUI"],
    ],
    intro: "I study electrical engineering and computer science at the University of Queensland in Brisbane.",
    about: "My favourite part of UQ Racing is integrating electronics and software, then seeing them work together on the car. I also enjoy making my own tools and developing my own projects.",
  };

  // Dates use [year, month]. An open role can have its own
  // confirmation date when only part of the profile has been updated.
  const experience = [
    {
      id: "school",
      kind: "school",
      title: "Secondary school",
      org: "St Augustine's College",
      start: [2018, 1],
      end: [2023, 11],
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
        "I wrote the MoTeC M1 code that reads tyre temperature and ride height on EV26. I also worked on AV26's perception stack, MoTeC state machine and vehicle control software.",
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
      what: "Ned Lane and I built tools to test MoTeC scripts on a laptop. In this example the driver is off the throttle and a sensor returns NaN (not a number). Which version keeps the torque request at zero?",
      resume: {
        stack: "Rust, Tree-sitter",
        bullets: [
          "Co-developed a formatter and language server for MoTeC M1 Script with Ned Lane.",
          "Neovim, VS Code and CI use the same Tree-sitter grammar and project rules.",
          "The formatter skips files with syntax errors and checks that a second pass makes no edits.",
        ],
      },
      summary:
        "Ned Lane and I build open-source tools for M1 Script, the language we use to program MoTeC vehicle controllers. I can check a change in my editor and test it with simulated sensor readings on my laptop.",
      offThrottle: {
        title: "Torque with the pedal released",
        intro: "An unplugged sensor once sent a NaN (not a number) through our torque vectoring code. The car requested torque even though the driver was off the throttle.",
        lint: at("m1-lint", "f8295387ce238246709cf95bad4f2f4d91c6f37e", "src/rules/l012_unused_local.rs"),
        flow: at("m1-typecheck", "11d2adf741c573840549ddc37b68c3c1c40dfe98", "src/invalid_value.rs"),
      },
      canSource: at("m1-eval", "4c13e7db93d02d8d05fab45ac3b5c4ec90b08ecd", "tests/virtual_can.rs"),
      editorFix: `${gh}nvim-m1/commit/1bde1c47b0688caaecb355207518871fba2f5bb6`,
      links: [
        ["Neovim plugin", `${gh}nvim-m1`],
        ["VS Code extension", "https://github.com/nedlane/m1-vscode"],
        ["Formatter", `${gh}m1-fmt`],
        ["Linter", `${gh}m1-lint`],
        ["Type checker", `${gh}m1-typecheck`],
        ["CI checks", `${gh}m1-ci`],
        ["Offline evaluator", `${gh}m1-eval`],
      ],
    },
    {
      id: "nfc-business-card",
      name: "NFC business card",
      repo: "nfc-business-card",
      kind: "Two-layer PCB · 85 × 53 mm · Altium renders",
      what: "I designed a business card to open this site with a tap. The artwork on the front comes from a LiDAR scan during a Trackdrive run.",
      summary: "I designed this two-layer circuit board to open this site with a tap using NFC. It measures that of a typical credit card, and harvests power from devices it interacts with.",
      board: {
        faces: [
          {
            image: "nfc/front.webp",
            alt: "Front of the black card with Christian Nucifora's name and a dashed path between cones on a LiDAR scan.",
            title: "Trackdrive in silkscreen",
            text: "I drew a LiDAR scan from a Trackdrive run in white silkscreen over black solder mask. The dashed arrow comes directly from AV26's path planner.",
          },
          {
            image: "nfc/back.webp",
            alt: "Back of the black card with five copper loops around 'Tap to open' and the NFC tag and LED in the lower left.",
            title: "Power from the phone",
            text: "The five-turn copper antenna connects to an NT3H2211 NFC tag. The tag can use the phone's field to light a red LED through a 470 Ω resistor. I'll write the website address to the tag as an NDEF URI record.",
          },
        ],
        status: "Altium renders · Physical testing pending",
      },
    },
  ];

  // The homepage shows these projects in order.
  const featured = ["lidar-cone-evaluation", "m1", "nfc-business-card"];
  const website = {
    name: "This website",
    kind: "HTML, CSS and JavaScript",
    repo: "personal-website",
    what: "I built the interactive timeline with SVG and the LiDAR viewer with Canvas.",
  };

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
            title: "IZZE sensors",
            notes: [
              "I integrated all the IZZE sensors on EV26. The IRTS sensors give us 16 temperature readings across the tread of each front tyre, so we can compare the inside edge, centre and outside edge.",
              "One IRRHS ride height sensor sits at the front and two at the rear. I wrote the MoTeC M1 code that calculates pitch, roll and heave from those three readings. We can see how far the nose dips under braking and how much the car rolls in a corner.",
              "During a bench test, an IZZE SGAMP strain gauge amplifier reported a negative load as the pull increased. Its 16-bit output had overflowed. I wrote M1 code to calculate load from the raw bridge voltage, with a separate calibration for each gauge.",
            ],
          },
          {
            title: "Dash wiring and software",
            notes: [
              "I moved the wiring for both accelerator pedal sensors, the front brake pressure sensor and both steering angle signals to the MoTeC C125 dash.",
              "I programmed the C125 to send the raw voltages from those inputs and the rotary dial over CAN. I wrote the M1 code to apply each sensor's calibration and flag missing or out-of-range readings.",
              "When the driver turns the wheel, one steering voltage rises while the other falls. My tests check that the M1 flags conflicting steering angles and discards the last pedal position if the dash stops sending updates.",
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
  const events = experience.map((event) => ({
    ...event,
    group: groups.find((group) => group.kinds.includes(event.kind)).id,
    label: event.kind === "team" ? event.title : event.org,
  }));

  window.CN = {
    person,
    experience,
    projects,
    featured,
    website,
    scan,
    racing,
    timeline: { groups, events, startYear: universityStart[0] },
    snapshot,
  };
})();
