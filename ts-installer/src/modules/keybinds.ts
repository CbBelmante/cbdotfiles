import { $ } from "bun";
import { existsSync, lstatSync } from "fs";
import { select } from "@inquirer/prompts";
import type { IModule } from "./index";
import { DOTFILES_DIR, HOME, commandExists, getDesktop, isMacos, symlink } from "../helpers";
import { log, tracker } from "../log";

// ---------------------------------------------------------------------------
// Linux: Hyprland / COSMIC keybinds (gerados de keybinds.conf)
// ---------------------------------------------------------------------------

async function setupLinuxKeybinds() {
  const desktop = await getDesktop();

  await $`bash ${DOTFILES_DIR}/keybinds/generate.sh`;

  const generated = `${DOTFILES_DIR}/keybinds/generated`;

  // Hyprland
  const hyprDir = `${HOME}/.config/hypr`;
  if (desktop === "omarchy" || desktop === "hyprland" || existsSync(hyprDir)) {
    const isLua = existsSync(`${hyprDir}/hyprland.lua`);
    const file = isLua ? "bindings.lua" : "bindings.conf";
    const source = `${generated}/hyprland-${isLua ? "bindings.lua" : "bindings.conf"}`;
    const target = `${hyprDir}/${file}`;

    if (existsSync(source)) {
      if (existsSync(target) && !lstatSync(target).isSymbolicLink()) {
        const stamp = new Date().toISOString().slice(0, 10);
        const backup = `${target}.cbdotfiles-${stamp}.bak`;
        if (!existsSync(backup)) {
          await $`cp ${target} ${backup}`;
          log.ok(`backup: ${file} -> ${file}.cbdotfiles-${stamp}.bak`);
        }
      }

      await symlink(source, target);
      log.ok(`~/.config/hypr/${file} -> cbdotfiles (gerado)`);
      if (isLua) log.ok("Omarchy 4+ detectado (hyprland.lua) — formato Lua");
    }
  }

  // COSMIC
  const cosmicDir = `${HOME}/.config/cosmic`;
  if (desktop === "cosmic" || existsSync(cosmicDir)) {
    const cosmicCustom = `${generated}/cosmic-custom.ron`;
    if (existsSync(cosmicCustom)) {
      const shortcutsDir = `${cosmicDir}/com.system76.CosmicSettings.Shortcuts/v1`;
      await $`mkdir -p ${shortcutsDir}`;
      await $`cp ${cosmicCustom} ${shortcutsDir}/custom`;
      log.ok("~/.config/cosmic/.../Shortcuts/v1/custom -> cbdotfiles (generated)");
    }

    const actionsDir = `${cosmicDir}/com.system76.CosmicSettings.Shortcuts/v1`;
    await $`mkdir -p ${actionsDir}`;
    await Bun.write(`${actionsDir}/system_actions`, '{ Terminal: "kitty" }');
    log.ok("COSMIC terminal padrao -> kitty");
  }

  if (!["omarchy", "hyprland", "sway", "cosmic"].includes(desktop)) {
    log.warn(`Desktop '${desktop}' nao suporta keybinds automaticos`);
    log.warn("Configs gerados em: keybinds/generated/");
    tracker.warning(`${desktop} sem suporte`);
  }
}

// ---------------------------------------------------------------------------
// macOS: AeroSpace keybinds + JankyBorders
// ---------------------------------------------------------------------------

