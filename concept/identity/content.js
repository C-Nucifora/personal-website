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
        "My MoTeC M1 code reads tyre temperature and ride height on EV26. On AV26, I worked on the perception stack, MoTeC state machine and vehicle control software.",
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
        what: "On our electric car, I integrated tyre temperature and ride height sensors. My work on the driverless car covers LiDAR perception, vehicle control and dynamics.",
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
        "UQ Racing uses a 3D labelling tool I built to check AV26's GPU cone detector against recorded LiDAR scans.",
      notes: [
        "The car moves while the LiDAR sweeps across the track. A cone at the start of a scan and one at the end are seen from slightly different positions. I used the timing of each point and the car's motion to correct the scan before labelling it.",
        "We mark cones by hand in a 3D view and record how far we've checked. The tool scores only that part of the scan, so a real cone beyond the labelled area won't count as a false positive.",
        "The old scoring code minimised the total distance between detections and labels, then discarded pairs that were too far apart. That could lose a valid match. I changed it to find as many pairs as possible within tolerance, then choose the combination with the smallest total error.",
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
      what: "Our car once requested torque with the pedal released. Ned Lane and I built tools to catch faults like this in MoTeC M1 Script. Try three versions with the same missing sensor reading.",
      resume: {
        stack: "Rust, Tree-sitter",
        bullets: [
          "Co-developed a formatter and language server for MoTeC M1 Script with Ned Lane.",
          "Neovim, VS Code and CI use the same Tree-sitter grammar and project rules.",
          "The formatter skips files with syntax errors and checks that a second pass makes no edits.",
        ],
      },
      summary:
        "The driver lifted off the pedal, but our car kept requesting torque. That’s one reason Ned Lane and I built an open-source toolchain for MoTeC M1 Script. We wanted to test changes on a laptop and get the same feedback in our editors and on every pull request.",
      offThrottle: {
        title: "Torque with the pedal released",
        intro: "UQ Racing ran into this fault when an unplugged sensor fed NaN (not a number) into the torque vectoring code. In this simplified example, three scripts adjust the driver’s torque demand based on yaw rate, a measure of how quickly the car turns.",
        lint: at("m1-lint", "601469ee115230a08d54d77aafbdde08443d147c", "src/rules/l012_unused_local.rs"),
        flow: at("m1-typecheck", "d63f2cc39ad04586ae2ad2fcc8e244f24cb6f8d0", "src/invalid_value.rs"),
      },
      ci: {
        url: `${gh}m1-ci`,
        release: "v0.37.1",
      },
      canSource: at("m1-eval", "4c13e7db93d02d8d05fab45ac3b5c4ec90b08ecd", "tests/virtual_can.rs"),
      editorFix: `${gh}nvim-m1/commit/1bde1c47b0688caaecb355207518871fba2f5bb6`,
      links: [
        ["Neovim plugin", `${gh}nvim-m1`],
        ["VS Code extension", "https://github.com/nedlane/m1-vscode"],
        ["Language server", `${gh}m1-lsp`],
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
      "Fixed a bug that let a single tracking error reduce the target speed twice.",
    ],
    summary: "UQ Racing is the University of Queensland's Formula SAE team. I joined in 2026 to work on electronics and software for both cars and now lead the software team for the 2027 season.",
    renders: [
      {
        id: "e42",
        model: "EV26",
        caption: "Electric · E42",
        alt: "Three-quarter view of the electric car showing its carbon fibre front wing and sidepods.",
        topics: [
          {
            layout: "overview",
            notes: [
              "I integrated additional IZZE sensors on EV26 and reworked the wiring and software for the MoTeC C125 dash.",
            ],
            details: [
              {
                image: "cars/ev26-sensors.webp",
                width: 1440, height: 512,
                alt: "EV26's exposed front hub between the black ride height sensor on the left and the silver tyre temperature sensor on the right.",
                caption: "Ride height sensor on the left, tyre temperature sensor on the right.",
              },
            ],
          },
          {
            title: "Ride height",
            layout: "sensor",
            notes: [
              "Three IZZE IRRHS sensors measure the distance to the track, one at the front and two at the rear. I built the harness and wrote the MoTeC M1 code that calculates pitch, roll and heave. Those readings show us how far the nose dips under braking and how much the car rolls in a corner.",
            ],
            details: [
              {
                image: "cars/irrhs-front.webp",
                width: 896, height: 656,
                alt: "The black ride height sensor bolted beside the carbon fibre bodywork, inboard of the front tyre.",
                caption: "Front IRRHS with the bodywork fitted",
              },
            ],
          },
          {
            title: "Tyre temperature",
            layout: "sensor",
            notes: [
              "We can compare temperatures at the inside edge, centre and outside edge of each front tyre on both slicks and wets. Each IZZE IRTS sensor reads 16 bands across the tread. I built the harness, soldered the connections and wrote the M1 code to get both sensors working on EV26.",
            ],
            details: [
              {
                image: "cars/irts-slick.webp",
                width: 756, height: 898,
                alt: "A white cable follows the aluminium bracket to the silver sensor facing the smooth tread.",
                caption: "Slick tyre",
              },
              {
                image: "cars/irts-wet.webp",
                width: 820, height: 748,
                alt: "The silver infrared sensor sits just behind the grooved tread of the front tyre.",
                caption: "Wet tyre",
              },
            ],
          },
          {
            title: "Wiring harness and dash",
            layout: "feature",
            notes: [
              "I rerouted five wires in EV26's harness to the C125 dash. Two carry accelerator pedal position, two carry steering angle and one carries front brake pressure.",
              "On the dash, my code sends the raw voltages and the rotary dial reading over CAN. On the M1, it applies each sensor's calibration and flags missing or out-of-range readings.",
              "As the driver turns the wheel, one steering voltage rises while the other falls. After calibration, both should give the same angle. I checked that the M1 flags a mismatch and that it discards the last pedal reading if the dash stops sending updates.",
            ],
            details: [
              {
                image: "cars/ev26-harness.webp",
                width: 546, height: 546,
                alt: "Coloured wires branching out to connectors on a marked-up workbench.",
                caption: "Part of the harness on the wiring template.",
              },
            ],
          },
        ],
      },
      {
        id: "a48",
        model: "AV26",
        caption: "Autonomous · A48",
        alt: "Three-quarter view of the autonomous car with a carbon fibre seat and a purple stripe along the bodywork.",
        details: [
          {
            image: "cars/cockpit.webp",
            width: 1440, height: 809,
            alt: "A steering wheel and a panel of coloured buttons beside the dash under purple lighting.",
            caption: "The wheel and dash at UQ Racing’s launch.",
          },
          {
            image: "cars/setup.webp",
            width: 1600, height: 960,
            alt: "The Drive Setup menu with Mission highlighted above Tyres, Torque map, Traction control and Regeneration.",
            caption: "AV26’s setup menu, controlled from the D-pad.",
          },
        ],
        topics: [
          {
            title: "Perception",
            comparison: true,
            recordings: true,
            notes: [
              "AV26's LiDAR picks up the road as well as the cones. The CUDA code I wrote filters each scan, removes the ground points and groups the remaining points into possible cones.",
              "The team uses a 3D labelling tool I built to check the detector against recorded scans. A real cone beyond the area we'd labelled could count as a false positive. The tool now records how far we've checked and scores only that part of each scan.",
              "On a tight bend, a cone can be close to the car but a long way ahead along the track. I recreated the Lakeside test course in the simulator and compared when each cone first appeared on the planner's map. On the bends, the simulator mapped cones earlier than the car did.",
            ],
          },
          {
            title: "Vehicle control",
            notes: [
              "AV26's planner picks a line through the cones. I worked on the software that steers the car along that line and lowers its target speed if it runs wide.",
              "My changes to the MoTeC state machine preserve the first fault the car detects, so the team can trace what triggered an emergency stop.",
            ],
          },
          {
            title: "Vehicle dynamics",
            notes: [
              "In UQ Racing's simulator, I worked on modelling how the car corners, slides and spins as tyre grip changes. That work also covered how suspension movement affects the simulated accelerometer readings.",
              "My torque vectoring prototype uses the curvature of the track ahead to calculate how to split torque between the left and right wheels.",
            ],
          },
          {
            title: "From AUX buttons to a D-pad",
            wide: true,
            notes: [
              "To change the torque map, we scroll to it with the D-pad, use left and right to choose a setting and press the centre button to confirm.",
              "I rewrote the menu logic in MoTeC M1 for the switch from AUX buttons to the D-pad and generated the layouts for the C125 dash.",
              "At first, the dash and controller counted button presses separately. One missed press could leave them a row apart. The dash already knew which row was on screen, so I had it send that row back to the controller over CAN.",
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
    { id: "team", label: "UQ Racing", color: "#7a5cc2", kinds: ["team"], pageHref: "uq-racing.html" },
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
