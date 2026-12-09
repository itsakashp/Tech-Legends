import { describe, expect, it } from "vitest";
import { notificationHref, notificationText, recipients } from "@/lib/notification-format";

describe("notifications", () => {
  it("skips the person who acted and repeat recipients, keeping the first entry", () => {
    const entries = [
      { user: "bob", kind: "reply" },
      { user: "ada", kind: "reply" },
      { user: "bob", kind: "comment" },
      { user: "me", kind: "comment" },
      { user: null, kind: "comment" },
    ];
    expect(recipients("me", entries)).toEqual([
      { user: "bob", kind: "reply" },
      { user: "ada", kind: "reply" },
    ]);
  });

  it("describes and links to what happened", () => {
    const legend = { name: "Ada Lovelace", slug: "ada-lovelace" };
    expect(notificationText({ kind: "reply", actor: "turing_test", legend })).toBe("@turing_test replied in the discussion on Ada Lovelace");
    expect(notificationText({ kind: "comment", actor: null, legend })).toBe("Someone commented on Ada Lovelace, which you added");
    expect(notificationHref({ legend, commentId: "abc" })).toBe("/legends/ada-lovelace#comment-abc");
    expect(notificationHref({ legend: null, commentId: null })).toBe("/notifications");
  });
});
