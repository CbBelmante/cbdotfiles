import { describe, test, expect } from "bun:test";
import { ALL_MODULES, getModuleById } from "./index";

describe("module registry", () => {
  test("all modules have unique ids", () => {
    const ids = ALL_MODULES.map((m) => m.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  test("all modules have required fields", () => {
    for (const mod of ALL_MODULES) {
      expect(mod.id).toBeTruthy();
      expect(mod.name).toBeTruthy();
      expect(mod.emoji).toBeTruthy();
      expect(mod.description).toBeTruthy();
      expect(typeof mod.run).toBe("function");
    }
  });

  test("keyboard module exists and is macOS only", () => {
    const mod = getModuleById("keyboard");
    expect(mod).toBeDefined();
    expect(mod!.platforms).toContain("macos");
  });

  test("keybinds module exists and runs on all platforms", () => {
    const mod = getModuleById("keybinds");
    expect(mod).toBeDefined();
    expect(mod!.platforms).toBeUndefined();
  });

  test("keyboard runs before keybinds", () => {
    const keyboardIdx = ALL_MODULES.findIndex((m) => m.id === "keyboard");
    const keybindsIdx = ALL_MODULES.findIndex((m) => m.id === "keybinds");
    expect(keyboardIdx).toBeLessThan(keybindsIdx);
  });

  test("shell-tools does not contain AeroSpace", () => {
    const mod = getModuleById("shell-tools");
    expect(mod!.description).not.toContain("AeroSpace");
  });
});
