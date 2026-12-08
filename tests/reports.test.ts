import { describe, expect, it } from "vitest";
import { AUTO_HIDE_REPORTS, REPORT_REASONS } from "@/lib/constants";
import { reportSchema } from "@/lib/validation";

describe("comment reports", () => {
  it("accepts every listed reason", () => {
    for (const { id } of REPORT_REASONS) {
      expect(reportSchema.safeParse({ reason: id }).success).toBe(true);
    }
  });

  it("rejects unknown or missing reasons", () => {
    expect(reportSchema.safeParse({ reason: "boring" }).success).toBe(false);
    expect(reportSchema.safeParse({ reason: "" }).success).toBe(false);
    expect(reportSchema.safeParse({}).success).toBe(false);
  });

  it("trims the note, defaults it to empty and caps its length", () => {
    expect(reportSchema.parse({ reason: "spam" }).note).toBe("");
    expect(reportSchema.parse({ reason: "spam", note: "  link farm  " }).note).toBe("link farm");
    expect(reportSchema.safeParse({ reason: "spam", note: "x".repeat(301) }).success).toBe(false);
  });

  it("needs more than one report before hiding a comment", () => {
    expect(AUTO_HIDE_REPORTS).toBeGreaterThan(1);
  });
});
