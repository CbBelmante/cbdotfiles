import { $ } from "bun";
import { existsSync } from "fs";
import type { IModule } from "./index";
import { DOTFILES_DIR, HOME, isMacos } from "../helpers";
import { log, tracker } from "../log";

// ---------------------------------------------------------------------------
// macOS: layout de teclado ABNT2
// ---------------------------------------------------------------------------

async function setupKeyboardLayout() {
  log.title("keyboard-layout", "Layout de teclado");

  let currentLayout = "";
  try {
    currentLayout = (
      await $`defaults read com.apple.HIToolbox AppleCurrentKeyboardLayoutInputSourceID`.text()
    ).trim();
  } catch {}

  if (currentLayout === "com.apple.keylayout.Brazilian-ABNT2") {
    log.ok("Layout de teclado ja e ABNT2");
    tracker.skipped("keyboard layout");
    return;
  }

  log.add("Configurando layout de teclado ABNT2...");

  const swiftCode = `
import Carbon
let conditions = [kTISPropertyInputSourceCategory!: kTISCategoryKeyboardInputSource!] as CFDictionary
if let sources = TISCreateInputSourceList(conditions, true)?.takeRetainedValue() as? [TISInputSource] {
    for source in sources {
        let id = Unmanaged<CFString>.fromOpaque(TISGetInputSourceProperty(source, kTISPropertyInputSourceID)!).takeUnretainedValue() as String
        if id.contains("ABNT2") {
            TISEnableInputSource(source)
            TISSelectInputSource(source)
            print("ok")
        }
    }
}`;

  try {
    const result = (await $`swift -e ${swiftCode}`.text()).trim();
    if (result === "ok") {
      await $`defaults write com.apple.HIToolbox AppleCurrentKeyboardLayoutInputSourceID -string "com.apple.keylayout.Brazilian-ABNT2"`;
      await $`defaults write com.apple.HIToolbox AppleSelectedInputSources -array '{ InputSourceKind = "Keyboard Layout"; "KeyboardLayout Name" = "Brazilian-ABNT2"; }'`;
      log.ok("Layout de teclado configurado: Brazilian – ABNT2");
      tracker.configured("keyboard layout");
    }
  } catch {
    log.warn("Falha ao configurar layout ABNT2 — configure manualmente:");
    log.warn("  Ajustes > Teclado > Layouts de Teclado > Editar > + > Brazilian – ABNT2");
    tracker.warning("keyboard layout");
  }
}

// ---------------------------------------------------------------------------
// macOS: LinearMouse (botoes laterais do mouse)
// ---------------------------------------------------------------------------

async function setupLinearMouse() {
  log.title("linearmouse", "LinearMouse");

  if (!existsSync("/Applications/LinearMouse.app")) {
    log.add("Instalando LinearMouse via Homebrew...");
    await $`brew install --cask linearmouse`.nothrow();

    if (existsSync("/Applications/LinearMouse.app")) {
      log.ok("LinearMouse instalado");
      tracker.installed("LinearMouse");

      // Abre pela primeira vez (precisa conceder permissao de Acessibilidade)
      await $`open -a LinearMouse`.nothrow();
      log.warn("Conceda permissao de Acessibilidade ao LinearMouse:");
      log.warn("  Ajustes > Privacidade e Seguranca > Acessibilidade");
    } else {
      log.warn("Falha ao instalar LinearMouse — instale manualmente:");
      log.warn("  brew install --cask linearmouse");
      tracker.warning("LinearMouse");
      return;
    }
  } else {
    log.ok("LinearMouse ja instalado");
    tracker.skipped("LinearMouse install");
  }

  // Aplica config (botoes laterais -> troca de desktop)
  const configDir = `${HOME}/.config/linearmouse`;
  const configFile = `${configDir}/linearmouse.json`;
  const sourceConfig = `${DOTFILES_DIR}/linearmouse/linearmouse.json`;

  if (!existsSync(sourceConfig)) {
    log.warn("Config do LinearMouse nao encontrada nos dotfiles");
    tracker.warning("LinearMouse config");
    return;
  }

  await $`mkdir -p ${configDir}`;
  await $`cp ${sourceConfig} ${configFile}`;
  log.ok("LinearMouse configurado (botoes laterais -> troca de desktop)");

  // Reinicia pra aplicar
  await $`killall LinearMouse 2>/dev/null`.nothrow();
  await Bun.sleep(1000);
  await $`open -a LinearMouse`.nothrow();
  log.ok("LinearMouse reiniciado");

  tracker.configured("LinearMouse");
}

// ---------------------------------------------------------------------------
// Module
// ---------------------------------------------------------------------------

export const keyboard: IModule = {
  id: "keyboard",
  name: "Keyboard & Mouse",
  emoji: "⌨️",
  description: "Layout ABNT2 + LinearMouse (botoes laterais do mouse)",
  installsSoftware: true,
  platforms: ["macos"],

  async run() {
    if (!isMacos()) return;

    await setupKeyboardLayout();
    await setupLinearMouse();
  },
};
