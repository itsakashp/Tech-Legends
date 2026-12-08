import { describe, expect, it } from "vitest";
import { commonsPageUrl, creditFromMetadata, normalizeCommonsFile } from "@/lib/images/commons";
import { IMPORT_EXAMPLE, MAX_IMPORT, parseImportItem, parseImportText } from "@/lib/import";
import { imageRefSchema } from "@/lib/validation";

const valid = {
  name: "Grace Hopper",
  born: "1906-12-09",
  died: "1992-01-01",
  POB: "New York City, USA",
  fields: ["Programming Languages"],
  about: "Grace Hopper wrote one of the first compilers and shaped COBOL, the language of business computing.",
};

describe("bulk import parsing", () => {
  it("accepts the documented example", () => {
    const result = parseImportText(IMPORT_EXAMPLE);
    expect("rows" in result && result.rows.every((r) => r.ok)).toBe(true);
  });

  it("accepts the curation shape (bio, portrait.file) and { legends: [...] }", () => {
    const item = { ...valid, about: undefined, bio: valid.about, portrait: { file: "File:Hopper.jpg", credit: "US Navy · Public domain" } };
    const result = parseImportText(JSON.stringify({ legends: [item] }));
    expect("rows" in result).toBe(true);
    const row = "rows" in result ? result.rows[0]! : null;
    expect(row?.ok).toBe(true);
    if (row?.ok) expect(row.legend.portrait).toEqual({ commonsFile: "File:Hopper.jpg", credit: "US Navy · Public domain" });
  });

  it("reports validation errors per item instead of failing the batch", () => {
    const result = parseImportText(JSON.stringify([valid, { ...valid, name: "X", born: "not a date", fields: ["Juggling"] }]));
    if (!("rows" in result)) throw new Error("expected rows");
    expect(result.rows[0]!.ok).toBe(true);
    const bad = result.rows[1]!;
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.errors.join(" ")).toMatch(/name.*born|born.*name/s);
  });

  it("flags duplicates within the same list", () => {
    const result = parseImportText(JSON.stringify([valid, { ...valid, name: "grace hopper" }]));
    if (!("rows" in result)) throw new Error("expected rows");
    expect(result.rows[1]).toMatchObject({ ok: false, errors: ["Duplicate of item 1 in this list"] });
  });

  it("rejects bad JSON, non-lists, empty and oversized lists", () => {
    expect(parseImportText("{oops")).toHaveProperty("error");
    expect(parseImportText('{"name":"x"}')).toHaveProperty("error");
    expect(parseImportText("[]")).toHaveProperty("error");
    expect(parseImportText(JSON.stringify(Array.from({ length: MAX_IMPORT + 1 }, () => valid)))).toHaveProperty("error");
  });

  it("requires a file name for portraits", () => {
    expect(parseImportItem({ ...valid, portrait: { credit: "x" } }).ok).toBe(false);
  });
});

describe("Commons helpers", () => {
  it("normalises file names and builds page URLs", () => {
    expect(normalizeCommonsFile("File:Alan_Turing (1951).jpg")).toBe("Alan Turing (1951).jpg");
    expect(normalizeCommonsFile("https://commons.wikimedia.org/wiki/File:Ada_Lovelace.png")).toBe("Ada Lovelace.png");
    expect(commonsPageUrl("Alan Turing (1951).jpg")).toBe("https://commons.wikimedia.org/wiki/File:Alan_Turing_(1951).jpg");
  });

  it("cleans attribution metadata into a short credit line", () => {
    expect(creditFromMetadata('<a href="x">Elliott &amp; Fry</a>', "Public domain")).toBe("Elliott & Fry · Public domain");
    expect(creditFromMetadata("Unknown author Unknown author", "Public domain")).toBe("Unknown author · Public domain");
    expect(creditFromMetadata("Gage Skidmore from Peoria, AZ, United States of America", "CC BY-SA 2.0")).toBe(
      "Gage Skidmore · CC BY-SA 2.0",
    );
    expect(creditFromMetadata("", "")).toBe("Unknown author · see source");
  });
});

describe("photo credit validation", () => {
  it("accepts credits with https links and rejects other links", () => {
    const base = { url: "/media/x.jpg", filename: "local/x.jpg" };
    expect(imageRefSchema.safeParse({ ...base, credit: "Jane · CC BY 4.0", creditUrl: "https://example.org/f" }).success).toBe(true);
    expect(imageRefSchema.safeParse({ ...base, creditUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(imageRefSchema.safeParse({ ...base, credit: "x".repeat(121) }).success).toBe(false);
  });
});
