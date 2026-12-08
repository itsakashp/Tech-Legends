import type { ConnectionKind } from "../../src/lib/connections";

/**
 * Well-documented relationships between curated legends, applied by scripts/connections.ts.
 * Directed kinds read "from <kind> to": the first legend influenced or mentored the second.
 */
export type CuratedConnection = { from: string; to: string; kind: ConnectionKind; note: string };

export const CURATED_CONNECTIONS: CuratedConnection[] = [
  // Mechanical and wartime computing
  { from: "charles-babbage", to: "ada-lovelace", kind: "collaborated", note: "Her 1843 notes on his Analytical Engine include the first published program" },
  { from: "ada-lovelace", to: "alan-turing", kind: "influenced", note: "Turing answered “Lady Lovelace's Objection” in his 1950 paper on machine intelligence" },
  { from: "alan-turing", to: "tommy-flowers", kind: "collaborated", note: "Turing enlisted Flowers for Bletchley Park work; Flowers went on to build Colossus" },
  { from: "alan-turing", to: "john-von-neumann", kind: "influenced", note: "Turing's 1936 universal machine shaped von Neumann's stored-program thinking" },
  { from: "john-von-neumann", to: "j-presper-eckert", kind: "collaborated", note: "Worked on the EDVAC design at the Moore School, 1944–45" },
  { from: "john-von-neumann", to: "john-mauchly", kind: "collaborated", note: "Worked on the EDVAC design at the Moore School, 1944–45" },
  { from: "j-presper-eckert", to: "john-mauchly", kind: "cofounded", note: "Built ENIAC, then founded the Eckert–Mauchly Computer Corporation" },
  { from: "jean-bartik", to: "john-mauchly", kind: "collaborated", note: "ENIAC programmer who later worked on BINAC and UNIVAC at his company" },
  { from: "jean-bartik", to: "j-presper-eckert", kind: "collaborated", note: "ENIAC programmer who later worked on BINAC and UNIVAC at his company" },
  { from: "grace-hopper", to: "john-mauchly", kind: "collaborated", note: "Joined the Eckert–Mauchly Computer Corporation in 1949 to work on UNIVAC" },

  // Information theory, AI and graphics
  { from: "claude-shannon", to: "john-mccarthy", kind: "collaborated", note: "Co-edited Automata Studies and co-wrote the 1955 Dartmouth AI proposal" },
  { from: "claude-shannon", to: "ivan-sutherland", kind: "mentored", note: "Shannon supervised Sutherland's 1963 Sketchpad thesis at MIT" },
  { from: "john-mccarthy", to: "barbara-liskov", kind: "mentored", note: "McCarthy was her doctoral advisor at Stanford (1968)" },
  { from: "ivan-sutherland", to: "alan-kay", kind: "influenced", note: "Kay credits Sketchpad as a founding idea behind object-oriented programming" },
  { from: "douglas-engelbart", to: "alan-kay", kind: "influenced", note: "Kay saw Engelbart's 1968 demo of the mouse, windows and hypertext" },
  { from: "douglas-engelbart", to: "tim-berners-lee", kind: "influenced", note: "Engelbart's hypertext work was one of the ideas behind the Web" },
  { from: "alan-kay", to: "steve-jobs", kind: "influenced", note: "Jobs's 1979 visit to Xerox PARC showed him Smalltalk's graphical interface" },
  { from: "alan-kay", to: "yukihiro-matsumoto", kind: "influenced", note: "Ruby's everything-is-an-object design comes from Smalltalk" },

  // Languages, systems and theory
  { from: "edsger-dijkstra", to: "tony-hoare", kind: "collaborated", note: "Co-authored Structured Programming (1972) with Ole-Johan Dahl" },
  { from: "niklaus-wirth", to: "tony-hoare", kind: "collaborated", note: "Proposed ALGOL W together in 1966" },
  { from: "edsger-dijkstra", to: "leslie-lamport", kind: "influenced", note: "Lamport's bakery algorithm solved Dijkstra's mutual exclusion problem" },
  { from: "edgar-f-codd", to: "jim-gray", kind: "influenced", note: "Gray worked on System R, IBM's prototype of Codd's relational model" },
  { from: "niklaus-wirth", to: "anders-hejlsberg", kind: "influenced", note: "Turbo Pascal and Delphi were built on Wirth's Pascal" },
  { from: "dennis-ritchie", to: "ken-thompson", kind: "collaborated", note: "Created Unix and C together at Bell Labs" },
  { from: "brian-kernighan", to: "dennis-ritchie", kind: "collaborated", note: "Wrote The C Programming Language (1978)" },
  { from: "dennis-ritchie", to: "bjarne-stroustrup", kind: "influenced", note: "C++ began as “C with Classes”" },
  { from: "bjarne-stroustrup", to: "james-gosling", kind: "influenced", note: "Java's syntax and object model build on C++" },
  { from: "ken-thompson", to: "linus-torvalds", kind: "influenced", note: "Linux is a Unix-like kernel" },
  { from: "richard-stallman", to: "linus-torvalds", kind: "influenced", note: "Linux is licensed under Stallman's GPL and built with GNU tools" },

  // Networks and the Web
  { from: "bob-kahn", to: "vint-cerf", kind: "collaborated", note: "Designed TCP/IP together (1974)" },
  { from: "tim-berners-lee", to: "marc-andreessen", kind: "influenced", note: "Mosaic made Berners-Lee's Web popular" },
  { from: "brendan-eich", to: "marc-andreessen", kind: "collaborated", note: "Eich created JavaScript at Netscape, which Andreessen co-founded" },
  { from: "brendan-eich", to: "ryan-dahl", kind: "influenced", note: "Node.js brought JavaScript to the server" },
  { from: "whitfield-diffie", to: "ronald-rivest", kind: "influenced", note: "RSA followed Diffie and Hellman's 1976 paper on public-key cryptography" },

  // Companies
  { from: "robert-noyce", to: "gordon-moore", kind: "cofounded", note: "Fairchild Semiconductor (1957) and Intel (1968)" },
  { from: "steve-jobs", to: "steve-wozniak", kind: "cofounded", note: "Apple (1976)" },
  { from: "larry-page", to: "sergey-brin", kind: "cofounded", note: "Google (1998)" },
  { from: "andy-rubin", to: "larry-page", kind: "collaborated", note: "Google bought Android in 2005; Rubin led it there" },

  // Deep learning
  { from: "geoffrey-hinton", to: "yann-lecun", kind: "mentored", note: "LeCun was a postdoc in Hinton's group in Toronto (1987–88)" },
  { from: "geoffrey-hinton", to: "yoshua-bengio", kind: "collaborated", note: "Co-wrote the 2015 Nature review “Deep learning”; shared the 2018 Turing Award" },
  { from: "yann-lecun", to: "yoshua-bengio", kind: "collaborated", note: "Worked together at Bell Labs on convolutional networks for reading documents" },
];
