/**
 * Moments that shaped computing, shown on the timeline between the legends' birth years and on
 * each legend's page. `legends` are slugs; ones missing from the database are simply not linked.
 */
import { slugify } from "@/lib/slug";

export type MilestoneKind = "machine" | "paper" | "language" | "software" | "company" | "moment";

export type Milestone = {
  slug: string;
  year: number;
  title: string;
  /** One line for cards. */
  detail: string;
  /** Why it mattered, for the milestone's own page. */
  why: string;
  kind: MilestoneKind;
  legends: string[];
};

export const MILESTONE_KINDS: Record<MilestoneKind, string> = {
  machine: "Machine",
  paper: "Paper",
  language: "Language",
  software: "Software",
  company: "Company",
  moment: "Moment",
};

const DATA: Omit<Milestone, "slug">[] = [
  { year: 1837, kind: "machine", title: "The Analytical Engine", detail: "Babbage describes a general-purpose mechanical computer with memory and a mill.", why: "It was never finished, but separating memory (the store) from processing (the mill) and programming it with punched cards anticipated the design of modern computers by a century.", legends: ["charles-babbage"] },
  { year: 1843, kind: "paper", title: "The first published program", detail: "Lovelace's notes on the Analytical Engine include an algorithm for Bernoulli numbers.", why: "It is the earliest published algorithm written for a machine, and Lovelace saw that such a machine could work with symbols, not just numbers.", legends: ["ada-lovelace", "charles-babbage"] },
  { year: 1936, kind: "paper", title: "On Computable Numbers", detail: "Turing defines the universal machine and the limits of computation.", why: "The Turing machine became the standard model of what any computer can do, and the paper proved that some problems cannot be solved by any algorithm.", legends: ["alan-turing"] },
  { year: 1937, kind: "paper", title: "Logic meets circuits", detail: "Shannon's master's thesis shows Boolean algebra can design switching circuits.", why: "Treating switches as true-or-false logic turned circuit design into mathematics, and every digital chip is built on that idea.", legends: ["claude-shannon"] },
  { year: 1941, kind: "machine", title: "The Z3", detail: "Zuse completes the first working programmable, fully automatic digital computer.", why: "Built from telephone relays, it proved that a binary, program-controlled calculating machine could work reliably.", legends: ["konrad-zuse"] },
  { year: 1942, kind: "paper", title: "Frequency hopping patented", detail: "Lamarr and George Antheil patent a secret communication system, a forerunner of spread spectrum.", why: "Jumping between frequencies makes a signal hard to jam or intercept, an idea that later became part of the spread-spectrum radio used in wireless technology.", legends: ["hedy-lamarr"] },
  { year: 1944, kind: "machine", title: "Colossus", detail: "The first programmable electronic computer helps break German teleprinter codes.", why: "It proved that thousands of vacuum tubes could work together reliably, though it stayed secret for decades and got little credit at the time.", legends: ["tommy-flowers"] },
  { year: 1945, kind: "machine", title: "ENIAC", detail: "The first general-purpose electronic computer is completed; its first programmers are women.", why: "It was far faster than electromechanical machines and showed electronic computing was practical, and its programmers worked out much of what programming would become.", legends: ["john-mauchly", "j-presper-eckert", "jean-bartik"] },
  { year: 1945, kind: "paper", title: "The stored-program design", detail: "Von Neumann's First Draft on the EDVAC describes the architecture computers still use.", why: "Keeping programs in the same memory as data means a computer can be reprogrammed without rewiring it, the basis of nearly every computer since.", legends: ["john-von-neumann"] },
  { year: 1948, kind: "paper", title: "A Mathematical Theory of Communication", detail: "Shannon founds information theory and popularises the bit.", why: "It gave a precise measure of information and the limits of sending it over noisy channels: the foundation of digital communication, compression and error correction.", legends: ["claude-shannon"] },
  { year: 1950, kind: "paper", title: "The imitation game", detail: "Turing asks whether machines can think and proposes what we now call the Turing test.", why: "It turned a philosophical question into a practical test and set the terms of the debate about machine intelligence for decades.", legends: ["alan-turing"] },
  { year: 1951, kind: "machine", title: "UNIVAC I", detail: "The first commercial computer produced in the United States is delivered.", why: "It moved computers out of research labs into business and government, and it famously called the 1952 US presidential election on live television.", legends: ["j-presper-eckert", "john-mauchly", "grace-hopper"] },
  { year: 1952, kind: "software", title: "The A-0 compiler", detail: "Hopper's A-0 turns symbolic code into machine code, an early compiler.", why: "Letting the computer translate code for itself began the move from machine code to programming languages people could read.", legends: ["grace-hopper"] },
  { year: 1956, kind: "moment", title: "“Artificial intelligence” is born", detail: "The Dartmouth workshop gives the field its name.", why: "The workshop brought together the researchers who led the field for decades and gave it the name it still has.", legends: ["john-mccarthy", "claude-shannon"] },
  { year: 1957, kind: "language", title: "FORTRAN", detail: "The first widely used high-level programming language ships for the IBM 704.", why: "It proved compiled code could run nearly as fast as hand-written machine code, which persuaded programmers to adopt high-level languages.", legends: ["john-backus"] },
  { year: 1958, kind: "machine", title: "The integrated circuit", detail: "Kilby demonstrates a working integrated circuit at Texas Instruments.", why: "Putting several components on one piece of semiconductor started the path to chips with billions of transistors.", legends: ["jack-kilby"] },
  { year: 1958, kind: "language", title: "Lisp", detail: "McCarthy creates Lisp, the language of early AI research.", why: "It introduced garbage collection, code as data and other ideas that spread to many later languages.", legends: ["john-mccarthy"] },
  { year: 1959, kind: "machine", title: "The planar integrated circuit", detail: "Noyce's silicon chip design makes integrated circuits practical to manufacture.", why: "The planar process made chips reliable and cheap to mass-produce, and chips are still made that way.", legends: ["robert-noyce"] },
  { year: 1959, kind: "language", title: "COBOL", detail: "A business language shaped by Hopper's ideas; it still runs banks today.", why: "Its English-like code let businesses automate their records and accounts, and huge amounts of it are still in use.", legends: ["grace-hopper"] },
  { year: 1959, kind: "paper", title: "Dijkstra's algorithm", detail: "A short paper gives the classic method for shortest paths in a graph.", why: "It is taught in every algorithms course and still runs inside route planners and network routing protocols.", legends: ["edsger-dijkstra"] },
  { year: 1961, kind: "paper", title: "Quicksort", detail: "Hoare publishes the sorting algorithm still found in standard libraries.", why: "Its divide-and-conquer approach makes it one of the fastest general-purpose sorting methods in practice.", legends: ["tony-hoare"] },
  { year: 1962, kind: "moment", title: "John Glenn's orbit", detail: "Glenn asks Johnson to check the computer's orbit calculations before Friendship 7 flies.", why: "It shows the trust NASA placed in its human computers as electronic machines took over their work.", legends: ["katherine-johnson"] },
  { year: 1962, kind: "paper", title: "The AVL tree", detail: "Adelson-Velsky and Landis invent the first self-balancing binary search tree.", why: "A balanced tree guarantees fast searches, and the idea led to the balanced trees inside today's databases and standard libraries.", legends: ["georgy-adelson-velsky"] },
  { year: 1963, kind: "software", title: "Sketchpad", detail: "Draw on a screen with a light pen: the start of computer graphics and GUIs.", why: "Drawing and moving objects directly on a screen inspired graphical user interfaces and computer-aided design.", legends: ["ivan-sutherland"] },
  { year: 1964, kind: "machine", title: "The CDC 6600", detail: "Cray's design is the fastest computer in the world: the first supercomputer.", why: "It started the supercomputer industry and showed that clever design, not just faster parts, could multiply a computer's speed.", legends: ["seymour-cray"] },
  { year: 1965, kind: "paper", title: "Moore's law", detail: "Moore predicts the number of components on a chip will keep doubling.", why: "The prediction held for decades and became a target the chip industry planned around, driving the steady fall in the cost of computing.", legends: ["gordon-moore"] },
  { year: 1968, kind: "moment", title: "The Mother of All Demos", detail: "Engelbart shows the mouse, hypertext, windows and video calls in one 90-minute demo.", why: "In one afternoon it showed much of what personal computing would later deliver, from the mouse to editing a document together.", legends: ["douglas-engelbart"] },
  { year: 1968, kind: "company", title: "Intel is founded", detail: "Noyce and Moore leave Fairchild to start Intel.", why: "Intel went on to make the first commercial microprocessor and the x86 chips at the heart of most personal computers.", legends: ["robert-noyce", "gordon-moore"] },
  { year: 1968, kind: "paper", title: "The Art of Computer Programming", detail: "Volume 1 of Knuth's still-unfinished masterwork is published.", why: "Its rigorous analysis of algorithms helped define computer science as a discipline, and Knuth created TeX to typeset it.", legends: ["donald-knuth"] },
  { year: 1969, kind: "software", title: "Apollo 11 lands", detail: "Hamilton's team's flight software handles overloads during the Moon landing.", why: "The software's priority scheduling kept the guidance computer working through alarms during the descent, and Hamilton's approach helped establish software engineering as a discipline.", legends: ["margaret-hamilton"] },
  { year: 1969, kind: "software", title: "Unix", detail: "Thompson and Ritchie start Unix at Bell Labs.", why: "Its small tools, simple files and portability shaped Linux, macOS, Android and most of the servers on the internet.", legends: ["ken-thompson", "dennis-ritchie"] },
  { year: 1970, kind: "paper", title: "The relational model", detail: "Codd's paper lays the foundation for SQL databases.", why: "Storing data in tables and asking questions with logic, not pointers, became the basis of SQL and most databases in use today.", legends: ["edgar-f-codd"] },
  { year: 1970, kind: "language", title: "Pascal", detail: "Wirth releases a language designed for teaching structured programming.", why: "It taught structured programming to a generation of students and influenced languages such as Modula-2, Ada and Delphi.", legends: ["niklaus-wirth"] },
  { year: 1971, kind: "machine", title: "The Intel 4004", detail: "The first commercial microprocessor puts a CPU on a single chip.", why: "A whole processor on one chip made computers small and cheap enough to put into anything, leading to the personal computer.", legends: ["federico-faggin"] },
  { year: 1972, kind: "language", title: "C", detail: "Ritchie creates C, and Unix is soon rewritten in it.", why: "It was close enough to the hardware to write operating systems yet portable across machines, and its syntax lives on in C++, Java, JavaScript and many more.", legends: ["dennis-ritchie"] },
  { year: 1972, kind: "language", title: "Smalltalk", detail: "Kay's group at Xerox PARC builds the language that defined object-oriented programming.", why: "Its objects, messages and graphical environment shaped object-oriented programming and the windowed interfaces we still use.", legends: ["alan-kay"] },
  { year: 1974, kind: "paper", title: "TCP/IP", detail: "Cerf and Kahn publish the protocol that becomes the basis of the internet.", why: "A shared protocol let separate networks join into one internet, and it still carries almost all internet traffic.", legends: ["vint-cerf", "bob-kahn"] },
  { year: 1975, kind: "company", title: "Microsoft is founded", detail: "Gates and Paul Allen start writing software for the Altair 8800.", why: "Selling software on its own became a huge business, and Microsoft's operating systems later ran most personal computers.", legends: ["bill-gates"] },
  { year: 1975, kind: "paper", title: "The k-d tree", detail: "Bentley introduces a data structure for searching points in space.", why: "It made nearest-neighbour and range searches fast, and it is still used in graphics, mapping and machine learning.", legends: ["jon-bentley"] },
  { year: 1976, kind: "paper", title: "New Directions in Cryptography", detail: "Diffie and Hellman introduce public-key key exchange.", why: "For the first time two parties could agree on a secret over a public channel, which made secure communication on the internet possible.", legends: ["whitfield-diffie"] },
  { year: 1976, kind: "company", title: "Apple is founded", detail: "Jobs and Wozniak sell the hand-built Apple I.", why: "The Apple II that followed was one of the first successful mass-market personal computers.", legends: ["steve-jobs", "steve-wozniak"] },
  { year: 1977, kind: "paper", title: "RSA", detail: "Rivest, Shamir and Adleman publish the public-key cryptosystem used across the web.", why: "It made public-key encryption and digital signatures practical, securing web traffic and software updates for decades.", legends: ["ronald-rivest"] },
  { year: 1978, kind: "paper", title: "The C Programming Language", detail: "Kernighan and Ritchie's book becomes the language's de facto standard.", why: "Its clear, short examples, starting with “hello, world”, set the style for programming books ever since.", legends: ["brian-kernighan", "dennis-ritchie"] },
  { year: 1978, kind: "paper", title: "Time, clocks and ordering", detail: "Lamport shows how to order events in a distributed system without a shared clock.", why: "Logical clocks became a foundation of distributed systems, from replicated databases to the cloud.", legends: ["leslie-lamport"] },
  { year: 1981, kind: "paper", title: "The transaction concept", detail: "Gray sets out the ideas behind reliable database transactions.", why: "All-or-nothing transactions let banks, shops and airlines trust their databases even when things fail.", legends: ["jim-gray"] },
  { year: 1983, kind: "software", title: "The GNU Project", detail: "Stallman announces a free Unix-like operating system and the free software movement follows.", why: "Its tools and the GPL licence, combined with the Linux kernel, gave the world a complete free operating system.", legends: ["richard-stallman"] },
  { year: 1985, kind: "language", title: "C++", detail: "Stroustrup's “C with Classes” gets its first commercial release.", why: "It added classes and abstraction to C without giving up speed, and it still powers browsers, games and operating systems.", legends: ["bjarne-stroustrup"] },
  { year: 1985, kind: "paper", title: "The Spanning Tree Protocol", detail: "Perlman's algorithm lets Ethernet networks grow without loops.", why: "It lets networks include backup links without traffic looping forever, keeping office and data-centre networks running.", legends: ["radia-perlman"] },
  { year: 1985, kind: "software", title: "Windows 1.0", detail: "Microsoft ships its first graphical operating environment.", why: "It was modest at first, but it began the Windows line that went on to run most of the world's personal computers.", legends: ["bill-gates"] },
  { year: 1987, kind: "paper", title: "The substitution principle", detail: "Liskov's keynote on data abstraction gives the L in SOLID.", why: "It gives a simple test for when a subtype can safely stand in for its parent, a core rule of object-oriented design.", legends: ["barbara-liskov"] },
  { year: 1989, kind: "paper", title: "The World Wide Web", detail: "Berners-Lee proposes a hypertext system at CERN.", why: "Links, URLs and HTML on top of the internet made information easy to publish and find, and the web was given away royalty-free.", legends: ["tim-berners-lee"] },
  { year: 1991, kind: "software", title: "Linux", detail: "Torvalds announces his “just a hobby” operating system kernel.", why: "Built in the open by thousands of contributors, it now runs most servers, Android phones and the world's fastest supercomputers.", legends: ["linus-torvalds"] },
  { year: 1991, kind: "language", title: "Python", detail: "Van Rossum releases the first version of Python.", why: "Its readable syntax made it a favourite for teaching and scripting, and later the main language of data science and machine learning.", legends: ["guido-van-rossum"] },
  { year: 1993, kind: "software", title: "Mosaic", detail: "The browser that shows images inline brings the web to everyone.", why: "An easy, graphical browser turned the web from an academic tool into something everyone wanted to use.", legends: ["marc-andreessen"] },
  { year: 1993, kind: "company", title: "Nvidia is founded", detail: "Huang co-founds a graphics chip company that later powers modern AI.", why: "Its graphics processors, built for games, turned out to be ideal for training neural networks.", legends: ["jensen-huang"] },
  { year: 1995, kind: "language", title: "Java", detail: "“Write once, run anywhere” arrives from Sun Microsystems.", why: "Running on a virtual machine meant the same program worked on any system, and it became a mainstay of business software and Android apps.", legends: ["james-gosling"] },
  { year: 1995, kind: "language", title: "JavaScript", detail: "Eich builds the first version in about ten days for Netscape.", why: "It became the one language every browser runs, and so the language of the interactive web.", legends: ["brendan-eich"] },
  { year: 1995, kind: "language", title: "Ruby", detail: "Matsumoto releases a language designed for programmer happiness.", why: "Its focus on making programmers happy inspired Ruby on Rails, which shaped how web applications were built in the 2000s.", legends: ["yukihiro-matsumoto"] },
  { year: 1998, kind: "company", title: "Google is founded", detail: "Page and Brin turn their PageRank research into a company.", why: "Ranking pages by the links pointing to them made web search far more useful, and Google became the web's front door.", legends: ["larry-page", "sergey-brin"] },
  { year: 1998, kind: "paper", title: "LeNet-5", detail: "Convolutional networks read handwritten digits on bank cheques.", why: "It showed convolutional neural networks could read real-world images reliably, the design behind modern computer vision.", legends: ["yann-lecun", "yoshua-bengio"] },
  { year: 2000, kind: "language", title: "C#", detail: "Hejlsberg leads the design of Microsoft's flagship language.", why: "It became the main language of Microsoft's .NET platform, used for business software, games and web services.", legends: ["anders-hejlsberg"] },
  { year: 2001, kind: "software", title: "Wikipedia", detail: "The free encyclopedia anyone can edit goes online.", why: "Open, volunteer editing built the largest encyclopedia in history and made reference knowledge free for everyone.", legends: ["jimmy-wales"] },
  { year: 2005, kind: "software", title: "Git", detail: "Torvalds writes a version control system for the Linux kernel in a few weeks.", why: "Its fast, distributed design became the standard for version control and made platforms like GitHub possible.", legends: ["linus-torvalds"] },
  { year: 2007, kind: "moment", title: "The iPhone", detail: "Jobs unveils a phone, an iPod and an internet communicator in one device.", why: "A touchscreen phone with a full web browser, followed by the App Store, began the smartphone era.", legends: ["steve-jobs"] },
  { year: 2008, kind: "software", title: "Android", detail: "The first Android phone goes on sale.", why: "As an open platform used by many phone makers, it became the most widely used operating system in the world.", legends: ["andy-rubin"] },
  { year: 2009, kind: "paper", title: "ImageNet", detail: "Li's labelled image dataset becomes the benchmark that kick-starts deep learning.", why: "A huge labelled dataset and its yearly challenge gave researchers a shared goal, and it was where deep learning first won decisively.", legends: ["fei-fei-li"] },
  { year: 2009, kind: "software", title: "Node.js", detail: "Dahl brings JavaScript to the server.", why: "It let developers use one language in the browser and on the server, and its package ecosystem grew into one of the largest anywhere.", legends: ["ryan-dahl"] },
  { year: 2010, kind: "company", title: "DeepMind is founded", detail: "Hassabis co-founds a lab aiming to solve intelligence.", why: "Its research combined deep learning with reinforcement learning and led to AlphaGo and AlphaFold.", legends: ["demis-hassabis"] },
  { year: 2012, kind: "moment", title: "AlexNet", detail: "Hinton's students win ImageNet by a huge margin, and deep learning takes off.", why: "Its leap in accuracy, trained on graphics chips, convinced the field that deep neural networks worked and started today's AI boom.", legends: ["geoffrey-hinton"] },
  { year: 2012, kind: "language", title: "TypeScript", detail: "Hejlsberg's typed superset of JavaScript is released.", why: "Optional types made large JavaScript codebases easier to maintain, and it became one of the most used languages.", legends: ["anders-hejlsberg"] },
  { year: 2014, kind: "company", title: "Lisa Su leads AMD", detail: "Su becomes CEO and begins one of tech's great turnarounds.", why: "AMD's new chip designs under her leadership made it a strong competitor again in PCs, servers and supercomputers.", legends: ["lisa-su"] },
  { year: 2016, kind: "moment", title: "AlphaGo beats Lee Sedol", detail: "A program defeats a world champion at Go, a decade earlier than expected.", why: "Go was seen as too intuitive for computers, so the win showed what deep learning combined with search could do.", legends: ["demis-hassabis"] },
  { year: 2020, kind: "moment", title: "AlphaFold 2", detail: "AI predicts protein structures with near-experimental accuracy.", why: "Predicting a protein's shape from its sequence had been a 50-year-old challenge in biology, and the work shared the 2024 Nobel Prize in Chemistry.", legends: ["demis-hassabis"] },
];

