import { describe, expect, it } from "vitest";
import fixture from "./fixtures/legacy-passport-user.json";
import { hashLegacyPbkdf2, hashPassword, verifyLegacyPbkdf2, verifyPassword, verifyScrypt } from "@/lib/auth/password";
import { passwordScore } from "@/lib/auth/password-score";

describe("legacy passport-local-mongoose credentials", () => {
  it("accepts the right password for a hash produced by passport-local-mongoose 6.1.0", async () => {
    expect(await verifyLegacyPbkdf2(fixture.password, fixture.salt, fixture.hash)).toBe(true);
  });

  it("rejects a wrong password", async () => {
    expect(await verifyLegacyPbkdf2("wrong password", fixture.salt, fixture.hash)).toBe(false);
  });

  it("asks for a rehash after a successful legacy login", async () => {
    expect(await verifyPassword(fixture.password, { hash: fixture.hash, salt: fixture.salt })).toEqual({ ok: true, needsRehash: true });
  });

  it("round-trips the legacy format used by the seed script", async () => {
    const { salt, hash } = await hashLegacyPbkdf2("pa55word!");
    expect(await verifyLegacyPbkdf2("pa55word!", salt, hash)).toBe(true);
  });
});

describe("scrypt credentials", () => {
  it("verifies its own hashes and rejects other passwords", async () => {
    const stored = await hashPassword("Ada-Lovelace-1815");
    expect(stored.startsWith("scrypt$")).toBe(true);
    expect(await verifyScrypt("Ada-Lovelace-1815", stored)).toBe(true);
    expect(await verifyScrypt("ada-lovelace-1815", stored)).toBe(false);
  });

  it("prefers the scrypt hash when both formats are present", async () => {
    const passwordHash = await hashPassword("new-password-9!");
    const result = await verifyPassword("new-password-9!", { passwordHash, hash: fixture.hash, salt: fixture.salt });
    expect(result).toEqual({ ok: true, needsRehash: false });
    expect((await verifyPassword(fixture.password, { passwordHash, hash: fixture.hash, salt: fixture.salt })).ok).toBe(false);
  });

  it("fails closed without credentials", async () => {
    expect(await verifyPassword("anything", {})).toEqual({ ok: false, needsRehash: false });
  });
});

describe("password strength", () => {
  it.each([
    ["", 0],
    ["short", 0],
    ["longenough", 1],
    ["longenoughpassword", 2],
    ["LongEnoughPassword", 3],
    ["LongEnough-Passw0rd", 4],
  ])("scores %j as %i", (password, score) => {
    expect(passwordScore(password)).toBe(score);
  });
});
