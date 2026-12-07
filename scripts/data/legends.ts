/**
 * Curated data for the 18 legends that exist on the live site (matched by their production `_id`).
 *
 * - `enrich` is applied to production by scripts/migrate-v2.ts (additive; fixes the known typos).
 * - `bio` and `images` are used only by scripts/seed.ts to build a local development database.
 *   The bios are short original summaries, not copies of the production text.
 */
export type LegendData = {
  id: string;
  name: string;
  born: string;
  died?: string;
  POB: string;
  knownFor: string;
  fields: string[];
  quote?: string;
  quoteSource?: string;
  sourceUrl: string;
  featured?: boolean;
  bio: string;
  images: string[];
  /** Exact-text corrections applied to the production `about` field by the migration. */
  aboutFixes?: { find: string; replace: string }[];
};

const cld = (v: string, id: string) => `https://res.cloudinary.com/dzyljmuqo/image/upload/${v}/Tech-Legends/${id}.jpg`;

export const LEGENDS: LegendData[] = [
  {
    id: "6197f0cbacbb330015f4c9e2",
    name: "Alan Turing",
    born: "1912-06-23",
    died: "1954-06-07",
    POB: "Maida Vale, London, England",
    knownFor: "Father of theoretical computer science and AI",
    fields: ["Algorithms & Theory", "Artificial Intelligence", "Mathematics", "Cryptography & Security"],
    quote: "We can only see a short distance ahead, but we can see plenty there that needs to be done.",
    quoteSource: "Computing Machinery and Intelligence, 1950",
    sourceUrl: "https://en.wikipedia.org/wiki/Alan_Turing",
    featured: true,
    bio: "Alan Turing gave computing its mathematical foundations. His 1936 paper described an abstract machine that could carry out any calculation that can be written as a procedure, an idea now called the Turing machine.\n\nDuring the Second World War he led work at Bletchley Park that broke German naval Enigma traffic. Afterwards he designed early stored-program computers and asked whether machines could think, proposing the imitation game that became known as the Turing test.",
    images: [cld("v1637347530", "dkyzhn2lqrjon1bcsjfm"), cld("v1637347531", "uhne8hn6g5k9zfsbhqev")],
  },
  {
    id: "6197f34aacbb330015f4c9e6",
    name: "Linus Torvalds",
    born: "1969-12-28",
    POB: "Helsinki, Finland",
    knownFor: "Created the Linux kernel and Git",
    fields: ["Operating Systems", "Open Source"],
    quote: "Talk is cheap. Show me the code.",
    quoteSource: "Linux kernel mailing list, 2000",
    sourceUrl: "https://en.wikipedia.org/wiki/Linus_Torvalds",
    featured: true,
    bio: "Linus Torvalds started Linux in 1991 as a hobby kernel written while he was a student in Helsinki. Released under the GPL and improved by thousands of contributors, it now runs most of the world's servers, phones (through Android) and supercomputers.\n\nIn 2005 he wrote Git to manage kernel development after the project lost access to its previous tool. Git went on to become the standard version-control system for software of every kind.",
    images: [
      cld("v1637348169", "tuvchflqla58wqiydk9p"),
      cld("v1637348169", "pmenbvyympme83gxjqwi"),
      cld("v1637348169", "ez0boyncjrrxiedztyyy"),
    ],
  },
  {
    id: "61a1d34145543800154993be",
    name: "William Henry Gates III",
    born: "1955-10-28",
    POB: "Seattle, Washington, U.S.",
    knownFor: "Co-founded Microsoft and put a PC on every desk",
    fields: ["Entrepreneurship", "Operating Systems"],
    quote: "Your most unhappy customers are your greatest source of learning.",
    quoteSource: "Business @ the Speed of Thought, 1999",
    sourceUrl: "https://en.wikipedia.org/wiki/Bill_Gates",
    bio: "Bill Gates co-founded Microsoft with Paul Allen in 1975, starting with a BASIC interpreter for the Altair 8800. A licensing deal to supply MS-DOS for the IBM PC turned the company into the dominant supplier of personal-computer software, and Windows and Office followed.\n\nAfter stepping back from Microsoft he focused on philanthropy through the Gates Foundation, funding global health, vaccination and education programmes.",
    images: [cld("v1637995329", "xaxhvjuqpavvpsskhavm"), cld("v1637995459", "iaj6z9ur6yf8dmwks4bd")],
  },
  {
    id: "61a1d4b845543800154993c1",
    name: "Guido van Rossum",
    born: "1956-01-31",
    POB: "The Hague, Netherlands",
    knownFor: "Created the Python programming language",
    fields: ["Programming Languages", "Open Source"],
    quote: "Code is read much more often than it is written.",
    quoteSource: "PEP 8, Style Guide for Python Code",
    sourceUrl: "https://en.wikipedia.org/wiki/Guido_van_Rossum",
    bio: "Guido van Rossum began writing Python over the 1989 Christmas holidays at CWI in Amsterdam, aiming for a language that was readable, batteries-included and fun. He led its development as \"benevolent dictator for life\" until 2018.\n\nPython's clean syntax made it a favourite for teaching, scripting, the web and, later, data science and machine learning, where it became the default language.",
    images: [cld("v1637995699", "nxlyrzwwygr7wshe7nmu"), cld("v1637995704", "i2yruvupi6eb13kecrgj")],
  },
  {
    id: "61a1d5d545543800154993c4",
    name: "James Gosling",
    born: "1955-05-19",
    POB: "Calgary, Alberta, Canada",
    knownFor: "Father of the Java programming language",
    fields: ["Programming Languages"],
    sourceUrl: "https://en.wikipedia.org/wiki/James_Gosling",
    bio: "James Gosling led the team at Sun Microsystems that created Java, released in 1995 with the promise \"write once, run anywhere\". Programs compile to bytecode for the Java Virtual Machine, so the same code runs on any platform with a JVM.\n\nJava became a mainstay of enterprise software, Android apps and university courses. Earlier, Gosling had written an Emacs implementation and worked on windowing systems.",
    images: [cld("v1637995989", "fgfkxuduzhqiugqp7yvi"), cld("v1637995989", "ax13evwbghaujmyk4ofz")],
  },
  {
    id: "61a1d6c145543800154993c7",
    name: "Tim Berners-Lee",
    born: "1955-06-08",
    POB: "London, England",
    knownFor: "Invented the World Wide Web",
    fields: ["Web & Internet"],
    quote: "This is for everyone.",
    quoteSource: "London 2012 Olympic opening ceremony",
    sourceUrl: "https://en.wikipedia.org/wiki/Tim_Berners-Lee",
    featured: true,
    bio: "While working at CERN in 1989, Tim Berners-Lee proposed a system of linked hypertext documents to help physicists share information. By the end of 1990 he had written the first web server, the first browser and the first versions of HTML, HTTP and URLs.\n\nCERN released the technology royalty-free in 1993, which let the Web spread across the world. He later founded the World Wide Web Consortium (W3C) to steward its open standards.",
    images: [cld("v1637996225", "rkajnh0ohcvwbxzeh2oz"), cld("v1637996225", "onxhnoogdsxkwl8s8rdu")],
  },
  {
    id: "61a1d80c45543800154993ca",
    name: "Bjarne Stroustrup",
    born: "1950-12-30",
    POB: "Aarhus, Denmark",
    knownFor: "Designed and implemented C++",
    fields: ["Programming Languages"],
    quote: "There are only two kinds of languages: the ones people complain about and the ones nobody uses.",
    quoteSource: "Bjarne Stroustrup's FAQ",
    sourceUrl: "https://en.wikipedia.org/wiki/Bjarne_Stroustrup",
    bio: "At Bell Labs in 1979, Bjarne Stroustrup began adding classes to C so he could write efficient yet well-structured systems code. \"C with Classes\" became C++ in 1983.\n\nC++ combined low-level control with abstraction and went on to power operating systems, browsers, game engines and trading systems. Stroustrup wrote its defining reference books and has remained active in its standardisation.",
    images: [
      cld("v1637996555", "ayqsl55jjils8orcsu6q"),
      cld("v1637996555", "qukkvlqtcmfc2lh4bf0s"),
      cld("v1637996555", "cxaotohqkggyskmhrx2f"),
    ],
    aboutFixes: [{ find: "Bjarne Stroustrup born 30 December 1950)", replace: "Bjarne Stroustrup (born 30 December 1950)" }],
  },
  {
    id: "61a84d37707776001590cd03",
    name: "Lady Ada Lovelace",
    born: "1815-12-10",
    died: "1852-11-27",
    POB: "London, England",
    knownFor: "Published the first computer program",
    fields: ["Algorithms & Theory", "Mathematics"],
    quote: "The Analytical Engine weaves algebraical patterns just as the Jacquard-loom weaves flowers and leaves.",
    quoteSource: "Notes on the Analytical Engine, 1843",
    sourceUrl: "https://en.wikipedia.org/wiki/Ada_Lovelace",
    featured: true,
    bio: "Ada Lovelace translated an article about Charles Babbage's proposed Analytical Engine and added notes three times longer than the original. One note set out a method for the engine to compute Bernoulli numbers, often called the first published computer program.\n\nShe also saw that such a machine could manipulate any symbols, not just numbers, and might one day compose music, an insight a century ahead of its time.",
    images: [cld("v1638419767", "svzj4foxelxalwp7ubv7"), cld("v1638419767", "o64dzgtkuilarmzc2toy")],
  },
  {
    id: "61a8523f707776001590cd06",
    name: "Sergey Brin",
    born: "1973-08-21",
    POB: "Moscow, Russia",
    knownFor: "Co-founded Google",
    fields: ["Web & Internet", "Entrepreneurship", "Algorithms & Theory"],
    sourceUrl: "https://en.wikipedia.org/wiki/Sergey_Brin",
    bio: "Sergey Brin met Larry Page as a graduate student at Stanford, where together they built a search engine that ranked pages by the links pointing to them. The PageRank idea produced far better results than keyword matching.\n\nThey founded Google in 1998. Brin later led Google X, the company's lab for ambitious projects, and served as president of its parent company, Alphabet.",
    images: [
      cld("v1638421054", "ragh0hdeagybfyl6keh6"),
      cld("v1638421099", "eo2e82j9rf0psqfjjpho"),
      cld("v1638421099", "tigoaduf7ti5osut7y6q"),
    ],
  },
  {
    id: "61a853ea707776001590cd0c",
    name: "Marc Andreessen",
    born: "1971-07-09",
    POB: "Cedar Falls, Iowa, US",
    knownFor: "Co-created Mosaic and co-founded Netscape",
    fields: ["Web & Internet", "Entrepreneurship"],
    quote: "Software is eating the world.",
    quoteSource: "The Wall Street Journal, 2011",
    sourceUrl: "https://en.wikipedia.org/wiki/Marc_Andreessen",
    bio: "As an undergraduate at the University of Illinois, Marc Andreessen co-wrote Mosaic, the browser that made the Web graphical and easy to use. In 1994 he co-founded Netscape, whose Navigator browser and blockbuster IPO kicked off the commercial internet era.\n\nHe later co-founded the venture capital firm Andreessen Horowitz, backing many of the next generation of technology companies.",
    images: [cld("v1638421481", "yraxvzbvvnmermqjlqdr"), cld("v1638421481", "urju2ljkgon20mxrkha1")],
    // Production text has a double space here.
    aboutFixes: [{ find: "Marc Lowell  born July 9, 1971)", replace: "Marc Lowell Andreessen (born July 9, 1971)" }],
  },
  {
    id: "61a855af707776001590cd0f",
    name: "Ryan Dahl",
    born: "1981-01-22",
    POB: "San Diego, California, US",
    knownFor: "Created Node.js and Deno",
    fields: ["Web & Internet", "Open Source"],
    sourceUrl: "https://en.wikipedia.org/wiki/Ryan_Dahl",
    bio: "Ryan Dahl released Node.js in 2009, pairing Google's V8 JavaScript engine with an event loop and non-blocking I/O. It let developers use JavaScript on the server and handle many connections efficiently, and npm grew around it into the largest package ecosystem.\n\nIn 2018 he presented the design regrets he had about Node and started Deno, a secure-by-default runtime with built-in TypeScript support.",
    images: [cld("v1638421935", "mpshki7tuzvosgzw9kf7")],
  },
  {
    id: "61a8597e707776001590cd12",
    name: "Andy Rubin",
    born: "1963-03-13",
    POB: "Chappaqua, New York",
    knownFor: "Co-founded Android",
    fields: ["Operating Systems", "Entrepreneurship"],
    sourceUrl: "https://en.wikipedia.org/wiki/Andy_Rubin",
    bio: "Andy Rubin worked at Apple and General Magic before co-founding Danger, maker of the Hiptop (T-Mobile Sidekick) smartphone. In 2003 he co-founded Android Inc., which Google acquired in 2005.\n\nAt Google he led development of the Android operating system, released in 2008, which became the most widely used mobile OS in the world.",
    images: [cld("v1638422909", "r7o58smjfw8ixqxx2zbl")],
  },
  {
    id: "61a85bd5707776001590cd14",
    name: "Ken Thompson",
    born: "1943-02-04",
    POB: "New Orleans, Louisiana, U.S.",
    knownFor: "Co-created Unix, B and Go",
    fields: ["Operating Systems", "Programming Languages"],
    quote: "When in doubt, use brute force.",
    quoteSource: "as quoted in The Art of Unix Programming",
    sourceUrl: "https://en.wikipedia.org/wiki/Ken_Thompson",
    bio: "At Bell Labs in 1969, Ken Thompson wrote the first version of Unix with Dennis Ritchie. He also created the B language, the direct predecessor of C, along with regular-expression tools, the UTF-8 encoding (with Rob Pike) and the Belle chess machine.\n\nAt Google he co-designed the Go programming language. He shared the 1983 Turing Award with Ritchie for their work on Unix.",
    images: [cld("v1638423508", "dvxeu15h2eg1bvacasqy"), cld("v1638423508", "sbjg7lucudk1cevebkbo")],
  },
  {
    id: "61e27fcd2987ae0016db874a",
    name: "Georgy Adelson-Velsky",
    born: "1922-01-08",
    died: "2014-04-26",
    POB: "Samara, Russia",
    knownFor: "Co-invented the AVL tree",
    fields: ["Algorithms & Theory", "Mathematics"],
    sourceUrl: "https://en.wikipedia.org/wiki/Georgy_Adelson-Velsky",
    bio: "Georgy Adelson-Velsky was a Soviet and later Israeli mathematician and computer scientist. In 1962, with Evgenii Landis, he published the AVL tree, the first self-balancing binary search tree, which keeps lookups fast no matter the order of insertions.\n\nHe also co-developed Kaissa, which won the first World Computer Chess Championship in 1974.",
    images: [cld("v1642233805", "zg4phe5ymvlukl80l2g8")],
  },
  {
    id: "61e2820a2987ae0016db874c",
    name: "John McCarthy",
    born: "1927-09-04",
    died: "2011-10-24",
    POB: "Boston, Massachusetts, U.S.",
    knownFor: "Coined \"artificial intelligence\" and created Lisp",
    fields: ["Artificial Intelligence", "Programming Languages"],
    sourceUrl: "https://en.wikipedia.org/wiki/John_McCarthy_(computer_scientist)",
    bio: "John McCarthy coined the term \"artificial intelligence\" for the 1956 Dartmouth workshop that launched the field. In 1958 he designed Lisp, one of the oldest programming languages still in use and the language of early AI research, introducing ideas such as garbage collection.\n\nHe also pioneered time-sharing and founded the Stanford AI Laboratory. He received the Turing Award in 1971.",
    images: [cld("v1642234377", "bbcce97qqvqkblsfplib"), cld("v1642234378", "wcvf5bnuy7ib6ixutreg")],
  },
  {
    id: "61f81d451c169200169e6dad",
    name: "Jon Bentley",
    born: "1953-02-20",
    POB: "Long Beach, California, U.S.",
    knownFor: "Wrote Programming Pearls; invented the k-d tree",
    fields: ["Algorithms & Theory"],
    sourceUrl: "https://en.wikipedia.org/wiki/Jon_Bentley_(computer_scientist)",
    bio: "Jon Bentley invented the k-d tree in 1975, a data structure for fast searches in multi-dimensional space that is still used in graphics, databases and machine learning.\n\nHis \"Programming Pearls\" columns for Communications of the ACM, later collected into books, taught a generation of programmers how careful problem framing and algorithm design lead to elegant, fast code.",
    images: [cld("v1643650371", "ngkju3qzdwsaexoywykc"), cld("v1643650372", "bbi1ctsg1uuzpsvsg56x")],
  },
  {
    id: "621f3b173ec66f0016ec839a",
    name: "Richard Stallman",
    born: "1953-03-16",
    POB: "New York City, US",
    knownFor: "Launched the GNU Project and free software movement",
    fields: ["Open Source", "Operating Systems"],
    quote: "Free software is a matter of liberty, not price.",
    quoteSource: "What is free software?, GNU Project",
    sourceUrl: "https://en.wikipedia.org/wiki/Richard_Stallman",
    bio: "Richard Stallman announced the GNU Project in 1983 to build a complete operating system that users would be free to run, study, share and modify. He founded the Free Software Foundation and wrote the GNU General Public License, which uses copyright to keep software free.\n\nGNU tools such as GCC, Emacs and the core utilities, combined with the Linux kernel, form the systems many people know as Linux.",
    images: [cld("v1646213910", "hutor5yke9ijmyabxpxs")],
  },
  {
    id: "691f5f4a40f1690062d12491",
    name: "Ronald Rivest",
    born: "1947-05-06",
    POB: "Schenectady, New York, USA",
    knownFor: "The \"R\" in RSA public-key cryptography",
    fields: ["Cryptography & Security", "Algorithms & Theory"],
    sourceUrl: "https://en.wikipedia.org/wiki/Ron_Rivest",
    bio: "Ron Rivest is a cryptographer and MIT professor. In 1977, with Adi Shamir and Leonard Adleman, he published RSA, one of the first practical public-key cryptosystems, which still secures much of the internet.\n\nHe also designed the RC family of ciphers and the MD hash functions, co-wrote the classic textbook Introduction to Algorithms, and shared the 2002 Turing Award.",
    images: [],
  },
];

/** Production typo fixes applied by the migration (name / place of birth), keyed by `_id`. */
export const FIELD_FIXES: Record<string, { name?: string; POB?: string }> = {
  "61a853ea707776001590cd0c": { name: "Marc Andreessen", POB: "Cedar Falls, Iowa, US" },
  "61e27fcd2987ae0016db874a": { POB: "Samara, Russia" },
};
