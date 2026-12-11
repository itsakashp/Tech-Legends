/**
 * Moments that shaped computing, shown on the timeline between the legends' birth years and on
 * each legend's page. `legends` are slugs; ones missing from the database are simply not linked.
 */
export type MilestoneKind = "machine" | "paper" | "language" | "software" | "company" | "moment";

export type Milestone = { year: number; title: string; detail: string; kind: MilestoneKind; legends: string[] };

export const MILESTONE_KINDS: Record<MilestoneKind, string> = {
  machine: "Machine",
  paper: "Paper",
  language: "Language",
  software: "Software",
  company: "Company",
  moment: "Moment",
};

export const MILESTONES: Milestone[] = [
  { year: 1837, kind: "machine", title: "The Analytical Engine", detail: "Babbage describes a general-purpose mechanical computer with memory and a mill.", legends: ["charles-babbage"] },
  { year: 1843, kind: "paper", title: "The first published program", detail: "Lovelace's notes on the Analytical Engine include an algorithm for Bernoulli numbers.", legends: ["ada-lovelace", "charles-babbage"] },
  { year: 1936, kind: "paper", title: "On Computable Numbers", detail: "Turing defines the universal machine and the limits of computation.", legends: ["alan-turing"] },
  { year: 1937, kind: "paper", title: "Logic meets circuits", detail: "Shannon's master's thesis shows Boolean algebra can design switching circuits.", legends: ["claude-shannon"] },
  { year: 1941, kind: "machine", title: "The Z3", detail: "Zuse completes the first working programmable, fully automatic digital computer.", legends: ["konrad-zuse"] },
  { year: 1942, kind: "paper", title: "Frequency hopping patented", detail: "Lamarr and George Antheil patent a secret communication system, a forerunner of spread spectrum.", legends: ["hedy-lamarr"] },
  { year: 1944, kind: "machine", title: "Colossus", detail: "The first programmable electronic computer helps break German teleprinter codes.", legends: ["tommy-flowers"] },
  { year: 1945, kind: "machine", title: "ENIAC", detail: "The first general-purpose electronic computer is completed; its first programmers are women.", legends: ["john-mauchly", "j-presper-eckert", "jean-bartik"] },
  { year: 1945, kind: "paper", title: "The stored-program design", detail: "Von Neumann's First Draft on the EDVAC describes the architecture computers still use.", legends: ["john-von-neumann"] },
  { year: 1948, kind: "paper", title: "A Mathematical Theory of Communication", detail: "Shannon founds information theory and popularises the bit.", legends: ["claude-shannon"] },
  { year: 1950, kind: "paper", title: "The imitation game", detail: "Turing asks whether machines can think and proposes what we now call the Turing test.", legends: ["alan-turing"] },
  { year: 1951, kind: "machine", title: "UNIVAC I", detail: "The first commercial computer produced in the United States is delivered.", legends: ["j-presper-eckert", "john-mauchly", "grace-hopper"] },
  { year: 1952, kind: "software", title: "The A-0 compiler", detail: "Hopper's A-0 turns symbolic code into machine code, an early compiler.", legends: ["grace-hopper"] },
  { year: 1956, kind: "moment", title: "“Artificial intelligence” is born", detail: "The Dartmouth workshop gives the field its name.", legends: ["john-mccarthy", "claude-shannon"] },
  { year: 1957, kind: "language", title: "FORTRAN", detail: "The first widely used high-level programming language ships for the IBM 704.", legends: ["john-backus"] },
  { year: 1958, kind: "machine", title: "The integrated circuit", detail: "Kilby demonstrates a working integrated circuit at Texas Instruments.", legends: ["jack-kilby"] },
  { year: 1958, kind: "language", title: "Lisp", detail: "McCarthy creates Lisp, the language of early AI research.", legends: ["john-mccarthy"] },
  { year: 1959, kind: "machine", title: "The planar integrated circuit", detail: "Noyce's silicon chip design makes integrated circuits practical to manufacture.", legends: ["robert-noyce"] },
  { year: 1959, kind: "language", title: "COBOL", detail: "A business language shaped by Hopper's ideas; it still runs banks today.", legends: ["grace-hopper"] },
  { year: 1959, kind: "paper", title: "Dijkstra's algorithm", detail: "A short paper gives the classic method for shortest paths in a graph.", legends: ["edsger-dijkstra"] },
  { year: 1961, kind: "paper", title: "Quicksort", detail: "Hoare publishes the sorting algorithm still found in standard libraries.", legends: ["tony-hoare"] },
  { year: 1962, kind: "moment", title: "John Glenn's orbit", detail: "Glenn asks Johnson to check the computer's orbit calculations before Friendship 7 flies.", legends: ["katherine-johnson"] },
  { year: 1962, kind: "paper", title: "The AVL tree", detail: "Adelson-Velsky and Landis invent the first self-balancing binary search tree.", legends: ["georgy-adelson-velsky"] },
  { year: 1963, kind: "software", title: "Sketchpad", detail: "Draw on a screen with a light pen: the start of computer graphics and GUIs.", legends: ["ivan-sutherland"] },
  { year: 1964, kind: "machine", title: "The CDC 6600", detail: "Cray's design is the fastest computer in the world: the first supercomputer.", legends: ["seymour-cray"] },
  { year: 1965, kind: "paper", title: "Moore's law", detail: "Moore predicts the number of components on a chip will keep doubling.", legends: ["gordon-moore"] },
  { year: 1968, kind: "moment", title: "The Mother of All Demos", detail: "Engelbart shows the mouse, hypertext, windows and video calls in one 90-minute demo.", legends: ["douglas-engelbart"] },
  { year: 1968, kind: "company", title: "Intel is founded", detail: "Noyce and Moore leave Fairchild to start Intel.", legends: ["robert-noyce", "gordon-moore"] },
  { year: 1968, kind: "paper", title: "The Art of Computer Programming", detail: "Volume 1 of Knuth's still-unfinished masterwork is published.", legends: ["donald-knuth"] },
  { year: 1969, kind: "software", title: "Apollo 11 lands", detail: "Hamilton's team's flight software handles overloads during the Moon landing.", legends: ["margaret-hamilton"] },
  { year: 1969, kind: "software", title: "Unix", detail: "Thompson and Ritchie start Unix at Bell Labs.", legends: ["ken-thompson", "dennis-ritchie"] },
  { year: 1970, kind: "paper", title: "The relational model", detail: "Codd's paper lays the foundation for SQL databases.", legends: ["edgar-f-codd"] },
  { year: 1970, kind: "language", title: "Pascal", detail: "Wirth releases a language designed for teaching structured programming.", legends: ["niklaus-wirth"] },
  { year: 1971, kind: "machine", title: "The Intel 4004", detail: "The first commercial microprocessor puts a CPU on a single chip.", legends: ["federico-faggin"] },
  { year: 1972, kind: "language", title: "C", detail: "Ritchie creates C, and Unix is soon rewritten in it.", legends: ["dennis-ritchie"] },
  { year: 1972, kind: "language", title: "Smalltalk", detail: "Kay's group at Xerox PARC builds the language that defined object-oriented programming.", legends: ["alan-kay"] },
  { year: 1974, kind: "paper", title: "TCP/IP", detail: "Cerf and Kahn publish the protocol that becomes the basis of the internet.", legends: ["vint-cerf", "bob-kahn"] },
  { year: 1975, kind: "company", title: "Microsoft is founded", detail: "Gates and Paul Allen start writing software for the Altair 8800.", legends: ["bill-gates"] },
  { year: 1975, kind: "paper", title: "The k-d tree", detail: "Bentley introduces a data structure for searching points in space.", legends: ["jon-bentley"] },
  { year: 1976, kind: "paper", title: "New Directions in Cryptography", detail: "Diffie and Hellman introduce public-key key exchange.", legends: ["whitfield-diffie"] },
  { year: 1976, kind: "company", title: "Apple is founded", detail: "Jobs and Wozniak sell the hand-built Apple I.", legends: ["steve-jobs", "steve-wozniak"] },
  { year: 1977, kind: "paper", title: "RSA", detail: "Rivest, Shamir and Adleman publish the public-key cryptosystem used across the web.", legends: ["ronald-rivest"] },
  { year: 1978, kind: "paper", title: "The C Programming Language", detail: "Kernighan and Ritchie's book becomes the language's de facto standard.", legends: ["brian-kernighan", "dennis-ritchie"] },
  { year: 1978, kind: "paper", title: "Time, clocks and ordering", detail: "Lamport shows how to order events in a distributed system without a shared clock.", legends: ["leslie-lamport"] },
  { year: 1981, kind: "paper", title: "The transaction concept", detail: "Gray sets out the ideas behind reliable database transactions.", legends: ["jim-gray"] },
  { year: 1983, kind: "software", title: "The GNU Project", detail: "Stallman announces a free Unix-like operating system and the free software movement follows.", legends: ["richard-stallman"] },
  { year: 1985, kind: "language", title: "C++", detail: "Stroustrup's “C with Classes” gets its first commercial release.", legends: ["bjarne-stroustrup"] },
  { year: 1985, kind: "paper", title: "The Spanning Tree Protocol", detail: "Perlman's algorithm lets Ethernet networks grow without loops.", legends: ["radia-perlman"] },
  { year: 1985, kind: "software", title: "Windows 1.0", detail: "Microsoft ships its first graphical operating environment.", legends: ["bill-gates"] },
  { year: 1987, kind: "paper", title: "The substitution principle", detail: "Liskov's keynote on data abstraction gives the L in SOLID.", legends: ["barbara-liskov"] },
  { year: 1989, kind: "paper", title: "The World Wide Web", detail: "Berners-Lee proposes a hypertext system at CERN.", legends: ["tim-berners-lee"] },
  { year: 1991, kind: "software", title: "Linux", detail: "Torvalds announces his “just a hobby” operating system kernel.", legends: ["linus-torvalds"] },
  { year: 1991, kind: "language", title: "Python", detail: "Van Rossum releases the first version of Python.", legends: ["guido-van-rossum"] },
  { year: 1993, kind: "software", title: "Mosaic", detail: "The browser that shows images inline brings the web to everyone.", legends: ["marc-andreessen"] },
  { year: 1993, kind: "company", title: "Nvidia is founded", detail: "Huang co-founds a graphics chip company that later powers modern AI.", legends: ["jensen-huang"] },
  { year: 1995, kind: "language", title: "Java", detail: "“Write once, run anywhere” arrives from Sun Microsystems.", legends: ["james-gosling"] },
  { year: 1995, kind: "language", title: "JavaScript", detail: "Eich builds the first version in about ten days for Netscape.", legends: ["brendan-eich"] },
  { year: 1995, kind: "language", title: "Ruby", detail: "Matsumoto releases a language designed for programmer happiness.", legends: ["yukihiro-matsumoto"] },
  { year: 1998, kind: "company", title: "Google is founded", detail: "Page and Brin turn their PageRank research into a company.", legends: ["larry-page", "sergey-brin"] },
  { year: 1998, kind: "paper", title: "LeNet-5", detail: "Convolutional networks read handwritten digits on bank cheques.", legends: ["yann-lecun", "yoshua-bengio"] },
  { year: 2000, kind: "language", title: "C#", detail: "Hejlsberg leads the design of Microsoft's flagship language.", legends: ["anders-hejlsberg"] },
  { year: 2001, kind: "software", title: "Wikipedia", detail: "The free encyclopedia anyone can edit goes online.", legends: ["jimmy-wales"] },
  { year: 2005, kind: "software", title: "Git", detail: "Torvalds writes a version control system for the Linux kernel in a few weeks.", legends: ["linus-torvalds"] },
  { year: 2007, kind: "moment", title: "The iPhone", detail: "Jobs unveils a phone, an iPod and an internet communicator in one device.", legends: ["steve-jobs"] },
  { year: 2008, kind: "software", title: "Android", detail: "The first Android phone goes on sale.", legends: ["andy-rubin"] },
  { year: 2009, kind: "paper", title: "ImageNet", detail: "Li's labelled image dataset becomes the benchmark that kick-starts deep learning.", legends: ["fei-fei-li"] },
  { year: 2009, kind: "software", title: "Node.js", detail: "Dahl brings JavaScript to the server.", legends: ["ryan-dahl"] },
  { year: 2010, kind: "company", title: "DeepMind is founded", detail: "Hassabis co-founds a lab aiming to solve intelligence.", legends: ["demis-hassabis"] },
  { year: 2012, kind: "moment", title: "AlexNet", detail: "Hinton's students win ImageNet by a huge margin, and deep learning takes off.", legends: ["geoffrey-hinton"] },
  { year: 2012, kind: "language", title: "TypeScript", detail: "Hejlsberg's typed superset of JavaScript is released.", legends: ["anders-hejlsberg"] },
  { year: 2014, kind: "company", title: "Lisa Su leads AMD", detail: "Su becomes CEO and begins one of tech's great turnarounds.", legends: ["lisa-su"] },
  { year: 2016, kind: "moment", title: "AlphaGo beats Lee Sedol", detail: "A program defeats a world champion at Go, a decade earlier than expected.", legends: ["demis-hassabis"] },
  { year: 2020, kind: "moment", title: "AlphaFold 2", detail: "AI predicts protein structures with near-experimental accuracy.", legends: ["demis-hassabis"] },
];

/** Milestones a legend took part in, oldest first. */
export const milestonesFor = (slug: string) => MILESTONES.filter((m) => m.legends.includes(slug));

export type MilestonePerson = { slug: string; name: string; image: string | null };

/** A milestone with the legends it links to resolved (missing ones dropped). */
export type ResolvedMilestone = Milestone & { people: MilestonePerson[] };

export function withPeople(milestones: Milestone[], legends: MilestonePerson[]): ResolvedMilestone[] {
  const people = new Map(legends.map((l) => [l.slug, { slug: l.slug, name: l.name, image: l.image }]));
  return milestones.map((m) => ({ ...m, people: m.legends.flatMap((slug) => (people.has(slug) ? [people.get(slug)!] : [])) }));
}