async function setupAeroSpaceKeybinds() {
  if (!existsSync("/Applications/AeroSpace.app")) {
    log.add("Instalando AeroSpace...");
    await $`brew install --cask nikitabobko/tap/aerospace`.nothrow();
    if (!existsSync("/Applications/AeroSpace.app")) {
      log.warn("Falha ao instalar AeroSpace");
      return false;
    }
    log.ok("AeroSpace instalado");
    tracker.installed("AeroSpace");
  }

  log.add("Gerando keybinds AeroSpace...");
  await $`bash ${DOTFILES_DIR}/keybinds/generate.sh`.nothrow();

  const aeroConfig = `${DOTFILES_DIR}/aerospace/aerospace.toml`;
  if (existsSync(aeroConfig)) {
    await symlink(aeroConfig, `${HOME}/.aerospace.toml`);
    log.ok("~/.aerospace.toml -> cbdotfiles (gerado)");
  }

  // JankyBorders (borda visual na janela ativa)
  if (!(await commandExists("borders"))) {
    log.add("Instalando JankyBorders...");
    await $`brew tap FelixKratz/formulae`.nothrow();
    await $`brew trust FelixKratz/formulae`.nothrow();
    await $`brew install borders`.nothrow();
    if (await commandExists("borders")) {
      log.ok("JankyBorders instalado");
      tracker.installed("JankyBorders");
    }
  } else {
    log.ok("JankyBorders ja instalado");
    tracker.skipped("JankyBorders");
  }

  const bordersConfig = `${DOTFILES_DIR}/borders/bordersrc`;
  if (existsSync(bordersConfig)) {
    await symlink(bordersConfig, `${HOME}/.config/borders/bordersrc`);
    log.ok("~/.config/borders/bordersrc -> cbdotfiles");
  }

  await $`aerospace reload-config 2>/dev/null`.nothrow();
  log.ok("AeroSpace config recarregada");

  tracker.configured("aerospace keybinds");
  return true;
}

// ---------------------------------------------------------------------------
// macOS: skhd keybinds (alternativa leve sem tiling)
// ---------------------------------------------------------------------------

async function setupSkhdKeybinds() {
  log.add("Configurando skhd (atalhos sem tiling WM)...");

  await $`bash ${DOTFILES_DIR}/keybinds/generate.sh`.nothrow();

  if (!(await commandExists("skhd"))) {
    log.add("Instalando skhd...");
    await $`brew install koekeishiya/formulae/skhd`.nothrow();
    if (await commandExists("skhd")) {
      log.ok("skhd instalado");
      tracker.installed("skhd");
    } else {
      log.warn("Falha ao instalar skhd");
      return;
    }
  } else {
    log.ok("skhd ja instalado");
  }

  const skhdrc = `${DOTFILES_DIR}/keybinds/generated/skhdrc`;
  if (existsSync(skhdrc)) {
    const skhdDir = `${HOME}/.config/skhd`;
    await $`mkdir -p ${skhdDir}`;
    await symlink(skhdrc, `${skhdDir}/skhdrc`);
    log.ok("~/.config/skhd/skhdrc -> cbdotfiles (gerado)");
  }

  await $`skhd --reload 2>/dev/null`.nothrow();
  await $`brew services start skhd 2>/dev/null`.nothrow();
  log.ok("skhd ativo");

  tracker.configured("skhd keybinds");
}

// ---------------------------------------------------------------------------
// macOS: symbolichotkeys (atalhos nativos)
// ---------------------------------------------------------------------------

async function setupMacOSHotkeys() {
  const hotkeysScript = `${DOTFILES_DIR}/macos/symbolichotkeys.sh`;
  if (existsSync(hotkeysScript)) {
    await $`bash ${hotkeysScript}`.nothrow();
    log.ok("atalhos nativos do macOS remapeados (print -> Cmd+Shift+S)");
    tracker.configured("macOS hotkeys");
  }
}

// ---------------------------------------------------------------------------
// Module
// ---------------------------------------------------------------------------

export const keybinds: IModule = {
  id: "keybinds",
  name: "Keybinds",
  emoji: "🎹",
  description: "Atalhos de WM (AeroSpace/skhd/Hyprland/COSMIC) + hotkeys nativos",
  installsSoftware: true,

  async run() {
    log.title("keybinds", "Keybinds");

    if (isMacos()) {
      const wmChoice = await select({
        message: "Atalhos de teclado no macOS:",
        choices: [
          {
            name: "skhd (so atalhos, sem tiling)",
            value: "skhd" as const,
            description: "Leve: abre apps, fullscreen, etc. Sem gerenciamento de janelas.",
          },
          {
            name: "AeroSpace (tiling WM + atalhos)",
            value: "aerospace" as const,
            description: "Tiling automatico + todos os atalhos. Mais pesado.",
          },
        ],
      });

      if (wmChoice === "aerospace") {
        await setupAeroSpaceKeybinds();
      } else {
        await setupSkhdKeybinds();
      }
      await setupMacOSHotkeys();
    } else {
      await setupLinuxKeybinds();
    }

    tracker.configured("keybinds");
  },
};
