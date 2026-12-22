import { describe, expect, it } from "vitest";
import { sideOf } from "@/lib/accounts/side";

describe("the side a person may use", () => {
  const nobody = { recruiter: null, candidate: null };

  it("is open while signed out, whatever this device remembers", () => {
    expect(sideOf(undefined, "recruiter")).toBeUndefined();
  });

  it("is the side they signed in on, before the form is finished", () => {
    expect(sideOf(nobody, "recruiter")).toBe("recruiter");
    expect(sideOf(nobody, "candidate")).toBe("candidate");
  });

  it("follows the account and not the device once there is one", () => {
    expect(sideOf({ recruiter: { status: "review" }, candidate: null }, "candidate")).toBe("recruiter");
    expect(sideOf({ recruiter: null, candidate: { name: "Asha" } }, "recruiter")).toBe("candidate");
  });
});
