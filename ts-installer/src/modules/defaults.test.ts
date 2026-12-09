import { describe, test, expect } from "bun:test";
import { DEV_TOOLS_ENABLED } from "../defaults";

describe("defaults", () => {
  test("tailscale is in DEV_TOOLS_ENABLED", () => {
    const tailscale = DEV_TOOLS_ENABLED.find((t) => t.id === "tailscale");
    expect(tailscale).toBeDefined();
    expect(tailscale!.defaultInstall).toBe(false);
  });

  test("all DEV_TOOLS_ENABLED have unique ids", () => {
    const ids = DEV_TOOLS_ENABLED.map((t) => t.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });
});
