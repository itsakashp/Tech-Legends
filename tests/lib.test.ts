import { describe, expect, it } from "vitest";
import { eraForYear } from "@/lib/constants";
import { ageLabel, excerpt, lifespanLabel } from "@/lib/format";
import { portrait, withTransform } from "@/lib/images/url";
import { sniffImage } from "@/lib/images/storage";
import { safeNext } from "@/lib/auth/guards";
import { slugify, uniqueSlug } from "@/lib/slug";
import { legendSchema } from "@/lib/validation";

describe("slugs", () => {
  it("normalises names", () => {
    expect(slugify("Alan Turing")).toBe("alan-turing");
    expect(slugify("  Ada   Lovelace!! ")).toBe("ada-lovelace");
    expect(slugify("Edsger W. Dijkstra")).toBe("edsger-w-dijkstra");
    expect(slugify("Jürgen Schmidhuber")).toBe("jurgen-schmidhuber");
    expect(slugify("???")).toBe("legend");
  });

  it("skips taken and reserved slugs", async () => {
    const taken = new Set(["grace-hopper", "grace-hopper-2"]);
    expect(await uniqueSlug("Grace Hopper", async (s) => taken.has(s))).toBe("grace-hopper-3");
    expect(await uniqueSlug("New", async () => false)).toBe("new-2");
  });
});

describe("eras", () => {
  it("buckets birth years", () => {
    expect(eraForYear(1815)?.id).toBe("pioneers");
    expect(eraForYear(1912)?.id).toBe("foundations");
    expect(eraForYear(1943)?.id).toBe("mainframe");
    expect(eraForYear(1969)?.id).toBe("pc-internet");
    expect(eraForYear(1981)?.id).toBe("modern");
    expect(eraForYear(null)).toBeUndefined();
  });
});

describe("formatting", () => {
  it("labels lifespans and ages", () => {
    expect(lifespanLabel("1912-06-23T00:00:00.000Z", "1954-06-07T00:00:00.000Z")).toBe("1912 – 1954");
    expect(lifespanLabel("1969-12-28T00:00:00.000Z", null)).toBe("b. 1969");
    expect(ageLabel("1912-06-23T00:00:00.000Z", "1954-06-07T00:00:00.000Z")).toBe("Lived 41 years");
    expect(ageLabel("1969-12-28T00:00:00.000Z", null, new Date("2026-12-07T00:00:00Z"))).toBe("56 years old");
  });

  it("cuts excerpts on a word boundary", () => {
    const text = "word ".repeat(100);
    const out = excerpt(text, 50);
    expect(out.length).toBeLessThanOrEqual(51);
    expect(out.endsWith("…")).toBe(true);
    expect(excerpt("short text")).toBe("short text");
  });
});

describe("Cloudinary transformations", () => {
  const url = "https://res.cloudinary.com/demo/image/upload/v1637347530/Tech-Legends/abc.jpg";

  it("inserts transformations before the version segment", () => {
    expect(portrait(url)).toBe("https://res.cloudinary.com/demo/image/upload/c_fill,g_face,ar_4:5/v1637347530/Tech-Legends/abc.jpg");
    expect(withTransform(portrait(url), "f_auto,q_auto,w_640")).toBe(
      "https://res.cloudinary.com/demo/image/upload/c_fill,g_face,ar_4:5/f_auto,q_auto,w_640/v1637347530/Tech-Legends/abc.jpg",
    );
  });

  it("leaves other URLs alone", () => {
    expect(portrait("/media/x.jpg")).toBe("/media/x.jpg");
  });
});

describe("upload sniffing", () => {
  it("recognises image signatures and rejects everything else", () => {
    expect(sniffImage(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))?.ext).toBe("jpg");
    expect(sniffImage(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))?.ext).toBe("png");
    expect(sniffImage(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))?.ext).toBe("webp");
    expect(sniffImage(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(sniffImage(new TextEncoder().encode("GIF89a"))).toBeNull();
  });
});

describe("post-login redirects", () => {
  it("only allows same-site paths", () => {
    expect(safeNext("/legends/alan-turing")).toBe("/legends/alan-turing");
    expect(safeNext("https://evil.example")).toBe("/legends");
    expect(safeNext("//evil.example")).toBe("/legends");
    expect(safeNext("/\\evil.example")).toBe("/legends");
    expect(safeNext(undefined, "/")).toBe("/");
  });
});

describe("legend validation", () => {
  const valid = {
    name: "Grace Hopper",
    born: "1906-12-09",
    died: "1992-01-01",
    POB: "New York City",
    about: "Pioneer of compilers and COBOL; popularised the term debugging after a moth was found in a relay.",
    fields: ["Programming Languages"],
    images: [],
  };

  it("accepts a complete legend", () => {
    expect(legendSchema.safeParse(valid).success).toBe(true);
  });

  it("rejects bad dates, unknown fields and non-https links", () => {
    expect(legendSchema.safeParse({ ...valid, died: "1900-01-01" }).success).toBe(false);
    expect(legendSchema.safeParse({ ...valid, born: "3000-01-01" }).success).toBe(false);
    expect(legendSchema.safeParse({ ...valid, fields: ["Underwater Basket Weaving"] }).success).toBe(false);
    expect(legendSchema.safeParse({ ...valid, sourceUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(legendSchema.safeParse({ ...valid, sourceUrl: "http://example.com" }).success).toBe(false);
    expect(legendSchema.safeParse({ ...valid, sourceUrl: "https://en.wikipedia.org/wiki/Grace_Hopper" }).success).toBe(true);
  });
});