/** A readable slug from the title: "C++" → "c-plus-plus", "Dijkstra's algorithm" → "dijkstras-algorithm". */
export const milestoneSlug = (title: string) =>
  slugify(title.replace(/^the\s+/i, "").replace(/\+\+/g, " plus plus").replace(/#/g, " sharp").replace(/['’]/g, ""));

export const MILESTONES: Milestone[] = DATA.map((m) => ({ ...m, slug: milestoneSlug(m.title) }));

export const getMilestone = (slug: string) => MILESTONES.find((m) => m.slug === slug.toLowerCase());

/** A milestone with its neighbours on the timeline and the nearest others of the same kind (in year order). */
export function milestoneContext(slug: string) {
  const i = MILESTONES.findIndex((m) => m.slug === slug.toLowerCase());
  if (i < 0) return null;
  const milestone = MILESTONES[i]!;
  const sameKind = MILESTONES.filter((m) => m.kind === milestone.kind && m !== milestone)
    .sort((a, b) => Math.abs(a.year - milestone.year) - Math.abs(b.year - milestone.year) || a.year - b.year)
    .slice(0, 3)
    .sort((a, b) => a.year - b.year);
  return { milestone, prev: MILESTONES[i - 1] ?? null, next: MILESTONES[i + 1] ?? null, sameKind };
}

/** Milestones a legend took part in, oldest first. */
export const milestonesFor = (slug: string) => MILESTONES.filter((m) => m.legends.includes(slug));

export type MilestonePerson = { slug: string; name: string; image: string | null };

/** A milestone with the legends it links to resolved (missing ones dropped). */
export type ResolvedMilestone = Milestone & { people: MilestonePerson[] };

export function withPeople(milestones: Milestone[], legends: MilestonePerson[]): ResolvedMilestone[] {
  const people = new Map(legends.map((l) => [l.slug, { slug: l.slug, name: l.name, image: l.image }]));
  return milestones.map((m) => ({ ...m, people: m.legends.flatMap((slug) => (people.has(slug) ? [people.get(slug)!] : [])) }));
}
