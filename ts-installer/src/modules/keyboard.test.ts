import { describe, test, expect } from "bun:test";
import { existsSync } from "fs";
import { resolve } from "path";

const DOTFILES_DIR = resolve(import.meta.dir, "../../..");

describe("keyboard module", () => {
  test("linearmouse config exists in dotfiles", () => {
    const configPath = `${DOTFILES_DIR}/linearmouse/linearmouse.json`;
    expect(existsSync(configPath)).toBe(true);
  });

  test("linearmouse config is valid JSON", async () => {
    const configPath = `${DOTFILES_DIR}/linearmouse/linearmouse.json`;
    const content = await Bun.file(configPath).json();
    expect(content.$schema).toContain("linearmouse");
    expect(content.schemes).toBeArray();
    expect(content.schemes.length).toBeGreaterThan(0);
  });

  test("linearmouse config has button mappings for desktop switching", async () => {
    const configPath = `${DOTFILES_DIR}/linearmouse/linearmouse.json`;
    const content = await Bun.file(configPath).json();
    const mappings = content.schemes[0].buttons.mappings;

    const rightMapping = mappings.find((m: any) => m.action === "missionControl.spaceRight");
    const leftMapping = mappings.find((m: any) => m.action === "missionControl.spaceLeft");

    expect(rightMapping).toBeDefined();
    expect(leftMapping).toBeDefined();
    expect(rightMapping.button).toBe(3);
    expect(leftMapping.button).toBe(4);
  });
});
