import { describe, expect, it } from "vitest";
import { analyticsAvailable, parseConsent } from "../src/analytics";

describe("analyticsAvailable", () => {
  it("is only available on the hosted website", () => {
    expect(analyticsAvailable("aescanes.github.io", false, null)).toBe(true);
    expect(analyticsAvailable("localhost", false, null)).toBe(false);
    expect(analyticsAvailable("tauri.localhost", false, null)).toBe(false);
  });
  it("allows localhost only in dev mode", () => {
    expect(analyticsAvailable("localhost", false, null, true)).toBe(true);
    expect(analyticsAvailable("localhost", true, null, true)).toBe(false);
  });
  it("is never available in the desktop app", () => {
    expect(analyticsAvailable("aescanes.github.io", true, null)).toBe(false);
  });
  it("respects Do Not Track", () => {
    expect(analyticsAvailable("aescanes.github.io", false, "1")).toBe(false);
  });
});

describe("parseConsent", () => {
  it("accepts only the two known values", () => {
    expect(parseConsent("granted")).toBe("granted");
    expect(parseConsent("denied")).toBe("denied");
    for (const bad of [null, undefined, "", "yes", 1, {}]) expect(parseConsent(bad)).toBeNull();
  });
});
