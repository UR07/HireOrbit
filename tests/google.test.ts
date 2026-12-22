import { describe, expect, it } from "vitest";
import { readReply } from "@/lib/accounts/google";

const saved = JSON.stringify({ state: "s1", nonce: "n1", returnTo: "/recruiter" });
const expired = expect.objectContaining({ problem: expect.stringContaining("expired") });

describe("Google's answer", () => {
  it("is accepted when it belongs to the sign in this tab started", () => {
    expect(readReply("#state=s1&id_token=abc", saved)).toEqual({ returnTo: "/recruiter", token: "abc", nonce: "n1" });
  });

  it("is refused when this tab did not ask for it", () => {
    expect(readReply("#state=other&id_token=abc", saved)).toEqual(expired);
    expect(readReply("#id_token=abc", saved)).toEqual(expired);
    expect(readReply("#state=s1&id_token=abc", null)).toEqual(expired);
    expect(readReply("#id_token=abc", "{}")).toEqual(expired);
  });

  it("says when the person cancelled, and leads back to their own side", () => {
    expect(readReply("#state=s1&error=access_denied", saved)).toEqual({ returnTo: "/recruiter", problem: expect.stringContaining("cancelled") });
  });

  it("never leads to an unknown page", () => {
    expect(readReply("#state=s1&id_token=abc", JSON.stringify({ state: "s1", nonce: "n1", returnTo: "https://bad.example" })).returnTo).toBe("/candidate");
  });
});
