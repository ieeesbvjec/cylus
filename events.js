// Organiser copy and proposed programme. Station indices are zero-based.
const PAITHALMALA_PHOTO = ''; // Optional duotone replacement
const info = {
  date: 'TBA', // TBA — confirm with organisers
  venue: 'TBA', // TBA — confirm with organisers
  member: 'TBA', // TBA — confirm with organisers
  guest: 'TBA', // TBA — confirm with organisers
  speakers: 'Speaker names, affiliations and session topics TBA.', // TBA — confirm with organisers
  workshops: 'Three parallel tracks are proposed — Python &amp; data: take a messy dataset from notebook to one chart you can explain. Machine learning: train a small classifier and interrogate its failures. GitHub × AI: pair up to take an issue from first commit to reviewed pull request. Sign-ups follow with registration.', // TBA — confirm with organisers
  registration: 'Registration hasn’t opened yet. Pass prices, inclusions and the booking link will be published here.', // TBA — confirm with organisers
  email: 'ieeesb@vjec.ac.in',
  address: 'IEEE Student Branch VJEC<br>Vimal Jyothi Engineering College<br>Chemperi, Kannur, Kerala',
  about: 'Build with technical talks, workshops and a hackathon. Explore with the Paithalmala trek, treasure hunt and interactive games. Celebrate around the campfire and close the loop with prom night and a DJ set.',
  coordinates: 'Approx. 12°10′20″ N / 75°34′00″ E',
  field: 'Paithalmala is a hill station in Kerala’s Kannur district, in the Western Ghats. Elevation approx. 1,372 m (4,500 ft).',
  logistics: 'Route, distance, transport and meeting point TBA.', // TBA — confirm with organisers
  pack: 'Start with walking shoes, a refillable water bottle and a light rain jacket. Check the final trail briefing for any additional gear.',
  time: 'Time TBA', // TBA — confirm with organisers
  days: [['Arrival & check-in','Welcome from IEEE',0,'Dinner & team introductions',2],
         [1,'Panel discussion',4,5,3,6,7]], // TBA — confirm with organisers
  hackathon: 'Prize pool: &#8377;10,000.', // TBA — confirm with organisers
  hunt: 'Team sizes TBA', // TBA — confirm with organisers
  prom: 'Entry details TBA', // TBA — confirm with organisers
};
const acts = ['Act I — Build','Act II — Explore','Act III — Celebrate'];
// Destination for the related information below each poster.
const related = [
  ['speakers','Guest sessions'], ['schedule','Programme'],
  ['schedule','Programme'], ['field','Field guide'],
  ['schedule','Programme'], ['schedule','Programme'],
  ['schedule','Programme'], ['tickets','Tickets']
];
const stations = [
  {
    "id": "talks",
    "name": "TECHNICAL TALKS",
    "theme": "THE SIGNAL",
    "act": 0,
    "hook": "Hear how engineers decide what to ship.",
    "description": "Guest sessions on how engineers choose their tools, work through failed attempts, and decide when a project is ready. Bring a question for the speakers.",
    "chips": [
      "DAY TBA", // TBA — confirm with organisers
      "GUEST SESSIONS",
      "Q&A"
    ],
    "title": ["TECHNICAL","TALKS"],
    "icons": "calendar mic chat",
    "cue": "Explore",
    "caption": "Mic / Input — 01"
  },
  {
    "id": "workshops",
    "name": "WORKSHOPS",
    "theme": "THE LAB",
    "act": 0,
    "hook": "Build it with your own hands.",
    "description": "Parallel hands-on tracks where you leave with something working, not just notes — proposed: Python &amp; data, machine learning, and GitHub × AI.",
    "chips": [
      "HANDS-ON",
      "BRING A LAPTOP",
      "TRACKS TBA" // TBA — confirm with organisers
    ],
    "title": ["WORKSHOPS"],
    "icons": "hand laptop layers",
    "cue": "Explore",
    "caption": "Bench / Tools — 02"
  },
  {
    "id": "hackathon",
    "name": "HACKATHON",
    "theme": "THE NIGHT BUILD",
    "act": 0,
    "hook": "One problem. One night. One build.",
    "description": "Teams take a problem statement from first commit to working prototype against the clock. Problem, duration and judging details will be announced with registration.",
    "chips": [
      "TEAMS",
      "DURATION TBA", // TBA — confirm with organisers
      "PROBLEM TBA" // TBA — confirm with organisers
    ],
    "title": ["HACKATHON"],
    "icons": "team clock code",
    "cue": "Code. Collaborate. Create.",
    "caption": "Build / Break / Ship"
  },
  {
    "id": "paithalmala",
    "name": "PAITHALMALA TREK",
    "theme": "THE ASCENT",
    "act": 1,
    "hook": "Trade the workshop table for the hills.",
    "description": "A guided group trek at Paithalmala, a hill station in Kannur district, in the Western Ghats. Route, distance, transport and meeting point will be confirmed before registration.",
    "chips": [
      "GUIDED TREK",
      "ROUTE TBA", // TBA — confirm with organisers
      "WHAT TO PACK"
    ],
    "title": ["PAITHALMALA","THE TREK"],
    "icons": "hill route pack",
    "cue": "Hike. Breathe. Summit.",
    "caption": "Route / Summit"
  },
  {
    "id": "treasure-hunt",
    "name": "TREASURE HUNT",
    "theme": "THE MAP",
    "act": 1,
    "hook": "Every clue splits the team.\nEvery answer reunites it.",
    "description": "Split the clues among teammates, compare answers, and race the checkpoints to the finish. Team sizes and the starting point will follow with the final schedule.",
    "chips": [
      "TEAMS",
      "CHECKPOINTS",
      "START TBA" // TBA — confirm with organisers
    ],
    "title": ["TREASURE","HUNT"],
    "icons": "team pin target",
    "cue": "Explore / Discover / Solve",
    "caption": "Clue 01 → ?"
  },
  {
    "id": "games",
    "name": "INTERACTIVE GAMES",
    "theme": "THE ARENA",
    "act": 1,
    "hook": "Not watching.\nPlaying.",
    "description": "Team-versus-team games with a live scoreboard, run between the big sessions. Formats and sign-ups will be announced at the venue.",
    "chips": [
      "TEAM VS TEAM",
      "LIVE SCORE",
      "FORMAT TBA" // TBA — confirm with organisers
    ],
    "title": ["INTERACTIVE","GAMES"],
    "icons": "team levels game",
    "cue": "Compete / Score / Repeat",
    "caption": "Round 01"
  },
  {
    "id": "campfire",
    "name": "CAMPFIRE",
    "theme": "THE CIRCLE",
    "act": 2,
    "hook": "The day ends.\nThe stories start.",
    "description": "After the trek, everyone comes back to the fire — dinner, music and the day retold properly. Evening schedule will follow with the final programme.",
    "chips": [
      "EVENING",
      "MUSIC",
      "DINNER"
    ],
    "title": ["CAMPFIRE"],
    "icons": "moon music flame",
    "cue": "Scroll",
    "caption": "Ring / Ember / Story"
  },
  {
    "id": "prom",
    "name": "PROM NIGHT + DJ",
    "theme": "THE FLOOR",
    "act": 2,
    "hook": "One last night,\ndressed for it.",
    "description": "The closing night: prom floor, DJ set and everyone back in one room. Dress code and entry details will follow.",
    "chips": [
      "DJ SET",
      "DANCE FLOOR",
      "DRESS CODE TBA" // TBA — confirm with organisers
    ],
    "title": ["PROM","NIGHT + DJ"],
    "icons": "disc levels star",
    "cue": "Scroll",
    "caption": "Tempo / Light / Floor"
  }
];
