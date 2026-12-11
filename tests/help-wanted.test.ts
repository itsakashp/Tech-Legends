import { describe, expect, it } from "vitest";
import { filledGap, fixHref, gapsOf, SHORT_BIO_CHARS } from "@/lib/help-wanted";

const complete = {
  images: 1,
  knownFor: "Invented the web",
  fields: ["Web & Internet"],
  about: "x".repeat(SHORT_BIO_CHARS),
  POB: "London, England",
  quote: "This is for everyone.",
  sourceUrl: "https://example.org",
  sources: [],
  openFlags: 0,
  connections: 2,
};

describe("help wanted", () => {
  it("finds nothing missing on a complete page", () => {
    expect(gapsOf(complete)).toEqual([]);
  });

  it("lists every gap in a stable order", () => {
    expect(
      gapsOf({ images: 0, knownFor: " ", fields: [], about: "short", POB: "", quote: "", sourceUrl: "", sources: [], openFlags: 2, connections: 0 }),
    ).toEqual(["photo", "known-for", "fields", "bio", "birthplace", "quote", "source", "citations", "connections"]);
    expect(gapsOf({ ...complete, sourceUrl: "", sources: ["Paper | https://example.org/p"] })).toEqual([]);
    expect(gapsOf({ ...complete, quote: "", connections: 0 })).toEqual(["quote", "connections"]);
  });

  it("sends people to the right place to fix a gap", () => {
    expect(fixHref("quote", "ada", false)).toBe("/legends/ada/suggest");
    expect(fixHref("quote", "ada", true)).toBe("/legends/ada/edit");
    expect(fixHref("photo", "ada", false)).toBe("/legends/ada#comments-heading");
    expect(fixHref("photo", "ada", true)).toBe("/legends/ada/edit");
    expect(fixHref("connections", "ada", true)).toBe("/legends/ada#connections-heading");
    expect(fixHref("citations", "ada", false)).toBe("/legends/ada#sources-heading");
  });

  it("knows when a change filled an empty fact", () => {
    expect(filledGap({ quote: "" }, { quote: "Hello" })).toBe(true);
    expect(filledGap({}, { awards: ["Turing Award"] })).toBe(true);
    expect(filledGap({ quote: "Old" }, { quote: "New" })).toBe(false);
    expect(filledGap({ awards: ["A"] }, { awards: [] })).toBe(false);
    expect(filledGap(undefined, undefined)).toBe(false);
  });
});
