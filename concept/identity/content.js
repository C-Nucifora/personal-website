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
    resumeProjects: ["m1", "nfc-business-card", "website"],
    skills: [
      ["Languages", "C++, Python, Lua, MoTeC M1 Script"],
      ["Embedded systems", "MoTeC M1 Build, MoTeC C125, STM32, CAN"],
      ["Hardware", "Altium Designer, PCB layout and debugging, soldering, wiring harnesses"],
      ["Robotics", "ROS 2, CUDA"],
      ["Software development", "Linux, Neovim, Git, CMake, GitHub Actions"],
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
      resume: ["Provided first-line and after-hours IT support for college staff and residents."],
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
      resume: [
        "Helped the electrical team overhaul the full wiring harnesses for EV26 and AV26.",
        "Debugged PCBs and built CAN splitters. Designed small 3D-printed parts and fitted them to the car.",
      ],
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
      resumeScope: "electric and driverless cars",
      summary: "I lead UQ Racing's software team for the 2027 season.",
    },
  ];

  // Each entry publishes a page at /work/<id>.html.
  const projects = [
    {
      id: "m1",
      name: "M1 Toolchain",
      repo: "m1-tools",
      repositoryCreated: "2026-05-31",
      kind: "Language tooling",
      what: "Our car once requested torque with the pedal released. Ned Lane and I built tools to catch faults like this in MoTeC M1 Script. Try three versions with the same missing sensor reading.",
      resume: {
        stack: "Rust, Tree-sitter, GitHub Actions",
        bullets: [
          "Co-developed MoTeC M1 Script tools with Ned Lane for VS Code and Neovim.",
          "Integrated the type checker with GitHub code scanning to flag errors in pull requests.",
          "Built a virtual CAN bus to test controller scripts on a laptop without the car.",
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
      resume: {
        stack: "Altium Designer, 85 × 53 mm PCB",
        bullets: [
          "Designed a two-layer board with a five-turn antenna, an NT3H2211 tag and a field-powered LED.",
        ],
      },
      what: "I designed a business card to open this site with an NFC tap or a QR scan. The artwork on the front comes from a LiDAR scan during a Trackdrive run.",
      summary: "I designed this two-layer circuit board to open this site with an NFC tap. If your phone doesn't have NFC, you can scan the QR code on the back. The board is about the size of a credit card.",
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
            alt: "Back of the black card with five copper loops around 'Tap or scan', a QR code on the right and the NFC tag and LED at lower left.",
            title: "Tap or scan",
            text: "The QR code links to christiannucifora.com. I'll write the same address to the NT3H2211 NFC tag as an NDEF URI record. The five-turn copper antenna picks up power from the phone's NFC field so the tag can light a red LED through a 470 Ω resistor.",
          },
        ],
        status: "Altium renders · Physical testing pending",
      },
    },
  ];

  // The homepage shows these projects in order.
  const featured = ["uq-racing", "m1", "nfc-business-card"];
  const website = {
    id: "website",
    name: "This website",
    kind: "HTML, CSS and JavaScript",
    repo: "personal-website",
    resume: {
      name: "Engineering portfolio",
      stack: "JavaScript, Canvas, SVG",
      bullets: [
        "Built a browser viewer that streams LiDAR scans and overlays AV26's planned path.",
      ],
    },
    what: "I built the interactive timeline with SVG and the LiDAR viewer with Canvas.",
  };

  const scan = {
    simulated:
      "Simulated LiDAR sweep of a cone track, generated in the browser. Not UQ Racing data.",
  };

  const racing = {
    id: "uq-racing",
    name: "UQ Racing",
    kind: "Formula SAE",
    href: "uq-racing.html",
    what: "On our electric car, I integrated tyre temperature and ride height sensors. My work on the driverless car covers LiDAR perception, vehicle control and dynamics.",
    recordingsHref: "uq-racing.html#recordings",
    summary: "UQ Racing is the University of Queensland's Formula SAE team. I joined in 2026 to work on electronics and software for both cars and now lead the software team for the 2027 season.",
    renders: [
      {
        id: "e42",
        model: "EV26",
        resume: {
          title: "Electric car",
          bullets: [
            "Wrote M1 code for three ride height sensors and two 16-channel tyre temperature sensors.",
            "Rerouted at least five sensors to the MoTeC C125 dash during EV26's midyear harness rebuild.",
            "Configured the C125 to send all sensor readings back to the M1 ECU over CAN.",
          ],
        },
        caption: "Electric · E42",
        alt: "Three-quarter view of the electric car showing its carbon fibre front wing and sidepods.",
        topics: [
          {
            layout: "overview",
            notes: [
              "I integrated EV26's ride height and tyre temperature sensors and helped rebuild the car's wiring harness.",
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
              "Three IZZE IRRHS sensors measure the distance to the track, one at the front and two at the rear. Those readings show how far the nose dips under braking and how much the car rolls in a corner.",
              "I wrote the MoTeC M1 code to integrate all three sensors.",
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
              "Each front tyre has an IZZE IRTS sensor that reads 16 temperature bands across the tread. That lets us compare the inside edge, centre and outside edge of the tyre.",
              "I built the harness and wrote the M1 code to read both sensors.",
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
              "Midway through the year, I helped the electrical team overhaul EV26's wiring. We pulled the entire harness out of the car and reworked much of it.",
              "I rerouted at least five sensors to the MoTeC C125 dash and wrote the dash configuration to send all their readings back to the M1 ECU over CAN.",
              "We ended up with one of UQ Racing's cleanest wiring harnesses.",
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
        resume: {
          title: "Driverless car",
          bullets: [
            "Wrote CUDA code to filter LiDAR scans and cluster points for cone detection in ROS 2.",
            "Built a 3D labelling tool and a scorer for cone detection precision, recall and position error.",
            "Fixed duplicate speed reductions and made the M1 retain the first fault during an emergency stop.",
            "Wrote the D-pad menu logic in M1 and built a C125 dash map of cones and the planned path.",
            "Prototyped torque vectoring and fixed how the simulator models a car sliding through a spin.",
          ],
        },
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
            caption: "Drive Setup on the C125. Ned Lane designed the screen. I wrote the menu logic.",
          },
        ],
        topics: [
          {
            title: "Perception",
            wide: true,
            recordings: true,
            notes: [
              "In May, I wrote the CUDA code that AV26 used at competition to filter LiDAR scans and group points into possible cones.",
              "My code divides the scan into a grid so the GPU can search neighbouring cells in parallel. Once it finds a cluster above the road, it checks the points around the base to see whether the cluster is the right size for a cone.",
              "I built a 3D tool for marking cones in recorded scans and a separate program to score the detector. It counts missed cones and false detections, then measures how far each detection is from its matching label.",
              "In July, the team used the scoring tool to compare three cone detectors. The version adapted from my CUDA code scored best.",
            ],
          },
          {
            id: "vehicle-control",
            title: "Vehicle control",
            notes: [
              "I found that AV26's path follower could cut the target speed twice for one wide corner. The same error affected both the limit for that section and the limit for the whole lap. I changed the controller to use the lower of the two.",
              "I also found that a gap in position data could count as time spent following the line. I changed the controller to wait for a continuous stretch of good tracking before raising the limit again.",
              "At a November test day, I made the radius of AV26's Skidpad path adjustable. Between runs I varied the radius, cornering speed limit and rear motor speed limit.",
              "The car's selected event shares a byte in a CAN message with several status flags. I fixed the decoder so changing a flag couldn't change which event the controller thought it was running.",
              "One fault can trigger several more as the car stops. I changed the M1 state machine to keep a record of the first fault, so we can trace what started an emergency stop.",
            ],
          },
          {
            title: "Vehicle dynamics",
            notes: [
              "My torque vectoring prototype uses the curvature of the track ahead to calculate how to split torque between the left and right wheels. It reports the split without driving the motors.",
              "Since competition, I've been working on our simulator. I added a way to recreate tracks from recorded laps, cone positions and aerial photos. The photos let me trace the edges of the road even where the car weaves through a slalom.",
              "During a spin, a car can slide sideways even when its forward speed drops to zero. Our simulator used to stop the slide at that point. I changed the model to check how fast each axle is moving sideways and added a test that puts the car into a spin.",
              "I also changed how the simulated accelerometer samples suspension movement. Using only the last part of each sample could make a descent look like a climb. It now averages the acceleration over the full interval.",
            ],
          },
          {
            title: "The D-pad and dash",
            wide: true,
            notes: [
              "I wrote the MoTeC M1 code for AV26's D-pad menus. With the car idle, we can highlight the torque map, press the centre button to edit it, cycle through the options with left and right, then press the centre button again to save.",
              "I tested every sequence of three button presses in a Python model of the menu. If I moved to a new row and pressed the centre button straight away, the menu could pick up the previous row's value. I fixed it by moving the cursor before reading the setting.",
              "My code also used to treat a button held down at startup as a new press. I changed it to wait for a release and a fresh press before opening a setting, both at startup and if the CAN link drops out and comes back.",
              "I also built a map for the C125 dash. It keeps the car in the centre and shows the cones and planned path around it. I wrote a ROS 2 node to send the map over CAN and tested the display in MoTeC's simulator.",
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
    { id: "team", label: "UQ Racing", color: "#7a5cc2", kinds: ["team"], pageHref: racing.href },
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
