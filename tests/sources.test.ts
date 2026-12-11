import { describe, expect, it } from "vitest";
import { citationParts, parseSource, referencesFor, sourceTitle } from "@/lib/sources";
import { legendSchema } from "@/lib/validation";

describe("sources", () => {
  it("parses titled and bare https links", () => {
    expect(parseSource("Turing's paper | https://example.org/turing.pdf")).toEqual({ title: "Turing's paper", url: "https://example.org/turing.pdf" });
    expect(parseSource("https://example.org/a")).toEqual({ title: "", url: "https://example.org/a" });
    expect(parseSource("A | B | https://example.org/x")).toEqual({ title: "A | B", url: "https://example.org/x" });
    expect(parseSource("Insecure | http://example.org")).toBeNull();
    expect(parseSource("No link at all")).toBeNull();
    expect(parseSource("javascript:alert(1)")).toBeNull();
  });

  it("names untitled links", () => {
    expect(sourceTitle("https://en.wikipedia.org/wiki/Alan_Turing")).toBe("Wikipedia: Alan Turing");
    expect(sourceTitle("https://de.wikipedia.org/wiki/Konrad_Zuse")).toBe("Wikipedia (de): Konrad Zuse");
    expect(sourceTitle("https://www.bbc.co.uk/news/123")).toBe("bbc.co.uk");
  });

  it("numbers the main source first and drops repeats", () => {
    expect(
      referencesFor("https://en.wikipedia.org/wiki/Ada_Lovelace", [
        "Notes | https://example.org/notes",
        "https://en.wikipedia.org/wiki/Ada_Lovelace",
        "broken line",
      ]),
    ).toEqual([
      { title: "Wikipedia: Ada Lovelace", url: "https://en.wikipedia.org/wiki/Ada_Lovelace" },
      { title: "Notes", url: "https://example.org/notes" },
    ]);
    expect(referencesFor("", [])).toEqual([]);
  });

  it("turns [n] into citations only when the source exists", () => {
    expect(citationParts("Born in London.[1] Wrote notes.[2] Odd [9] and [x].", 2)).toEqual([
      { text: "Born in London." },
      { ref: 1 },
      { text: " Wrote notes." },
      { ref: 2 },
      { text: " Odd [9] and [x]." },
    ]);
    expect(citationParts("No citations", 3)).toEqual([{ text: "No citations" }]);
  });

  it("validates further sources on legends", () => {
    const base = { name: "Ada Lovelace", born: "1815-12-10", POB: "London", about: "x".repeat(60) };
    expect(legendSchema.parse({ ...base, sources: ["Notes | https://example.org/n", "", "Notes | https://example.org/n"] }).sources).toEqual([
      "Notes | https://example.org/n",
    ]);
    expect(legendSchema.safeParse({ ...base, sources: ["Just a title"] }).success).toBe(false);
    expect(legendSchema.safeParse({ ...base, sources: Array.from({ length: 9 }, (_, i) => `https://example.org/${i}`) }).success).toBe(false);
  });
});
