import type { Field } from "../../src/lib/constants";

/**
 * Curated content applied by scripts/curate.ts.
 *
 * Dates and birthplaces were checked against Wikidata and Wikipedia (December 2026). Bios are original
 * summaries; each links to its Wikipedia source. Portraits come from Wikimedia Commons under the
 * licence named in `credit`, and are shown with that credit on the legend page.
 *
 * `id` matches an existing production legend; entries without one are new legends.
 * A portrait with placement "gallery" is added after the existing photos instead of becoming the cover.
 */
export type CuratedPortrait = { file: string; credit: string; placement?: "cover" | "gallery" };

export type CuratedLegend = {
  id?: string;
  slug: string;
  name: string;
  born: string;
  died?: string;
  POB: string;
  knownFor: string;
  fields: Field[];
  quote?: string;
  quoteSource?: string;
  sourceUrl: string;
  featured?: boolean;
  bio: string;
  portrait?: CuratedPortrait;
  /** Why a legend has no portrait (no suitable freely licensed photo exists). */
  noPortraitReason?: string;
};

/** Increment when the curated content changes so the script re-applies it. */
export const CURATION_VERSION = 1;

/** Username credited as the author of the newly added legends. */
export const CURATION_AUTHOR = "akay";

const wiki = (title: string) => `https://en.wikipedia.org/wiki/${title}`;

