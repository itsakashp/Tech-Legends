import { pbkdf2, randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt) as (
  password: string,
  salt: Buffer,
  keylen: number,
  options: { N: number; r: number; p: number; maxmem: number },
) => Promise<Buffer>;
const pbkdf2Async = promisify(pbkdf2);

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

/** Hashes a password as "scrypt$N$r$p$<salt b64>$<hash b64>". */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const hash = await scryptAsync(password, salt, SCRYPT.keylen, {
    N: SCRYPT.N,
    r: SCRYPT.r,
    p: SCRYPT.p,
    maxmem: 64 * 1024 * 1024,
  });
  return ["scrypt", SCRYPT.N, SCRYPT.r, SCRYPT.p, salt.toString("base64"), hash.toString("base64")].join("$");
}

export async function verifyScrypt(password: string, stored: string): Promise<boolean> {
  const [algo, n, r, p, saltB64, hashB64] = stored.split("$");
  if (algo !== "scrypt" || !saltB64 || !hashB64) return false;
  const expected = Buffer.from(hashB64, "base64");
  const actual = await scryptAsync(password, Buffer.from(saltB64, "base64"), expected.length, {
    N: Number(n),
    r: Number(r),
    p: Number(p),
    maxmem: 64 * 1024 * 1024,
  });
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/**
 * Verifies a password against credentials written by passport-local-mongoose 6.x (the v1 app):
 * pbkdf2(password, saltHexString, 25000 iterations, 512-byte key, sha256), hex-encoded.
 */
export async function verifyLegacyPbkdf2(password: string, salt: string, hashHex: string): Promise<boolean> {
  const expected = Buffer.from(hashHex, "hex");
  if (expected.length === 0) return false;
  const actual = await pbkdf2Async(password, salt, 25000, 512, "sha256");
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

/** Produces credentials in the legacy passport-local-mongoose format (used by the seed's --legacy mode). */
export async function hashLegacyPbkdf2(password: string): Promise<{ salt: string; hash: string }> {
  const salt = randomBytes(32).toString("hex");
  const hash = (await pbkdf2Async(password, salt, 25000, 512, "sha256")).toString("hex");
  return { salt, hash };
}

export type StoredCredentials = { passwordHash?: string | null; hash?: string | null; salt?: string | null };

/** Returns whether the password matches, and whether the stored hash should be upgraded to scrypt. */
export async function verifyPassword(
  password: string,
  creds: StoredCredentials,
): Promise<{ ok: boolean; needsRehash: boolean }> {
  if (creds.passwordHash) {
    return { ok: await verifyScrypt(password, creds.passwordHash), needsRehash: false };
  }
  if (creds.hash && creds.salt) {
    const ok = await verifyLegacyPbkdf2(password, creds.salt, creds.hash);
    return { ok, needsRehash: ok };
  }
  return { ok: false, needsRehash: false };
}
