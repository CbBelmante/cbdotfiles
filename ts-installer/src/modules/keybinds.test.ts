import { describe, test, expect } from "bun:test";
import { existsSync } from "fs";
import { resolve } from "path";

const DOTFILES_DIR = resolve(import.meta.dir, "../../..");

describe("keybinds module", () => {
  test("symbolichotkeys script exists", () => {
    expect(existsSync(`${DOTFILES_DIR}/macos/symbolichotkeys.sh`)).toBe(true);
  });

  test("symbolichotkeys script is idempotent (checks Darwin)", async () => {
    const content = await Bun.file(`${DOTFILES_DIR}/macos/symbolichotkeys.sh`).text();
    expect(content).toContain('uname');
    expect(content).toContain("Darwin");
  });

  test("keybinds generate script exists", () => {
    expect(existsSync(`${DOTFILES_DIR}/keybinds/generate.sh`)).toBe(true);
  });

  test("keybinds source config exists", () => {
    expect(existsSync(`${DOTFILES_DIR}/keybinds/keybinds.conf`)).toBe(true);
  });

  test("aerospace config exists", () => {
    expect(existsSync(`${DOTFILES_DIR}/aerospace/aerospace.toml`)).toBe(true);
  });

  test("borders config exists", () => {
    expect(existsSync(`${DOTFILES_DIR}/borders/bordersrc`)).toBe(true);
  });

  test("skhd config is generated", () => {
    expect(existsSync(`${DOTFILES_DIR}/keybinds/generated/skhdrc`)).toBe(true);
  });

  test("skhd config has correct format (mod + mod - key : cmd)", async () => {
    const content = await Bun.file(`${DOTFILES_DIR}/keybinds/generated/skhdrc`).text();
    expect(content).toContain("cmd - return : bash ~/Workspaces/cbdotfiles/keybinds/aero-ghostty.sh");
    expect(content).toContain("cmd + shift - b : open -na");
    expect(content).toContain("ctrl - f : osascript");
  });

  test("skhd config has Ctrl+F fullscreen toggle", async () => {
    const content = await Bun.file(`${DOTFILES_DIR}/keybinds/generated/skhdrc`).text();
    expect(content).toContain("ctrl - f");
    expect(content).toContain("key code 3");
  });

  test("keybinds.conf has SKHD type defined", async () => {
    const content = await Bun.file(`${DOTFILES_DIR}/keybinds/keybinds.conf`).text();
    expect(content).toContain("SKHD");
    expect(content).toContain("CMD_SKHD");
  });

  test("vars.conf has skhd variables", async () => {
    const content = await Bun.file(`${DOTFILES_DIR}/keybinds/vars.conf`).text();
    expect(content).toContain("SKHD_TERMINAL=");
    expect(content).toContain("SKHD_BROWSER=");
    expect(content).toContain("SKHD_EDITOR=");
  });
});