export const CURATED: CuratedLegend[] = [
  // ---------------------------------------------------------------- existing legends
  {
    id: "6197f0cbacbb330015f4c9e2",
    slug: "alan-turing",
    name: "Alan Turing",
    born: "1912-06-23",
    died: "1954-06-07",
    POB: "Maida Vale, London, England",
    knownFor: "Father of theoretical computer science and AI",
    fields: ["Algorithms & Theory", "Artificial Intelligence", "Mathematics", "Cryptography & Security"],
    quote: "We can only see a short distance ahead, but we can see plenty there that needs to be done.",
    quoteSource: "Computing Machinery and Intelligence, 1950",
    sourceUrl: wiki("Alan_Turing"),
    featured: true,
    portrait: { file: "Alan Turing (1951) (crop).jpg", credit: "Elliott & Fry · Public domain" },
    bio: `Alan Turing gave computing its mathematical foundations. In his 1936 paper "On Computable Numbers" he described an abstract machine that could carry out any procedure that can be written down step by step. That idea, now called the Turing machine, still defines what it means for a problem to be computable.

During the Second World War he worked at Bletchley Park, where he led the team attacking German naval Enigma messages and designed the electromechanical Bombe that sped up codebreaking. After the war he produced a detailed design for a stored-program computer, the Automatic Computing Engine, and later worked on early computers at the University of Manchester.

In 1950 he asked whether machines can think and proposed the "imitation game", known today as the Turing test. He also pioneered mathematical biology. Turing was prosecuted in 1952 for homosexual acts and died in 1954. He received a posthumous royal pardon in 2013, and the field's highest honour, the Turing Award, bears his name.`,
  },
  {
    id: "6197f34aacbb330015f4c9e6",
    slug: "linus-torvalds",
    name: "Linus Torvalds",
    born: "1969-12-28",
    POB: "Helsinki, Finland",
    knownFor: "Created the Linux kernel and Git",
    fields: ["Operating Systems", "Open Source"],
    quote: "Talk is cheap. Show me the code.",
    quoteSource: "Linux kernel mailing list, 2000",
    sourceUrl: wiki("Linus_Torvalds"),
    portrait: { file: "Lc3 2018 (263682303) (cropped).jpeg", credit: "Lf Asia · CC BY 3.0" },
    bio: `Linus Torvalds started Linux in 1991 as a hobby project while studying computer science at the University of Helsinki. He announced it on Usenet, released the source code, and soon adopted the GNU General Public License so that anyone could use and improve it.

Thousands of developers and companies joined in, and Linux grew into the kernel behind most of the world's servers, the world's fastest supercomputers, countless embedded devices and, through Android, billions of phones. Torvalds still coordinates kernel development, merging changes from maintainers around the world.

In 2005, after the kernel project lost free access to its version-control tool, he wrote Git in a matter of weeks. Its fast, distributed design made it the standard way software is versioned and shared, and the foundation of services such as GitHub and GitLab.`,
  },
  {
    id: "61a1d34145543800154993be",
    slug: "bill-gates",
    name: "Bill Gates",
    born: "1955-10-28",
    POB: "Seattle, Washington, USA",
    knownFor: "Co-founded Microsoft and put a PC on every desk",
    fields: ["Entrepreneurship", "Operating Systems"],
    quote: "Your most unhappy customers are your greatest source of learning.",
    quoteSource: "Business @ the Speed of Thought, 1999",
    sourceUrl: wiki("Bill_Gates"),
    portrait: {
      file: "Bill Gates at the European Commission - 2025 - P067383-987995 (cropped).jpg",
      credit: "Bogdan Hoyaux / European Union · CC BY 4.0",
    },
    bio: `William Henry "Bill" Gates III co-founded Microsoft with his childhood friend Paul Allen in 1975, after the two wrote a BASIC interpreter for the Altair 8800, one of the first personal computers. He left Harvard to run the young company.

In 1980 Microsoft agreed to supply the operating system for IBM's upcoming personal computer while keeping the right to license MS-DOS to other manufacturers. That decision made Microsoft the dominant software company of the PC era, followed by Windows and the Office suite. Gates was chief executive until 2000.

He then devoted himself to philanthropy. The Gates Foundation, created with Melinda French Gates, has spent tens of billions of dollars on global health, vaccines, sanitation and education, and Gates co-founded the Giving Pledge, which asks the world's wealthiest people to give away at least half of their wealth.`,
  },
  {
    id: "61a1d4b845543800154993c1",
    slug: "guido-van-rossum",
    name: "Guido van Rossum",
    born: "1956-01-31",
    POB: "Haarlem, Netherlands",
    knownFor: "Created the Python programming language",
    fields: ["Programming Languages", "Open Source"],
    quote: "Code is read much more often than it is written.",
    quoteSource: "PEP 8, Style Guide for Python Code",
    sourceUrl: wiki("Guido_van_Rossum"),
    portrait: { file: "Guido van Rossum in PyConUS24 (cropped).jpg", credit: "Kushal Das · CC BY-SA 4.0" },
    bio: `Guido van Rossum began writing Python over the Christmas holidays of 1989 while working at the Centrum Wiskunde & Informatica (CWI) in Amsterdam. He wanted a language that was easy to read, quick to write and good at gluing existing tools together, and published the first release in 1991.

Python's clean, indentation-based syntax and large standard library made it popular for teaching, scripting and the web, and later the default language of data science and machine learning. Van Rossum led its development as "benevolent dictator for life" until 2018, when he stepped back and handed decisions to an elected steering council.

He has worked at Google, Dropbox and, since 2020, Microsoft, where he has focused on making the standard Python interpreter faster.`,
  },
  {
    id: "61a1d5d545543800154993c4",
    slug: "james-gosling",
    name: "James Gosling",
    born: "1955-05-19",
    POB: "Calgary, Alberta, Canada",
    knownFor: "Father of the Java programming language",
    fields: ["Programming Languages"],
    sourceUrl: wiki("James_Gosling"),
    portrait: { file: "James Gosling 2008.jpg", credit: "Peter Campbell · CC BY-SA 4.0" },
    bio: `James Gosling led the team at Sun Microsystems that created Java. The project began in 1991 as a language for consumer electronics, code-named Oak, and was released as Java in 1995 with the promise "write once, run anywhere".

Java programs compile to bytecode that runs on the Java Virtual Machine, so the same program works on any system with a JVM. With automatic memory management and a large standard library, Java became a mainstay of enterprise software, servers, Android apps and university courses.

Before Java, Gosling wrote an early Unix version of the Emacs editor and designed the NeWS window system. He later worked at Liquid Robotics and Amazon Web Services, and was made an Officer of the Order of Canada in 2007.`,
  },
  {
    id: "61a1d6c145543800154993c7",
    slug: "tim-berners-lee",
    name: "Tim Berners-Lee",
    born: "1955-06-08",
    POB: "London, England",
    knownFor: "Invented the World Wide Web",
    fields: ["Web & Internet"],
    quote: "This is for everyone.",
    quoteSource: "London 2012 Olympic opening ceremony",
    sourceUrl: wiki("Tim_Berners-Lee"),
    featured: true,
    portrait: { file: "LS3 4919 (cropped).jpg", credit: "Web Summit · CC BY 2.0" },
    bio: `While working at CERN in 1989, Tim Berners-Lee proposed a system of linked documents to help physicists share information across different computers. By the end of 1990 he had written the first web browser and editor, the first web server, and the first versions of HTML, HTTP and URLs.

CERN released the Web's technology into the public domain in 1993, so anyone could build on it without paying royalties, and the Web spread across the world within a few years. In 1994 Berners-Lee founded the World Wide Web Consortium (W3C) to develop open standards for it.

He has since campaigned for an open web that respects its users, co-founding the World Wide Web Foundation and the Solid project for personal data stores. He was knighted in 2004 and received the Turing Award in 2016.`,
  },
  {
    id: "61a1d80c45543800154993ca",
    slug: "bjarne-stroustrup",
    name: "Bjarne Stroustrup",
    born: "1950-12-30",
    POB: "Aarhus, Denmark",
    knownFor: "Designed and implemented C++",
    fields: ["Programming Languages"],
    quote: "There are only two kinds of languages: the ones people complain about and the ones nobody uses.",
    quoteSource: "Bjarne Stroustrup's FAQ",
    sourceUrl: wiki("Bjarne_Stroustrup"),
    portrait: { file: "Bjarne Stroustrup (2013).jpg", credit: "ICPCNews · CC BY 2.0" },
    bio: `Bjarne Stroustrup created C++. Working at Bell Labs in 1979, he began adding classes to the C language so that he could write programs that were both efficient and well organised. "C with Classes" was renamed C++ in 1983 and released commercially in 1985, together with his book The C++ Programming Language.

C++ combines low-level control over memory and hardware with abstractions such as classes and templates. It became the language of operating system components, browsers, databases, game engines, trading systems and much of the software where performance matters most.

Stroustrup has stayed closely involved in the language's ISO standardisation. He has taught at Texas A&M University and Columbia University, and spent several years at Morgan Stanley.`,
  },
  {
    id: "61a84d37707776001590cd03",
    slug: "ada-lovelace",
    name: "Ada Lovelace",
    born: "1815-12-10",
    died: "1852-11-27",
    POB: "London, England",
    knownFor: "Published the first computer program",
    fields: ["Algorithms & Theory", "Mathematics"],
    quote: "The Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.",
    quoteSource: "Notes on the Analytical Engine, 1843",
    sourceUrl: wiki("Ada_Lovelace"),
    featured: true,
    portrait: {
      file: "Ada Byron daguerreotype by Antoine Claudet 1843 or 1850 - cropped.png",
      credit: "Antoine Claudet · Public domain",
    },
    bio: `Augusta Ada King, Countess of Lovelace, was a mathematician and the daughter of the poet Lord Byron. Encouraged by her mother to study mathematics, she met Charles Babbage in 1833 and became fascinated by his designs for calculating machines.

In 1843 she translated the Italian engineer Luigi Menabrea's article about Babbage's proposed Analytical Engine and added her own notes, roughly three times longer than the original. Note G set out step by step how the engine could compute Bernoulli numbers, and is often called the first published computer program.

Her notes also argued that such a machine could manipulate any symbols, not just numbers, and might one day compose music, an idea far ahead of its time. She died in 1852 at the age of 36. The Ada programming language and Ada Lovelace Day are named in her honour.`,
  },
  {
    id: "61a8523f707776001590cd06",
    slug: "sergey-brin",
    name: "Sergey Brin",
    born: "1973-08-21",
    POB: "Moscow, Russia",
    knownFor: "Co-founded Google",
    fields: ["Web & Internet", "Entrepreneurship", "Algorithms & Theory"],
    sourceUrl: wiki("Sergey_Brin"),
    portrait: { file: "Sergey Brin DC Summit 2026 (cropped).jpg", credit: "The White House · Public domain" },
    bio: `Sergey Brin was born in Moscow and emigrated to the United States with his family at the age of six. He studied mathematics and computer science at the University of Maryland before starting a PhD at Stanford, where he met Larry Page.

Together they built a search engine that ranked web pages by the links pointing to them, an approach they called PageRank, which returned far more useful results than simple keyword matching. They founded Google in 1998 in a friend's garage in Menlo Park.

Brin later led Google X, the company's lab for ambitious projects such as self-driving cars, and was president of its parent company, Alphabet, until 2019. He has since returned to work on Google's AI efforts.`,
  },
  {
    id: "61a853ea707776001590cd0c",
    slug: "marc-andreessen",
    name: "Marc Andreessen",
    born: "1971-07-09",
    POB: "Cedar Falls, Iowa, USA",
    knownFor: "Co-created Mosaic and co-founded Netscape",
    fields: ["Web & Internet", "Entrepreneurship"],
    quote: "Software is eating the world.",
    quoteSource: "The Wall Street Journal, 2011",
    sourceUrl: wiki("Marc_Andreessen"),
    portrait: { file: "Marc Andreessen-9 (cropped).jpg", credit: "JD Lasica · CC BY 2.0" },
    bio: `As an undergraduate at the University of Illinois, Marc Andreessen co-wrote Mosaic at the National Center for Supercomputing Applications. Released in 1993, it showed images alongside text and was easy to install, and it opened the Web to ordinary users.

In 1994 he co-founded Netscape with Jim Clark. Its Navigator browser quickly dominated the market, and the company's 1995 stock market debut helped launch the commercial internet boom. He later co-founded Loudcloud, which became Opsware, and the social platform Ning.

In 2009 he co-founded the venture capital firm Andreessen Horowitz with Ben Horowitz, backing many of the next generation of technology companies. His 2011 essay "Why Software Is Eating the World" became one of the defining arguments of the decade.`,
  },
  {
    id: "61a855af707776001590cd0f",
    slug: "ryan-dahl",
    name: "Ryan Dahl",
    born: "1981-01-22",
    POB: "San Diego, California, USA",
    knownFor: "Created Node.js and Deno",
    fields: ["Web & Internet", "Open Source"],
    sourceUrl: wiki("Ryan_Dahl"),
    portrait: { file: "Ryan Dahl.jpg", credit: "David Calhoun · CC BY 2.0", placement: "gallery" },
    bio: `Ryan Dahl studied mathematics at UC San Diego and began graduate work in algebraic topology at the University of Rochester before leaving to work on web software. Frustrated by how servers handled many slow connections at once, he looked for a better model.

In 2009 he released Node.js, which pairs Google's V8 JavaScript engine with an event loop and non-blocking input and output. It let developers write fast network servers in JavaScript, the language they already used in the browser, and its package registry, npm, grew into the largest software ecosystem in the world.

In 2018 he gave a talk on the design decisions he regretted in Node and started Deno, a runtime with secure defaults and built-in TypeScript support. He co-founded the company Deno Land to develop it.`,
  },
  {
    id: "61a8597e707776001590cd12",
    slug: "andy-rubin",
    name: "Andy Rubin",
    born: "1963-03-13",
    POB: "Chappaqua, New York, USA",
    knownFor: "Co-founded Android",
    fields: ["Operating Systems", "Entrepreneurship"],
    sourceUrl: wiki("Andy_Rubin"),
    portrait: {
      file: "2008 Google Developer Day in Japan - Andy Rubin.jpg",
      credit: "Yoichiro Akiyama · CC BY-SA 2.0",
      placement: "gallery",
    },
    bio: `Andy Rubin began his career at Carl Zeiss and Apple, then worked at General Magic, a pioneering but short-lived maker of handheld communicators. In 2000 he co-founded Danger, whose Hiptop phone, sold as the T-Mobile Sidekick, was an early internet-connected smartphone.

In 2003 he co-founded Android Inc. to build an open operating system for mobile phones. Google acquired the company in 2005, and Rubin led the development of Android, which shipped on its first commercial phone in 2008.

Android went on to become the most widely used operating system in the world. Rubin left Google in 2014 and founded the incubator Playground Global and the phone maker Essential.`,
  },
  {
    id: "61a85bd5707776001590cd14",
    slug: "ken-thompson",
    name: "Ken Thompson",
    born: "1943-02-04",
    POB: "New Orleans, Louisiana, USA",
    knownFor: "Co-created Unix, B and Go",
    fields: ["Operating Systems", "Programming Languages"],
    quote: "When in doubt, use brute force.",
    quoteSource: "as quoted in The Art of Unix Programming",
    sourceUrl: wiki("Ken_Thompson"),
    bio: `Ken Thompson spent most of his career at Bell Labs. In 1969, working with Dennis Ritchie, he wrote the first version of the Unix operating system, initially on a little-used PDP-7 minicomputer.

Unix's small, composable tools, hierarchical file system and portability shaped almost every operating system that followed, including Linux and macOS. Thompson also created the B programming language, the direct predecessor of Ritchie's C, wrote early regular-expression tools, and co-built the Belle chess machine.

In 1992 he and Rob Pike designed the UTF-8 text encoding, now used by nearly every web page. At Google he co-designed the Go programming language, released in 2009. He shared the 1983 Turing Award with Ritchie.`,
  },
  {
    id: "61e27fcd2987ae0016db874a",
    slug: "georgy-adelson-velsky",
    name: "Georgy Adelson-Velsky",
    born: "1922-01-08",
    died: "2014-04-26",
    POB: "Samara, Russia",
    knownFor: "Co-invented the AVL tree",
    fields: ["Algorithms & Theory", "Mathematics"],
    sourceUrl: wiki("Georgy_Adelson-Velsky"),
    bio: `Georgy Adelson-Velsky was a Soviet and later Israeli mathematician and computer scientist. Trained in pure mathematics in Moscow, he turned to computing as the first Soviet computers were being built.

In 1962, with Evgenii Landis, he published the AVL tree, named after their initials. It was the first self-balancing binary search tree: it keeps lookups, insertions and deletions fast no matter what order the data arrives in, and it remains a standard topic in every algorithms course.

He was also a pioneer of computer chess and co-developed Kaissa, which won the first World Computer Chess Championship in 1974. He later settled in Israel, where he died in 2014.`,
  },
  {
    id: "61e2820a2987ae0016db874c",
    slug: "john-mccarthy",
    name: "John McCarthy",
    born: "1927-09-04",
    died: "2011-10-24",
    POB: "Boston, Massachusetts, USA",
    knownFor: 'Coined "artificial intelligence" and created Lisp',
    fields: ["Artificial Intelligence", "Programming Languages"],
    sourceUrl: wiki("John_McCarthy_(computer_scientist)"),
    portrait: { file: "John McCarthy Stanford.jpg", credit: "null0 · CC BY-SA 2.0" },
    bio: `John McCarthy coined the term "artificial intelligence" in the proposal for the 1956 Dartmouth workshop, the meeting usually seen as the founding of the field. He spent his career arguing that machines could be made to reason using formal logic.

In 1958 he designed Lisp, one of the oldest programming languages still in use. Lisp introduced ideas such as garbage collection and treating code as data, and it became the main language of AI research for decades.

McCarthy also helped invent time-sharing, which let many people use one computer at the same time, and in 1963 founded the Stanford Artificial Intelligence Laboratory. He received the Turing Award in 1971.`,
  },
  {
    id: "61f81d451c169200169e6dad",
    slug: "jon-bentley",
    name: "Jon Bentley",
    born: "1953-02-20",
    POB: "Long Beach, California, USA",
    knownFor: "Wrote Programming Pearls; invented the k-d tree",
    fields: ["Algorithms & Theory", "Software Engineering"],
    sourceUrl: wiki("Jon_Bentley_(computer_scientist)"),
    bio: `Jon Bentley is a computer scientist known for making algorithms practical and memorable. As a student in 1975 he invented the k-d tree, a data structure for fast searches in multi-dimensional space that is still used in graphics, databases and machine learning.

He taught at Carnegie Mellon University and worked for many years at Bell Labs. His "Programming Pearls" columns in Communications of the ACM, collected into the books Programming Pearls and More Programming Pearls, showed how careful problem framing, quick estimates and clean algorithm design lead to elegant, fast programs.

With Doug McIlroy he wrote an influential paper on engineering a sort function, the basis of the quicksort used in many standard libraries. He received the Dr. Dobb's Excellence in Programming award in 2004.`,
  },
  {
    id: "621f3b173ec66f0016ec839a",
    slug: "richard-stallman",
    name: "Richard Stallman",
    born: "1953-03-16",
    POB: "Manhattan, New York City, USA",
    knownFor: "Launched the GNU Project and free software movement",
    fields: ["Open Source", "Operating Systems"],
    quote: "Free software is a matter of liberty, not price.",
    quoteSource: "What is free software?, GNU Project",
    sourceUrl: wiki("Richard_Stallman"),
    portrait: { file: "Richard Stallman Bologna 2024 abc1.jpg", credit: "Patafisik · CC BY-SA 4.0" },
    bio: `Richard Stallman worked as a programmer at the MIT Artificial Intelligence Laboratory, where sharing code was the norm. As proprietary software spread in the early 1980s, he set out to build a complete operating system that users would be free to run, study, change and share.

He announced the GNU Project in 1983 and founded the Free Software Foundation in 1985. He wrote the GNU General Public License, which uses copyright to keep software and its derivatives free, along with key GNU programs such as the Emacs editor, the GCC compiler and the GDB debugger.

Combined with the Linux kernel, GNU tools form the systems many people simply call Linux. Stallman's writing on software freedom founded the free software movement and shaped the later open source movement.`,
  },
  {
    id: "691f5f4a40f1690062d12491",
    slug: "ronald-rivest",
    name: "Ronald Rivest",
    born: "1947-05-06",
    POB: "Schenectady, New York, USA",
    knownFor: 'The "R" in RSA public-key cryptography',
    fields: ["Cryptography & Security", "Algorithms & Theory"],
    sourceUrl: wiki("Ron_Rivest"),
    portrait: { file: "Ronald L Rivest photo.jpg", credit: "Ronald L. Rivest · CC BY-SA 4.0" },
    bio: `Ron Rivest is a cryptographer and professor at MIT. In 1977, with Adi Shamir and Leonard Adleman, he invented RSA, one of the first practical public-key cryptosystems, which lets people encrypt messages and sign data without first sharing a secret key.

RSA became a foundation of secure communication on the internet, protecting web traffic, email and software updates for decades. The three founded RSA Data Security to commercialise it, and shared the 2002 Turing Award.

Rivest also designed the RC family of ciphers and the MD hash functions, including MD5, and co-wrote the classic textbook Introduction to Algorithms. He has worked extensively on making voting systems secure and verifiable.`,
  },

  // ---------------------------------------------------------------- new legends
  {
    slug: "charles-babbage",
    name: "Charles Babbage",
    born: "1791-12-26",
    died: "1871-10-18",
    POB: "Walworth, London, England",
    knownFor: "Designed the first automatic computing engines",
    fields: ["Hardware", "Mathematics"],
    quote: "I am not able rightly to apprehend the kind of confusion of ideas that could provoke such a question.",
    quoteSource: "Passages from the Life of a Philosopher, 1864",
    sourceUrl: wiki("Charles_Babbage"),
    portrait: { file: "Charles Babbage - 1860.jpg", credit: "Unknown author · Public domain" },
    bio: `Charles Babbage was an English mathematician and inventor who designed the first automatic computing machines. Frustrated by the errors in hand-calculated mathematical tables, he proposed the Difference Engine in 1822, a machine that would calculate and print tables mechanically.

He then conceived a far more ambitious design, the Analytical Engine. It had a "mill" for arithmetic, a "store" for memory, conditional branching and input on punched cards: the essential parts of a general-purpose computer, a century before electronic machines existed.

Neither engine was completed in his lifetime, partly because of funding disputes and the limits of Victorian engineering. His ideas were carried forward by Ada Lovelace's notes, and in 1991 London's Science Museum built a working Difference Engine No. 2 from his original plans.`,
  },
  {
    slug: "grace-hopper",
    name: "Grace Hopper",
    born: "1906-12-09",
    died: "1992-01-01",
    POB: "New York City, USA",
    knownFor: "Built one of the first compilers and shaped COBOL",
    fields: ["Programming Languages", "Software Engineering"],
    sourceUrl: wiki("Grace_Hopper"),
    featured: true,
    portrait: { file: "Commodore Grace M. Hopper, USN (covered).jpg", credit: "James S. Davis, US Navy · Public domain" },
    bio: `Grace Hopper earned a PhD in mathematics from Yale and joined the US Navy Reserve during the Second World War, where she became one of the first programmers of the Harvard Mark I computer.

At the Eckert–Mauchly company, which built the UNIVAC, she developed the A-0 system in 1952, one of the first compilers, and argued that programs should be written in English-like words rather than machine code. Her FLOW-MATIC language was a direct model for COBOL, designed in 1959, which ran much of the world's business and government software for decades.

Hopper returned to the Navy and retired in 1986 as a rear admiral, at the time its oldest serving officer. She popularised the word "debugging" after a moth was found in a relay of the Harvard Mark II, and was posthumously awarded the Presidential Medal of Freedom in 2016.`,
  },
  {
    slug: "john-von-neumann",
    name: "John von Neumann",
    born: "1903-12-28",
    died: "1957-02-08",
    POB: "Budapest, Hungary",
    knownFor: "Defined the stored-program computer architecture",
    fields: ["Hardware", "Mathematics", "Algorithms & Theory"],
    quote: "Anyone who attempts to generate random numbers by deterministic means is, of course, living in a state of sin.",
    quoteSource: "Various Techniques Used in Connection with Random Digits, 1951",
    sourceUrl: wiki("John_von_Neumann"),
    portrait: { file: "JohnvonNeumann-LosAlamos.jpg", credit: "Los Alamos National Laboratory · Attribution" },
    bio: `John von Neumann was a Hungarian-American mathematician whose work ranged from set theory and quantum mechanics to game theory and economics. He moved to the United States in 1930 and became one of the first professors at the Institute for Advanced Study in Princeton.

In 1945 he wrote the First Draft of a Report on the EDVAC, describing a computer that keeps its program in the same memory as its data. This design, known as the von Neumann architecture, became the template for nearly every computer built since. He later led the IAS computer project, whose design was copied by machines around the world.

Von Neumann also worked on the Manhattan Project, pioneered cellular automata and self-reproducing machines, and helped develop the Monte Carlo method for simulating complex systems with random numbers.`,
  },
  {
    slug: "claude-shannon",
    name: "Claude Shannon",
    born: "1916-04-30",
    died: "2001-02-24",
    POB: "Petoskey, Michigan, USA",
    knownFor: "Founded information theory",
    fields: ["Mathematics", "Algorithms & Theory", "Hardware"],
    quote:
      "The fundamental problem of communication is that of reproducing at one point either exactly or approximately a message selected at another point.",
    quoteSource: "A Mathematical Theory of Communication, 1948",
    sourceUrl: wiki("Claude_Shannon"),
    portrait: {
      file: "C.E. Shannon. Tekniska museet 43069 (2x3 crop).jpg",
      credit: "Bell Telephone Laboratories · Public domain",
    },
    bio: `In his 1937 master's thesis at MIT, Claude Shannon showed that Boolean algebra could be used to design and simplify electrical switching circuits, the idea underlying every digital circuit since.

Working at Bell Labs, he published "A Mathematical Theory of Communication" in 1948. The paper founded information theory: it introduced the bit as the unit of information, measured how much any channel can carry, and showed that messages can be sent almost error-free despite noise. It underpins data compression, mobile networks and the internet.

Shannon also put cryptography on a mathematical footing, built Theseus, a maze-solving mechanical mouse, and wrote one of the first papers on programming computers to play chess.`,
  },
  {
    slug: "dennis-ritchie",
    name: "Dennis Ritchie",
    born: "1941-09-09",
    died: "2011-10-12",
    POB: "Bronxville, New York, USA",
    knownFor: "Created C and co-created Unix",
    fields: ["Programming Languages", "Operating Systems"],
    sourceUrl: wiki("Dennis_Ritchie"),
    featured: true,
    portrait: { file: "Dennis Ritchie 2011.jpg", credit: "Denise Panyik-Dale · CC BY 2.0" },
    bio: `Dennis Ritchie joined Bell Labs in 1967, where from 1969 he and Ken Thompson created the Unix operating system.

To make Unix easier to write and to move between machines, Ritchie developed the C programming language in the early 1970s and rewrote much of Unix in it. C's mix of efficiency and portability made it the language of operating systems and embedded software, and the ancestor of C++, Java, C# and many others.

The book he wrote with Brian Kernighan, The C Programming Language (1978), taught generations of programmers. Ritchie shared the 1983 Turing Award with Thompson, and the two received the US National Medal of Technology in 1999. He died in October 2011.`,
  },
  {
    slug: "edsger-dijkstra",
    name: "Edsger W. Dijkstra",
    born: "1930-05-11",
    died: "2002-08-06",
    POB: "Rotterdam, Netherlands",
    knownFor: "Shortest paths, semaphores and structured programming",
    fields: ["Algorithms & Theory", "Programming Languages", "Software Engineering"],
    quote: "Simplicity is prerequisite for reliability.",
    quoteSource: "EWD498, 1975",
    sourceUrl: wiki("Edsger_W._Dijkstra"),
    portrait: { file: "Edsger Wybe Dijkstra.jpg", credit: "Hamilton Richards · CC BY-SA 3.0" },
    bio: `Edsger Dijkstra was one of the first people in the Netherlands to work as a professional programmer. In 1956 he devised the shortest-path algorithm that bears his name, still used today by route planners and network routing protocols.

He co-wrote one of the first ALGOL 60 compilers, built the THE multiprogramming system, and introduced the semaphore for coordinating concurrent processes. His 1968 letter "Go To Statement Considered Harmful" helped launch the structured programming movement.

Dijkstra insisted that programs should be developed together with a proof of their correctness. He shared his thinking in more than a thousand numbered essays, the EWDs, and received the Turing Award in 1972.`,
  },
  {
    slug: "donald-knuth",
    name: "Donald Knuth",
    born: "1938-01-10",
    POB: "Milwaukee, Wisconsin, USA",
    knownFor: "Wrote The Art of Computer Programming; created TeX",
    fields: ["Algorithms & Theory", "Mathematics", "Programming Languages"],
    quote: "Premature optimization is the root of all evil.",
    quoteSource: "Structured Programming with go to Statements, 1974",
    sourceUrl: wiki("Donald_Knuth"),
    portrait: { file: "Donald Ervin Knuth (cropped).jpg", credit: "Alex Handy · CC BY-SA 2.0" },
    bio: `Donald Knuth is often called the father of the analysis of algorithms. In 1962 he began writing The Art of Computer Programming, a rigorous, encyclopaedic study of algorithms whose volumes are still being written and are regarded as the field's definitive reference.

Unhappy with how his books were typeset, he spent much of the late 1970s and 1980s creating TeX and METAFONT, which remain the standard for typesetting mathematics and scientific papers. He also introduced literate programming, which treats programs as works written for people to read.

Knuth is professor emeritus at Stanford University. He received the Turing Award in 1974, and famously sends a reward cheque to anyone who finds an error in his books.`,
  },
  {
    slug: "margaret-hamilton",
    name: "Margaret Hamilton",
    born: "1936-08-17",
    died: "2026-09-30",
    POB: "Paoli, Indiana, USA",
    knownFor: "Led the software team for the Apollo moon landings",
    fields: ["Software Engineering", "Operating Systems"],
    sourceUrl: wiki("Margaret_Hamilton_(software_engineer)"),
    featured: true,
    portrait: { file: "Margaret Hamilton 1995.jpg", credit: "Daphne Weld Nichols · CC BY-SA 3.0" },
    bio: `Margaret Hamilton directed the Software Engineering Division of the MIT Instrumentation Laboratory, which wrote the on-board flight software for NASA's Apollo missions. She coined the term "software engineering" to give the discipline the same rigour and respect as hardware engineering.

Her team's software ran on the Apollo Guidance Computer. During the Apollo 11 landing in 1969 the computer was flooded with unnecessary data, and its priority scheduling dropped low-priority tasks to keep the critical landing functions running, allowing the landing to go ahead.

She later founded Higher Order Software and Hamilton Technologies, received NASA's Exceptional Space Act Award in 2003, and was awarded the Presidential Medal of Freedom in 2016. She died in 2026.`,
  },
  {
    slug: "barbara-liskov",
    name: "Barbara Liskov",
    born: "1939-11-07",
    POB: "Los Angeles, California, USA",
    knownFor: "Data abstraction and the Liskov substitution principle",
    fields: ["Programming Languages", "Software Engineering", "Algorithms & Theory"],
    sourceUrl: wiki("Barbara_Liskov"),
    portrait: { file: "Turing Centenary Celebration Liskov.jpg", credit: "Dennis Hamilton · CC BY 2.0" },
    bio: `Barbara Liskov was one of the first women in the United States to earn a PhD in computer science, at Stanford in 1968. She joined MIT in 1972 and has spent her career there.

In the 1970s she designed CLU, a language built around abstract data types that influenced object-oriented languages such as C++ and Java, along with features like iterators. The Liskov substitution principle, which says that a subtype should be usable anywhere its parent type is expected, is a cornerstone of object-oriented design.

Her later work on distributed systems, including the Argus language and, with Miguel Castro, practical Byzantine fault tolerance, shaped how reliable distributed systems are built. She received the Turing Award in 2008.`,
  },
  {
    slug: "frances-allen",
    name: "Frances Allen",
    born: "1932-08-04",
    died: "2020-08-04",
    POB: "Peru, New York, USA",
    knownFor: "Pioneered optimizing compilers; first woman to win the Turing Award",
    fields: ["Programming Languages", "Algorithms & Theory"],
    sourceUrl: wiki("Frances_Allen"),
    portrait: { file: "Allen mg 2528-3750K-b.jpg", credit: "Rama · CC BY-SA 2.0 FR" },
    bio: `Frances Allen joined IBM Research in 1957, intending to stay only long enough to pay off her student loans, and remained for 45 years. Her first job was teaching scientists to program in the new FORTRAN language.

She became a pioneer of optimizing compilers, which automatically rewrite programs so that they run faster. Her work on program analysis, including control-flow and data-flow analysis, laid foundations used by virtually every modern compiler, and she led work on compilers for parallel computers.

Allen was the first woman to be named an IBM Fellow, and in 2006 became the first woman to receive the Turing Award.`,
  },
  {
    slug: "vint-cerf",
    name: "Vint Cerf",
    born: "1943-06-23",
    POB: "New Haven, Connecticut, USA",
    knownFor: "Co-designed TCP/IP, the internet's core protocols",
    fields: ["Web & Internet"],
    quote: "The Internet is for everyone.",
    quoteSource: "RFC 3271, 2002",
    sourceUrl: wiki("Vint_Cerf"),
    portrait: { file: "Dr Vint Cerf ForMemRS.jpg", credit: "Duncan.Hull · CC BY-SA 4.0" },
    bio: `Vint Cerf worked on the ARPANET as a graduate student at UCLA, helping to develop the protocols that let its first host computers talk to each other.

In 1973 and 1974, with Bob Kahn, he designed the Transmission Control Protocol, later split into TCP and IP. Their design let different kinds of networks join into a single "network of networks", and on 1 January 1983 the ARPANET switched to TCP/IP, marking the birth of the internet as we know it.

Cerf later led the development of MCI Mail, the first commercial email service connected to the internet, co-founded the Internet Society, and has been Google's Chief Internet Evangelist since 2005. He and Kahn shared the 2004 Turing Award.`,
  },
  {
    slug: "bob-kahn",
    name: "Bob Kahn",
    born: "1938-12-23",
    POB: "Brooklyn, New York City, USA",
    knownFor: "Co-designed TCP/IP and launched internetworking at DARPA",
    fields: ["Web & Internet"],
    sourceUrl: wiki("Bob_Kahn"),
    portrait: { file: "Bob Kahn.jpg", credit: "Veni Markovski · CC BY-SA 3.0" },
    bio: `Robert "Bob" Kahn worked on the ARPANET at Bolt Beranek and Newman, helping to design its packet-switching interface message processors, and in 1972 organised the network's first large public demonstration.

Moving to DARPA, he started its internetting program and, with Vint Cerf, designed TCP/IP, the protocols that let separate networks join into one global internet. He also led the agency's work on packet radio and satellite networks.

In 1986 he founded the Corporation for National Research Initiatives, where he worked on digital libraries and persistent identifiers for digital objects. Kahn shared the 2004 Turing Award with Cerf and received the Presidential Medal of Freedom in 2005.`,
  },
  {
    slug: "douglas-engelbart",
    name: "Douglas Engelbart",
    born: "1925-01-30",
    died: "2013-07-02",
    POB: "Portland, Oregon, USA",
    knownFor: "Invented the mouse and gave the Mother of All Demos",
    fields: ["Human-Computer Interaction", "Hardware"],
    sourceUrl: wiki("Douglas_Engelbart"),
    portrait: { file: "Douglas Engelbart in 2008.jpg", credit: "Alex Handy · CC BY-SA 2.0" },
    bio: `After serving as a radar technician in the Second World War, Douglas Engelbart set out to use computers to augment human intellect. At the Stanford Research Institute he founded the Augmentation Research Center to pursue that goal.

His team invented the computer mouse and built the oN-Line System (NLS). In a 1968 presentation later nicknamed "the Mother of All Demos", Engelbart showed windows, hypertext links, real-time collaborative editing and video conferencing, decades before they became everyday tools.

Many of his researchers went on to Xerox PARC, carrying his ideas into the personal computers and graphical interfaces that followed. He received the Turing Award in 1997 and the US National Medal of Technology in 2000.`,
  },
  {
    slug: "alan-kay",
    name: "Alan Kay",
    born: "1940-05-17",
    POB: "Springfield, Massachusetts, USA",
    knownFor: "Pioneered object-oriented programming and the personal computer",
    fields: ["Programming Languages", "Human-Computer Interaction"],
    quote: "The best way to predict the future is to invent it.",
    quoteSource: "Xerox PARC, 1971",
    sourceUrl: wiki("Alan_Kay"),
    portrait: { file: "Alan Kay (3097597186) (cropped).jpg", credit: "Marcin Wichary · CC BY 2.0" },
    bio: `Alan Kay was one of the founding researchers at Xerox PARC in 1970, where he led the group that developed Smalltalk, one of the first fully object-oriented programming languages. He coined much of the vocabulary of object-oriented programming.

Kay imagined the Dynabook, a portable personal computer for "children of all ages", years before laptops and tablets existed. His group's work on overlapping windows and graphical interfaces shaped the Xerox Alto and, through it, the Apple Macintosh and Microsoft Windows.

He later worked at Apple, Disney and HP, and founded the Viewpoints Research Institute to rethink how computing is taught. He received the Turing Award in 2003.`,
  },
  {
    slug: "steve-wozniak",
    name: "Steve Wozniak",
    born: "1950-08-11",
    POB: "San Jose, California, USA",
    knownFor: "Designed the Apple I and Apple II",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("Steve_Wozniak"),
    portrait: { file: "Steve Wozniak (36958698654) (cropped).jpg", credit: "Gage Skidmore · CC BY-SA 2.0" },
    bio: `Steve Wozniak taught himself electronics as a teenager and was a regular at the Homebrew Computer Club, where hobbyists swapped designs for the first microcomputers.

In 1976 he designed the Apple I and co-founded Apple with Steve Jobs. His Apple II, released in 1977, combined colour graphics, sound, expansion slots and a famously economical design, and became one of the first mass-market personal computers.

Wozniak stepped back from day-to-day work at Apple in 1985, completed his engineering degree at UC Berkeley, and has devoted much of his time since to teaching and philanthropy. He and Jobs received the US National Medal of Technology in 1985.`,
  },
  {
    slug: "steve-jobs",
    name: "Steve Jobs",
    born: "1955-02-24",
    died: "2011-10-05",
    POB: "San Francisco, California, USA",
    knownFor: "Co-founded Apple; launched the Mac, iPod and iPhone",
    fields: ["Entrepreneurship", "Hardware", "Human-Computer Interaction"],
    quote: "Stay hungry. Stay foolish.",
    quoteSource: "Stanford commencement address, 2005, quoting the Whole Earth Catalog",
    sourceUrl: wiki("Steve_Jobs"),
    portrait: { file: "Steve Jobs Headshot 2010-CROP2.jpg", credit: "Matt Yohe · CC BY-SA 3.0" },
    bio: `Steve Jobs co-founded Apple with Steve Wozniak in 1976 and turned Wozniak's Apple II into one of the first mass-market personal computers. In 1984 Apple launched the Macintosh, which brought the graphical user interface and the mouse to a wide audience.

Forced out of Apple in 1985, he founded NeXT, whose operating system later became the basis of macOS and iOS, and bought the computer graphics group that became Pixar, the studio behind Toy Story, the first fully computer-animated feature film.

Returning to Apple in 1997, he led the iMac, iPod, iTunes Store, iPhone and iPad, products that reshaped personal computing, music and mobile phones. He died in 2011.`,
  },
  {
    slug: "larry-page",
    name: "Larry Page",
    born: "1973-03-26",
    POB: "East Lansing, Michigan, USA",
    knownFor: "Co-founded Google and co-invented PageRank",
    fields: ["Web & Internet", "Entrepreneurship", "Algorithms & Theory"],
    sourceUrl: wiki("Larry_Page"),
    portrait: {
      file: "Visit of Larry Page, Co-Founder of Google, to the EC (cropped).jpg",
      credit: "Georges Boulougouris / European Commission · CC BY 4.0",
    },
    bio: `Larry Page grew up around computers: his father was a computer science professor at Michigan State University and his mother taught programming there. He studied computer engineering at the University of Michigan and began a PhD at Stanford, where he met Sergey Brin.

Page's research looked at the link structure of the Web, treating each link as a vote for the page it points to. With Brin he turned the idea into PageRank and the search engine that became Google, founded in 1998.

Page was Google's chief executive from 1998 to 2001 and again from 2011 to 2015, then led its parent company, Alphabet, until 2019. He championed the acquisition of Android and long-term projects such as self-driving cars.`,
  },
  {
    slug: "whitfield-diffie",
    name: "Whitfield Diffie",
    born: "1944-06-05",
    POB: "Washington, D.C., USA",
    knownFor: "Co-invented public-key cryptography",
    fields: ["Cryptography & Security", "Mathematics"],
    sourceUrl: wiki("Whitfield_Diffie"),
    portrait: { file: "Whitfield Diffie Royal Society.jpg", credit: "Duncan.Hull · CC BY-SA 4.0" },
    bio: `Whitfield Diffie studied mathematics at MIT and became fascinated by a basic problem: how two people could communicate securely without first meeting to agree on a secret key.

In 1976, with Martin Hellman, he published "New Directions in Cryptography", which introduced public-key cryptography and what became known as Diffie–Hellman key exchange. Their method lets two parties agree on a shared secret over an open channel, and it still protects most secure connections on the internet.

Diffie later worked at Northern Telecom and spent many years as chief security officer at Sun Microsystems, becoming a prominent advocate for the public's right to strong encryption. He and Hellman received the Turing Award in 2015.`,
  },
  {
    slug: "radia-perlman",
    name: "Radia Perlman",
    born: "1951-12-18",
    POB: "Portsmouth, Virginia, USA",
    knownFor: "Invented the Spanning Tree Protocol behind Ethernet networks",
    fields: ["Web & Internet", "Algorithms & Theory"],
    quote: "I think that I shall never see / A graph more lovely than a tree.",
    quoteSource: "Algorhyme, 1985",
    sourceUrl: wiki("Radia_Perlman"),
    portrait: { file: "Radia Perlman 2009.jpg", credit: "Scientist-100 · Public domain" },
    bio: `Radia Perlman studied mathematics at MIT, where as a student she created a programming environment that used buttons and a robot "turtle" to teach programming to young children.

At Digital Equipment Corporation in 1985 she invented the Spanning Tree Protocol, which lets Ethernet bridges and switches form loop-free networks automatically. It made large Ethernet networks practical and earned her the nickname "Mother of the Internet", a title she has said she does not like.

She was the principal designer of the IS-IS routing protocol and later TRILL, wrote the networking textbook Interconnections and co-wrote Network Security. She was inducted into the National Inventors Hall of Fame in 2016.`,
  },
  {
    slug: "geoffrey-hinton",
    name: "Geoffrey Hinton",
    born: "1947-12-06",
    POB: "Wimbledon, London, England",
    knownFor: "Pioneered deep learning and neural network training",
    fields: ["Artificial Intelligence"],
    sourceUrl: wiki("Geoffrey_Hinton"),
    portrait: { file: "Geoffrey Hinton in 2026.jpg", credit: "Cmichel67 · CC BY-SA 4.0" },
    bio: `Geoffrey Hinton studied experimental psychology at Cambridge and earned a PhD in artificial intelligence at the University of Edinburgh. For decades he pursued the then-unfashionable idea that artificial neural networks could learn the way brains do.

In 1986, with David Rumelhart and Ronald Williams, he showed how backpropagation could train multi-layer neural networks to learn useful internal representations. In 2012 his students' AlexNet network won the ImageNet image-recognition challenge by a wide margin, setting off the deep learning revolution behind modern AI.

Hinton worked at Google from 2013 to 2023 and is professor emeritus at the University of Toronto. He shared the 2018 Turing Award with Yoshua Bengio and Yann LeCun, and the 2024 Nobel Prize in Physics with John Hopfield. He now speaks widely about the risks of advanced AI.`,
  },

  // ---------------------------------------------------------------- second batch: early pioneers
  {
    slug: "konrad-zuse",
    name: "Konrad Zuse",
    born: "1910-06-22",
    died: "1995-12-18",
    POB: "Berlin, Germany",
    knownFor: "Built the first working programmable computer, the Z3",
    fields: ["Hardware", "Programming Languages"],
    sourceUrl: wiki("Konrad_Zuse"),
    portrait: { file: "Konrad Zuse (1992).jpg", credit: "Wolfgang Hunscher · CC BY-SA 3.0" },
    bio: `Konrad Zuse was a German civil engineer who grew tired of the endless calculations his work required. In his parents' Berlin flat in the late 1930s he began building calculating machines that used binary numbers and floating-point arithmetic.

His Z3, completed in 1941, was the world's first working programmable, fully automatic digital computer. Built from telephone relays, it read its programs from punched film. The original was destroyed in an air raid in 1943, and a replica now stands in the Deutsches Museum in Munich.

Zuse also designed Plankalkül, one of the first high-level programming languages, in the 1940s, and his company Zuse KG built some of Germany's first commercial computers. In later life he devoted much of his time to painting.`,
  },
  {
    slug: "tommy-flowers",
    name: "Tommy Flowers",
    born: "1905-12-22",
    died: "1998-10-28",
    POB: "Poplar, London, England",
    knownFor: "Built Colossus, the first programmable electronic computer",
    fields: ["Hardware", "Cryptography & Security"],
    sourceUrl: wiki("Tommy_Flowers"),
    portrait: { file: "Tommy Flowers.jpg", credit: "Unknown author · Public domain" },
    bio: `Tommy Flowers was an engineer at the British Post Office Research Station at Dollis Hill, where he had spent years experimenting with vacuum tubes in telephone exchanges.

In 1943, asked to help Bletchley Park break the German Lorenz cipher used for high-level messages, he proposed a machine with around 1,600 vacuum tubes, though experts doubted so many valves could work reliably. Colossus went into service in early 1944 and an improved Mark 2 was ready in time for D-Day. It was the world's first programmable electronic digital computer.

Because Colossus stayed secret for decades, Flowers received little recognition in his lifetime; he had even paid for some of the parts himself. He was appointed MBE in 1943, and his achievement became widely known only from the 1970s.`,
  },
  {
    slug: "j-presper-eckert",
    name: "J. Presper Eckert",
    born: "1919-04-09",
    died: "1995-06-03",
    POB: "Philadelphia, Pennsylvania, USA",
    knownFor: "Co-designed ENIAC and UNIVAC",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("J._Presper_Eckert"),
    portrait: { file: "ARL ENIAC 05 (cropped) - John Presper Eckert.png", credit: "U.S. Army · Public domain" },
    bio: `J. Presper Eckert was an electrical engineer at the University of Pennsylvania's Moore School when, in his early twenties, he became chief engineer of the ENIAC project with John Mauchly.

ENIAC, completed in 1945 and unveiled in 1946, was the first general-purpose electronic digital computer built in the United States. Eckert's careful engineering made its roughly 18,000 vacuum tubes reliable enough to use, and he also developed the mercury delay-line memory used by later machines.

In 1946 Eckert and Mauchly left the university to found one of the first computer companies. It built UNIVAC I, the first commercial computer produced in the United States, delivered in 1951.`,
  },
  {
    slug: "john-mauchly",
    name: "John Mauchly",
    born: "1907-08-30",
    died: "1980-01-08",
    POB: "Cincinnati, Ohio, USA",
    knownFor: "Co-designed ENIAC and UNIVAC",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("John_Mauchly"),
    portrait: { file: "John Mauchly.jpg", credit: "Unknown author · Public domain" },
    bio: `John Mauchly was a physicist who wanted faster ways to analyse weather data. In 1942, at the University of Pennsylvania's Moore School, he wrote a memo proposing an electronic computer built with vacuum tubes.

The US Army funded the idea as ENIAC, which Mauchly designed with J. Presper Eckert to calculate artillery firing tables. Completed in 1945, it could perform thousands of additions per second, far faster than any machine before it.

Mauchly and Eckert went on to found one of the first computer companies and build UNIVAC I, the first commercial computer produced in the United States. Mauchly was also a founder and early president of the Association for Computing Machinery.`,
  },
  {
    slug: "jean-bartik",
    name: "Jean Bartik",
    born: "1924-12-27",
    died: "2011-03-23",
    POB: "Alanthus Grove, Missouri, USA",
    knownFor: "One of the six original ENIAC programmers",
    fields: ["Software Engineering", "Programming Languages"],
    sourceUrl: wiki("Jean_Bartik"),
    portrait: { file: "Betty Jennings (Mrs. Bartik).jpg", credit: "U.S. Army · Public domain" },
    bio: `Jean Bartik, born Betty Jean Jennings, grew up on a farm in Missouri and graduated in mathematics in 1945. Hired by the US Army to calculate artillery trajectories by hand, she was soon chosen as one of the six original programmers of ENIAC.

With no manuals or programming languages, the six women learned the machine from its wiring diagrams and programmed it by setting switches and plugging cables. Bartik and Betty Holberton led the trajectory program run at ENIAC's public demonstration in 1946, although the programmers were not introduced at the event.

She went on to help convert ENIAC into a stored-program machine and worked on BINAC and UNIVAC I at Eckert and Mauchly's company. The ENIAC programmers' work was overlooked for decades; Bartik was made a Fellow of the Computer History Museum in 2008.`,
  },
  {
    slug: "katherine-johnson",
    name: "Katherine Johnson",
    born: "1918-08-26",
    died: "2020-02-24",
    POB: "White Sulphur Springs, West Virginia, USA",
    knownFor: "Calculated orbits for NASA's first crewed flights",
    fields: ["Mathematics"],
    sourceUrl: wiki("Katherine_Johnson"),
    portrait: { file: "Katherine Johnson 1983.jpg", credit: "NASA · Public domain" },
    bio: `Katherine Johnson was a gifted mathematician who joined the National Advisory Committee for Aeronautics, NASA's predecessor, in 1953. She worked as one of the "human computers" at the Langley laboratory in Virginia, in a segregated unit of African-American women.

She calculated the trajectory for Alan Shepard's 1961 flight, the first American in space. Before John Glenn's orbital flight in 1962, Glenn asked that she personally check the numbers produced by NASA's new electronic computers, and she later worked on calculations for the Apollo 11 Moon landing.

Johnson's story became widely known through the book and film Hidden Figures. She received the Presidential Medal of Freedom in 2015, and NASA named a computational research facility after her.`,
  },
  {
    slug: "hedy-lamarr",
    name: "Hedy Lamarr",
    born: "1914-11-09",
    died: "2000-01-19",
    POB: "Vienna, Austria",
    knownFor: "Co-invented frequency hopping, a forerunner of Bluetooth and Wi-Fi",
    fields: ["Hardware", "Cryptography & Security"],
    sourceUrl: wiki("Hedy_Lamarr"),
    portrait: { file: "Hedy Lamarr in The Heavenly Body 1944.jpg", credit: "MGM · Public domain" },
    bio: `Hedy Lamarr was an Austrian-born actress who became one of Hollywood's biggest film stars in the 1930s and 1940s. Away from the screen she was a self-taught inventor.

During the Second World War, with the composer George Antheil, she devised a "secret communication system" in which a radio signal hops between frequencies in a pattern known only to the sender and receiver, making radio-guided torpedoes hard to jam. Their mechanism, inspired by player-piano rolls, received a US patent in 1942.

The US Navy did not adopt the idea at the time, but frequency hopping later entered military communications and spread-spectrum radio technologies such as Bluetooth and early Wi-Fi. Lamarr and Antheil were inducted into the National Inventors Hall of Fame in 2014.`,
  },
  {
    slug: "seymour-cray",
    name: "Seymour Cray",
    born: "1925-09-28",
    died: "1996-10-05",
    POB: "Chippewa Falls, Wisconsin, USA",
    knownFor: "Father of supercomputing",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("Seymour_Cray"),
    noPortraitReason: "Commons only has a photo of a Cray machine and a 131px portrait.",
    bio: `Seymour Cray studied electrical engineering and applied mathematics at the University of Minnesota and in 1950 joined Engineering Research Associates, one of the first computer companies.

In 1957 he co-founded Control Data Corporation, where he designed the CDC 6600. Released in 1964, it was the fastest computer in the world and is generally regarded as the first supercomputer. Cray favoured small teams, simple designs and relentless attention to cooling and wire lengths.

In 1972 he founded Cray Research, whose Cray-1 of 1976, with its distinctive C-shaped cabinet, became the best-known supercomputer of its era and was used for weather forecasting, nuclear research and engineering simulation. He died in 1996 after a car accident.`,
  },

  // ---------------------------------------------------------------- second batch: software & theory
  {
    slug: "john-backus",
    name: "John Backus",
    born: "1924-12-03",
    died: "2007-03-17",
    POB: "Philadelphia, Pennsylvania, USA",
    knownFor: "Led the creation of FORTRAN",
    fields: ["Programming Languages"],
    sourceUrl: wiki("John_Backus"),
    portrait: { file: "John Backus 2.jpg", credit: "Pierre Lescanne · CC BY-SA 4.0" },
    bio: `John Backus drifted through several courses of study before discovering mathematics, and joined IBM in 1950 as a programmer on its early scientific computers, where writing programs by hand in machine code was slow and error-prone.

In 1953 he proposed a language that would let scientists write formulas in familiar notation and have the computer translate them into efficient machine code. The team he led delivered FORTRAN in 1957, the first widely used high-level programming language, and its optimizing compiler proved that such languages could be practical.

Backus later introduced the Backus–Naur form for describing the grammar of programming languages, used to define ALGOL 60 and countless languages since. He received the Turing Award in 1977, using his lecture to argue for functional programming.`,
  },
  {
    slug: "tony-hoare",
    name: "Tony Hoare",
    born: "1934-01-11",
    died: "2026-03-05",
    POB: "Colombo, Sri Lanka",
    knownFor: "Invented quicksort and Hoare logic",
    fields: ["Algorithms & Theory", "Programming Languages", "Software Engineering"],
    quote:
      "There are two ways of constructing a software design: One way is to make it so simple that there are obviously no deficiencies, and the other way is to make it so complicated that there are no obvious deficiencies.",
    quoteSource: "The Emperor's Old Clothes, Turing Award lecture, 1980",
    sourceUrl: wiki("Tony_Hoare"),
    portrait: { file: "Sir Tony Hoare IMG 5125.jpg", credit: "Rama · CC BY-SA 2.0 FR" },
    bio: `Tony Hoare was a British computer scientist born in Colombo, Ceylon. As a visiting student in Moscow in 1959, working on machine translation, he invented quicksort, still one of the most widely used sorting algorithms.

In 1969 he introduced Hoare logic, a formal system for proving that programs are correct, and he later developed Communicating Sequential Processes (CSP), a mathematical language for concurrent systems that influenced languages such as Occam and Go. He also introduced the null reference, which he later called his "billion-dollar mistake".

Hoare led the Programming Research Group at Oxford and later worked at Microsoft Research in Cambridge. He received the Turing Award in 1980 and was knighted in 2000. He died in 2026.`,
  },
  {
    slug: "niklaus-wirth",
    name: "Niklaus Wirth",
    born: "1934-02-15",
    died: "2024-01-01",
    POB: "Winterthur, Switzerland",
    knownFor: "Designed Pascal, Modula-2 and Oberon",
    fields: ["Programming Languages", "Software Engineering"],
    sourceUrl: wiki("Niklaus_Wirth"),
    portrait: { file: "Turing Centenary Celebration Wirth.jpg", credit: "Dennis Hamilton · CC BY 2.0" },
    bio: `Niklaus Wirth was a Swiss computer scientist who believed that programming languages and systems should be as simple as possible. After a PhD at Berkeley and a post at Stanford, he spent most of his career at ETH Zurich.

In 1970 he released Pascal, a small, clean language designed for teaching good programming. Through compact implementations such as UCSD Pascal and later Turbo Pascal it spread to microcomputers and became one of the most influential languages of the 1970s and 1980s. He followed it with Modula-2 and Oberon, and built the Lilith and Ceres workstations at ETH.

His book Algorithms + Data Structures = Programs became a classic, and "Wirth's law" observes that software tends to get slower faster than hardware gets faster. He received the Turing Award in 1984.`,
  },
  {
    slug: "edgar-f-codd",
    name: "Edgar F. Codd",
    born: "1923-08-19",
    died: "2003-04-18",
    POB: "Fortuneswell, Dorset, England",
    knownFor: "Invented the relational model behind SQL databases",
    fields: ["Algorithms & Theory", "Mathematics"],
    sourceUrl: wiki("Edgar_F._Codd"),
    noPortraitReason: "No freely licensed photo exists on Wikimedia Commons.",
    bio: `Edgar "Ted" Codd was a British mathematician who flew with the Royal Air Force during the Second World War, studied at Oxford, and moved to the United States to work for IBM as a programming mathematician.

In 1970, at IBM's San Jose research laboratory, he published "A Relational Model of Data for Large Shared Data Banks". It proposed storing data in simple tables and querying it with mathematical logic, instead of navigating chains of linked records, freeing programs from the details of how data is stored.

The idea led to SQL and to relational databases such as IBM's DB2, Oracle and PostgreSQL, which hold most of the world's business data. Codd received the Turing Award in 1981.`,
  },
  {
    slug: "leslie-lamport",
    name: "Leslie Lamport",
    born: "1941-02-07",
    POB: "New York City, USA",
    knownFor: "Laid the foundations of distributed systems; created LaTeX",
    fields: ["Algorithms & Theory", "Software Engineering"],
    sourceUrl: wiki("Leslie_Lamport"),
    portrait: { file: "Leslie Lamport.jpg", credit: "Leslie Lamport · Copyrighted free use" },
    bio: `Leslie Lamport studied mathematics at MIT and Brandeis University and worked at SRI International and Digital Equipment Corporation before joining Microsoft Research in 2001.

His 1978 paper on time, clocks and the ordering of events showed how computers without a shared clock can agree on the order in which things happen, introducing what are now called Lamport clocks. He went on to devise the Paxos consensus algorithm, co-author the Byzantine generals problem and create the TLA+ specification language, ideas that underpin today's cloud databases and replicated services.

He also wrote LaTeX, the document preparation system built on Donald Knuth's TeX that is used for most scientific papers. Lamport received the Turing Award in 2013.`,
  },
  {
    slug: "brian-kernighan",
    name: "Brian Kernighan",
    born: "1942-01-30",
    POB: "Toronto, Ontario, Canada",
    knownFor: "Co-wrote The C Programming Language; co-created AWK",
    fields: ["Programming Languages", "Operating Systems"],
    sourceUrl: wiki("Brian_Kernighan"),
    portrait: { file: "Brian Kernighan in 2012 at Bell Labs 1.jpg", credit: "Ben Lowe · CC BY 2.0" },
    bio: `Brian Kernighan is a Canadian computer scientist who joined Bell Labs in 1969, where he worked alongside Ken Thompson and Dennis Ritchie as Unix took shape.

He co-wrote The C Programming Language with Ritchie in 1978, the book that taught C to generations of programmers and popularised the "hello, world" example. He also created or co-created many Unix tools, including the AWK text-processing language with Alfred Aho and Peter Weinberger.

His clear books on programming, including The Elements of Programming Style and The Practice of Programming, are classics. Since 2000 he has been a professor of computer science at Princeton University.`,
  },
  {
    slug: "ivan-sutherland",
    name: "Ivan Sutherland",
    born: "1938-05-16",
    POB: "Hastings, Nebraska, USA",
    knownFor: "Created Sketchpad and pioneered computer graphics",
    fields: ["Human-Computer Interaction", "Hardware"],
    sourceUrl: wiki("Ivan_Sutherland"),
    portrait: { file: "Ivan Sutherland at CHM.jpg", credit: "Dick Lyon · CC BY-SA 3.0" },
    bio: `For his 1963 PhD thesis at MIT, Ivan Sutherland created Sketchpad, a program that let people draw directly on a screen with a light pen. It introduced ideas such as zooming, constraints and reusable master drawings, and is regarded as an ancestor of graphical user interfaces and computer-aided design.

In 1968, with students including Bob Sproull, he built one of the first head-mounted displays, an early step towards virtual and augmented reality. With David Evans he founded Evans & Sutherland, which made graphics systems and flight simulators, and he taught at Harvard, the University of Utah and Caltech.

Sutherland later worked on asynchronous circuits that run without a global clock. He received the Turing Award in 1988.`,
  },
  {
    slug: "jim-gray",
    name: "Jim Gray",
    born: "1944-01-12",
    died: "2012-01-28",
    POB: "San Francisco, California, USA",
    knownFor: "Pioneered database transactions",
    fields: ["Algorithms & Theory", "Software Engineering"],
    sourceUrl: wiki("Jim_Gray_(computer_scientist)"),
    noPortraitReason: "The only free photo is a distant stage shot with a large projection of his face.",
    bio: `Jim Gray earned the first PhD in computer science awarded by the University of California, Berkeley, in 1969, and went on to work at IBM, Tandem Computers, Digital Equipment Corporation and Microsoft Research.

At IBM he helped build System R, one of the first relational databases, and formalised the transaction: a group of changes that either all happen or none do, even if the computer crashes. His work on locking, logging and recovery made reliable banking, booking and e-commerce systems possible, and his book Transaction Processing became the field's standard reference.

He later built huge scientific databases such as SkyServer for astronomy. Gray received the Turing Award in 1998. He was lost at sea while sailing near San Francisco in January 2007 and was declared legally dead in 2012.`,
  },

  // ---------------------------------------------------------------- second batch: chips & industry
  {
    slug: "robert-noyce",
    name: "Robert Noyce",
    born: "1927-12-12",
    died: "1990-06-03",
    POB: "Burlington, Iowa, USA",
    knownFor: "Co-invented the integrated circuit; co-founded Intel",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("Robert_Noyce"),
    portrait: { file: "Robert Noyce with Motherboard 1959.png", credit: "Intel Free Press · CC BY-SA 2.0" },
    bio: `Robert Noyce studied physics at Grinnell College and MIT, then joined William Shockley's semiconductor laboratory in California. In 1957 he and seven colleagues, the "traitorous eight", left to found Fairchild Semiconductor.

At Fairchild in 1959, Noyce devised a practical monolithic integrated circuit, built with the planar process, in which all the components of a circuit are made together on a single piece of silicon. Together with Jack Kilby's independent invention at Texas Instruments, it made modern electronics possible.

In 1968 Noyce and Gordon Moore founded Intel, which went on to create the first commercial microprocessor. His informal, unhierarchical management style shaped the culture of Silicon Valley and earned him the nickname "the Mayor of Silicon Valley".`,
  },
  {
    slug: "gordon-moore",
    name: "Gordon Moore",
    born: "1929-01-03",
    died: "2023-03-24",
    POB: "Pescadero, California, USA",
    knownFor: "Co-founded Intel; formulated Moore's law",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("Gordon_Moore"),
    portrait: {
      file: "Rajiv L Gupta George Barclay Gordon Moore ID2004 (cropped, Moore).JPG",
      credit: "Science History Institute · CC BY-SA 3.0",
    },
    bio: `Gordon Moore earned a PhD in chemistry at Caltech and, like Robert Noyce, worked at Shockley Semiconductor before co-founding Fairchild Semiconductor in 1957.

In a 1965 article he observed that the number of components on an integrated circuit was doubling every year and predicted the trend would continue; in 1975 he revised the pace to roughly every two years. "Moore's law" became the industry's roadmap and a shorthand for the exponential growth of computing power.

In 1968 he co-founded Intel with Noyce and later served as its chief executive and chairman. With his wife Betty he founded the Gordon and Betty Moore Foundation, a major supporter of science, conservation and patient care.`,
  },
  {
    slug: "jack-kilby",
    name: "Jack Kilby",
    born: "1923-11-08",
    died: "2005-06-20",
    POB: "Jefferson City, Missouri, USA",
    knownFor: "Invented the integrated circuit",
    fields: ["Hardware"],
    sourceUrl: wiki("Jack_Kilby"),
    portrait: { file: "Jack Kilby (cropped).png", credit: "James R. Biard · CC BY-SA 4.0" },
    bio: `Jack Kilby grew up in Kansas, studied electrical engineering at the University of Illinois, and joined Texas Instruments in Dallas in 1958.

That summer, while most of his colleagues were on holiday, he worked on the problem of wiring together ever more components. On 12 September 1958 he demonstrated the first working integrated circuit, a single piece of germanium holding all the parts of an oscillator. Robert Noyce independently invented a silicon version months later.

Kilby also co-invented the handheld electronic calculator and the thermal printer. He received the Nobel Prize in Physics in 2000 for his part in the invention of the integrated circuit.`,
  },
  {
    slug: "federico-faggin",
    name: "Federico Faggin",
    born: "1941-12-01",
    POB: "Vicenza, Italy",
    knownFor: "Designed the first commercial microprocessor, the Intel 4004",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("Federico_Faggin"),
    portrait: { file: "Federico Faggin (cropped).jpg", credit: "Intel Free Press · CC BY-SA 2.0" },
    bio: `Federico Faggin studied physics at the University of Padua and moved to Silicon Valley in 1968. At Fairchild Semiconductor he developed silicon-gate technology, a faster and denser way to build integrated circuits.

At Intel in 1970 he led the design of the 4004, built for the Japanese calculator maker Busicom and released in 1971 as the world's first commercial microprocessor: an entire processor on a single chip. He also led work on the 8008 and 8080.

In 1974 he co-founded Zilog, whose Z80 processor powered many early home computers and game consoles. He later co-founded Synaptics, a pioneer of touchpads and touchscreens.`,
  },
  {
    slug: "jensen-huang",
    name: "Jensen Huang",
    born: "1963-02-17",
    POB: "Taipei, Taiwan",
    knownFor: "Co-founded Nvidia and made the GPU the engine of AI",
    fields: ["Hardware", "Entrepreneurship", "Artificial Intelligence"],
    sourceUrl: wiki("Jensen_Huang"),
    portrait: { file: "Jensen Huang Stanford 2026-04-30 010 (cropped).jpg", credit: "Anderseidesvik · CC BY-SA 4.0" },
    bio: `Jensen Huang was born in Taiwan and moved to the United States as a child. He studied electrical engineering at Oregon State University and Stanford, and worked as a chip designer at LSI Logic and AMD.

In 1993 he co-founded Nvidia, famously planned over meals at a Denny's restaurant, and he has led it as chief executive ever since. In 1999 Nvidia popularised the term "graphics processing unit" with the GeForce 256, and in 2006 it introduced CUDA, which let programmers use GPUs for general-purpose computing.

GPUs turned out to be ideal for training neural networks, and Nvidia's hardware became the engine of the deep learning and generative AI boom, making it one of the world's most valuable companies.`,
  },
  {
    slug: "lisa-su",
    name: "Lisa Su",
    born: "1969-11-07",
    POB: "Tainan, Taiwan",
    knownFor: "Led AMD's turnaround as chief executive",
    fields: ["Hardware", "Entrepreneurship"],
    sourceUrl: wiki("Lisa_Su"),
    portrait: { file: "SXSW-2024-alih-OB7A0861-Lisa Su (cropped 3).jpg", credit: "Fuzheado · CC BY 4.0" },
    bio: `Lisa Su was born in Taiwan and grew up in New York. She earned bachelor's, master's and doctoral degrees in electrical engineering at MIT, where her research helped pioneer silicon-on-insulator technology.

At IBM she worked on copper interconnects for chips and helped develop the Cell processor used in the PlayStation 3. After senior roles at Freescale Semiconductor, she joined AMD in 2012.

Su became AMD's chief executive in 2014, when the company was struggling. Under her leadership the Zen processor architecture made AMD competitive again in PCs and data centres, and AMD became a major supplier of chips for supercomputers and AI.`,
  },

  // ---------------------------------------------------------------- second batch: modern languages & AI
  {
    slug: "brendan-eich",
    name: "Brendan Eich",
    born: "1961-07-04",
    POB: "Pittsburgh, Pennsylvania, USA",
    knownFor: "Created JavaScript; co-founded Mozilla",
    fields: ["Programming Languages", "Web & Internet", "Open Source"],
    sourceUrl: wiki("Brendan_Eich"),
    portrait: { file: "Brendan Eich Mozilla Foundation official photo.jpg", credit: "Darcy Padilla · CC BY-SA 3.0" },
    bio: `Brendan Eich studied mathematics and computer science at Santa Clara University and the University of Illinois, and worked on operating systems and networking at Silicon Graphics and MicroUnity before joining Netscape in 1995.

At Netscape he created JavaScript in about ten days in May 1995, as a scripting language to make web pages interactive. Standardised as ECMAScript, it became the language of every web browser and, through Node.js, of servers too. It is now one of the most widely used programming languages in the world.

Eich co-founded the Mozilla project in 1998, which produced the Firefox browser, and served as its chief technology officer. In 2015 he co-founded Brave Software, maker of the privacy-focused Brave browser.`,
  },
  {
    slug: "yukihiro-matsumoto",
    name: "Yukihiro Matsumoto",
    born: "1965-04-14",
    POB: "Osaka Prefecture, Japan",
    knownFor: "Created the Ruby programming language",
    fields: ["Programming Languages", "Open Source"],
    sourceUrl: wiki("Yukihiro_Matsumoto"),
    portrait: { file: "Yukihiro Matsumoto (2018).jpg", credit: "Christopher Adams · CC BY 2.0" },
    bio: `Yukihiro "Matz" Matsumoto taught himself programming as a teenager and studied information science at the University of Tsukuba. He wanted a scripting language that was more powerful than Perl and more object-oriented than Python.

He began Ruby in 1993 and released it publicly in 1995. Designed to make programmers happy, Ruby treats everything as an object and favours expressive, readable code. It spread worldwide after 2004 with the Ruby on Rails web framework, which powers sites such as GitHub and Shopify.

Matsumoto continues to lead Ruby's development, and has worked at Heroku and chaired the Ruby Association in Japan.`,
  },
  {
    slug: "anders-hejlsberg",
    name: "Anders Hejlsberg",
    born: "1960-12-02",
    POB: "Copenhagen, Denmark",
    knownFor: "Created Turbo Pascal, Delphi, C# and TypeScript",
    fields: ["Programming Languages", "Software Engineering"],
    sourceUrl: wiki("Anders_Hejlsberg"),
    portrait: { file: "Anders Hejlsberg.jpg", credit: "DBegley · CC BY 2.0" },
    bio: `Anders Hejlsberg studied engineering at the Technical University of Denmark and wrote a fast Pascal compiler for small computers, which Borland released in 1983 as Turbo Pascal. Its speed and built-in editor made it hugely popular with programmers on early PCs.

At Borland he became chief architect of Delphi, a visual development environment for Windows. He joined Microsoft in 1996, where he led the design of C#, released in 2000 as part of the .NET platform.

In 2012 he co-designed TypeScript, which adds static types to JavaScript and has become one of the most popular languages for building large web applications.`,
  },
  {
    slug: "fei-fei-li",
    name: "Fei-Fei Li",
    born: "1976-07-03",
    POB: "Beijing, China",
    knownFor: "Created ImageNet, which sparked the deep learning boom",
    fields: ["Artificial Intelligence"],
    sourceUrl: wiki("Fei-Fei_Li"),
    portrait: { file: "Fei-Fei Li at AI for Good 2017.jpg", credit: "ITU Pictures · CC BY 2.0" },
    bio: `Fei-Fei Li moved from China to the United States at 15 and helped run her family's dry-cleaning business while studying physics at Princeton. She went on to earn a PhD in electrical engineering at Caltech.

In 2007 she started ImageNet, a database of millions of labelled images organised by category, built with the help of crowdsourced workers. Its annual competition gave computer vision researchers a common benchmark, and the 2012 winner, AlexNet, showed that deep neural networks could far outperform older methods, launching the modern AI boom.

Li is a professor at Stanford University and co-director of its Institute for Human-Centered Artificial Intelligence. She co-founded the nonprofit AI4ALL to widen access to AI education, and in 2024 founded the spatial intelligence company World Labs.`,
  },
  {
    slug: "yann-lecun",
    name: "Yann LeCun",
    born: "1960-07-08",
    POB: "Soisy-sous-Montmorency, France",
    knownFor: "Pioneered convolutional neural networks",
    fields: ["Artificial Intelligence"],
    sourceUrl: wiki("Yann_LeCun"),
    portrait: { file: "Yann LeCun - 2025 (cropped).jpg", credit: "École polytechnique · CC BY-SA 2.0" },
    bio: `Yann LeCun studied electrical engineering in Paris and earned his PhD at Pierre and Marie Curie University, where he worked on an early form of backpropagation, before joining Geoffrey Hinton's group in Toronto as a postdoctoral researcher.

At Bell Labs in the late 1980s he developed convolutional neural networks, which learn to recognise patterns in images by scanning them with small filters. His LeNet system read handwritten digits on cheques for US banks, and convolutional networks became the basis of modern computer vision.

LeCun became a professor at New York University in 2003 and founded Facebook's AI research lab in 2013, later serving as Meta's chief AI scientist. He shared the 2018 Turing Award with Hinton and Yoshua Bengio.`,
  },
  {
    slug: "yoshua-bengio",
    name: "Yoshua Bengio",
    born: "1964-03-05",
    POB: "Paris, France",
    knownFor: "Pioneered deep learning and neural language models",
    fields: ["Artificial Intelligence"],
    sourceUrl: wiki("Yoshua_Bengio"),
    portrait: { file: "Yoshua Bengio 2019 cropped.jpg", credit: "Maryse Boyce · CC BY 4.0" },
    bio: `Yoshua Bengio was born in Paris and grew up in Montreal. He studied at McGill University and did postdoctoral work at MIT and Bell Labs before joining the Université de Montréal in 1993.

Through the decades when neural networks were out of fashion, he kept working on them. His neural probabilistic language model of the early 2000s learned word embeddings, and his group's work on deep architectures and, later, attention mechanisms laid groundwork for today's large language models.

Bengio founded Mila, the Quebec Artificial Intelligence Institute, now one of the largest academic deep learning centres in the world. He shared the 2018 Turing Award with Geoffrey Hinton and Yann LeCun, and has become a leading voice on AI safety.`,
  },
  {
    slug: "demis-hassabis",
    name: "Demis Hassabis",
    born: "1976-07-27",
    POB: "London, England",
    knownFor: "Co-founded DeepMind; led AlphaGo and AlphaFold",
    fields: ["Artificial Intelligence", "Entrepreneurship"],
    sourceUrl: wiki("Demis_Hassabis"),
    portrait: {
      file: "Demis Hassabis, 2024 Nobel Prize Laureate in Chemistry 7 (cropped).jpg",
      credit: "John Sears · CC BY-SA 4.0",
    },
    bio: `Demis Hassabis was a chess prodigy who became a video game designer as a teenager, co-designing the hit Theme Park at Bullfrog Productions before studying computer science at Cambridge. He later earned a PhD in cognitive neuroscience at University College London.

In 2010 he co-founded DeepMind, which Google acquired in 2014. Its AlphaGo program defeated the Go champion Lee Sedol in 2016, a milestone many experts had thought was a decade away.

DeepMind's AlphaFold then predicted the 3D structures of proteins with accuracy close to laboratory experiments, transforming biology. Hassabis shared the 2024 Nobel Prize in Chemistry with John Jumper and David Baker, was knighted in 2024, and leads Google DeepMind.`,
  },
  {
    slug: "jimmy-wales",
    name: "Jimmy Wales",
    born: "1966-08-08",
    POB: "Huntsville, Alabama, USA",
    knownFor: "Co-founded Wikipedia",
    fields: ["Web & Internet", "Open Source", "Entrepreneurship"],
    sourceUrl: wiki("Jimmy_Wales"),
    portrait: { file: "Jimmy Wales by Philip Romano (3x4 cropped).jpg", credit: "Philip Romano · CC BY-SA 4.0" },
    bio: `Jimmy Wales studied finance and worked as an options trader in Chicago before co-founding the web portal Bomis in 1996.

In 2000 he launched Nupedia, an online encyclopedia written by experts, with Larry Sanger as editor-in-chief. Its slow progress led them to start Wikipedia in January 2001, an encyclopedia anyone could edit using wiki software. It grew into the largest reference work in history, with tens of millions of articles in hundreds of languages.

In 2003 Wales established the non-profit Wikimedia Foundation to run Wikipedia and its sister projects, keeping the site free and without advertising. He remains a member of the foundation's board.`,
  },
];
