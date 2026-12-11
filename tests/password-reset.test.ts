import { describe, expect, it } from "vitest";
import { hashResetToken, looksLikeResetToken, newResetToken, resetEmail } from "@/lib/password-reset";

describe("password reset tokens", () => {
  it("are random, URL-safe and stored only as a hash", () => {
    const a = newResetToken();
    const b = newResetToken();
    expect(a.token).not.toBe(b.token);
    expect(looksLikeResetToken(a.token)).toBe(true);
    expect(a.hash).toBe(hashResetToken(a.token));
    expect(a.hash).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hash).not.toContain(a.token);
  });

  it("rejects anything that isn't a token", () => {
    for (const bad of ["", "abc", "x".repeat(44), `${"a".repeat(42)}!`, "../../etc/passwd"]) expect(looksLikeResetToken(bad)).toBe(false);
  });
});

describe("reset email", () => {
  const link = "https://x.test/reset-password/abc?x=1&y=2";
  const mail = resetEmail({ username: "ada_fan", link, minutes: 60 });

  it("names the account, the link and the expiry in plain text", () => {
    expect(mail.subject).toBe("Reset your Tech Legends password");
    expect(mail.text).toContain("Hi ada_fan,");
    expect(mail.text).toContain(link);
    expect(mail.text).toContain("expires in 60 minutes");
  });

  it("escapes the HTML version", () => {
    expect(mail.html).toContain('href="https://x.test/reset-password/abc?x=1&amp;y=2"');
    expect(resetEmail({ username: "<b>", link }).html).toContain("Hi &lt;b&gt;,");
  });
});
