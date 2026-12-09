/** Helpers for comparing two legends side by side. */

/** "/compare/alan-turing-vs-ada-lovelace" style addresses. */
export const pairSlug = (a: string, b: string) => `${a}-vs-${b}`;

export function parsePair(pair: string): [string, string] | null {
  const at = pair.indexOf("-vs-");
  if (at <= 0) return null;
  const a = pair.slice(0, at).toLowerCase();
  const b = pair.slice(at + 4).toLowerCase();
  const valid = (s: string) => /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(s);
  return valid(a) && valid(b) && a !== b ? [a, b] : null;
}

type Life = { born: string | null; died: string | null };

const year = (iso: string | null) => (iso ? new Date(iso).getUTCFullYear() : null);

/** Years each person lived (to `now` for the living) and how their lives relate. */
export function compareLives(a: Life, b: Life, now = new Date()) {
  const nowYear = now.getUTCFullYear();
  const [aFrom, bFrom] = [year(a.born), year(b.born)];
  if (aFrom === null || bFrom === null) return null;
  const aTo = year(a.died) ?? nowYear;
  const bTo = year(b.died) ?? nowYear;
  const overlap = Math.max(0, Math.min(aTo, bTo) - Math.max(aFrom, bFrom));
  return {
    a: { from: aFrom, to: aTo, living: !a.died },
    b: { from: bFrom, to: bTo, living: !b.died },
    /** Axis bounds with a little padding, for drawing both lives on one scale. */
    axis: { from: Math.min(aFrom, bFrom) - 5, to: Math.max(aTo, bTo) + 5 },
    bornApart: Math.abs(aFrom - bFrom),
    overlap,
    /** Who was born first: "a", "b" or "same". */
    elder: aFrom === bFrom ? ("same" as const) : aFrom < bFrom ? ("a" as const) : ("b" as const),
  };
}

/** A sentence summing up how two lives line up. */
export function livesSentence(names: [string, string], lives: NonNullable<ReturnType<typeof compareLives>>) {
  const [a, b] = names;
  if (lives.elder === "same") return `${a} and ${b} were born in the same year.`;
  const [older, younger] = lives.elder === "a" ? [a, b] : [b, a];
  const apart = `${older} was born ${lives.bornApart} ${lives.bornApart === 1 ? "year" : "years"} before ${younger}`;
  if (lives.overlap > 0) return `${apart}; their lives overlapped for ${lives.overlap} ${lives.overlap === 1 ? "year" : "years"}.`;
  const gap = Math.max(lives.a.from, lives.b.from) - Math.min(lives.a.to, lives.b.to);
  return `${apart}. ${younger} was born ${gap} ${gap === 1 ? "year" : "years"} after ${older} died.`;
}

/** Items both lists contain, in the first list's order. */
export const shared = (a: string[], b: string[]) => a.filter((x) => b.includes(x));

type Edge = { from: string; to: string; kind: string; note: string };

/** The direct link between two legends, and the people both are connected to. */
export function connectionsBetween<E extends Edge>(aId: string, bId: string, edges: E[]) {
  const direct = edges.filter((e) => (e.from === aId && e.to === bId) || (e.from === bId && e.to === aId));
  const neighbours = (id: string) =>
    new Set(edges.flatMap((e) => (e.from === id ? [e.to] : e.to === id ? [e.from] : [])).filter((x) => x !== aId && x !== bId));
  const ofA = neighbours(aId);
  const mutual = [...neighbours(bId)].filter((x) => ofA.has(x));
  return { direct, mutual };
}
