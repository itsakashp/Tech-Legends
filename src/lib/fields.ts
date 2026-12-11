/** Landing pages for each field: a short introduction, its legends, their milestones and related fields. */
import { FIELDS, type Field } from "@/lib/constants";
import { MILESTONES } from "@/lib/milestones";
import { slugify } from "@/lib/slug";

export const FIELD_BLURBS: Record<Field, string> = {
  "Programming Languages":
    "The languages that turned ideas into instructions, from the first compilers and FORTRAN to C, Lisp and the languages of the web. These people decided how programmers think.",
  "Operating Systems":
    "The software that runs everything else. From Unix at Bell Labs to Linux and the systems inside every phone, they built the layer between the hardware and our programs.",
  "Web & Internet":
    "The protocols, browsers and ideas that connected the world, from packet switching and TCP/IP to the World Wide Web.",
  "Artificial Intelligence":
    "From Turing asking whether machines can think, through the Dartmouth workshop, to today's neural networks: the people who taught computers to reason and learn.",
  "Algorithms & Theory":
    "The mathematics of computation: what can be computed, how fast, and how to do it well. Sorting, searching, shortest paths and the limits of machines.",
  "Cryptography & Security":
    "Codebreakers and cryptographers, from wartime cipher machines to the public-key cryptography that protects every web page today.",
  Hardware:
    "The machines themselves: mechanical engines, vacuum tubes, transistors, integrated circuits and microprocessors.",
  "Open Source":
    "People who gave their code away and built communities around it, from free software to the projects the internet runs on.",
  Entrepreneurship: "Founders who turned inventions into companies and put computers on desks and in pockets.",
  Mathematics: "The mathematicians whose logic, algebra and theorems laid the foundations computing is built on.",
  "Software Engineering":
    "The craft of building software that works: structured programming, reliability, testing and the discipline behind large systems.",
  "Human-Computer Interaction":
    "How people use computers: the mouse, windows, hypertext, graphics and interfaces designed for humans rather than machines.",
};

export const fieldSlug = (field: string) => slugify(field.replace(/&/g, " and "));

export const fieldFromSlug = (slug: string): Field | undefined => FIELDS.find((f) => fieldSlug(f) === slug.toLowerCase());

const isField = (f: string): f is Field => (FIELDS as readonly string[]).includes(f);

type Person = { slug: string; fields: string[]; born: string | null };

/** A field's legends (in the order given), their birth-year span, their milestones and the fields they share most. */
export function fieldOverview<T extends Person>(field: Field, legends: T[]) {
  const members = legends.filter((l) => l.fields.includes(field));
  const slugs = new Set(members.map((l) => l.slug));
  const years = members.flatMap((l) => (l.born ? [new Date(l.born).getUTCFullYear()] : []));
  const counts = new Map<Field, number>();
  for (const l of members) for (const f of l.fields) if (f !== field && isField(f)) counts.set(f, (counts.get(f) ?? 0) + 1);
  return {
    legends: members,
    from: years.length ? Math.min(...years) : null,
    to: years.length ? Math.max(...years) : null,
    milestones: MILESTONES.filter((m) => m.legends.some((s) => slugs.has(s))),
    related: [...counts]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 4)
      .map(([f]) => f),
  };
}
