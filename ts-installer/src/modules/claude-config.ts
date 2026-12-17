import type { IModule } from "./index";
import { select } from "@inquirer/prompts";
import { DOTFILES_DIR, HOME, isMacos } from "../helpers";
import { log, tracker } from "../log";
import { existsSync, lstatSync, readdirSync, readlinkSync, symlinkSync, unlinkSync, mkdirSync } from "fs";
import { join } from "path";

const CLAUDE_DIR = join(HOME, ".claude");
const SOURCE_DIR = join(DOTFILES_DIR, "claude");
const LOCAL_SOURCE_DIR = join(DOTFILES_DIR, "local", "claude");

type Mode = "merge" | "override";

function ensureDir(path: string) {
  if (!existsSync(path)) mkdirSync(path, { recursive: true });
}

function mergeDir(sourceDir: string, targetDir: string): { linked: number; skipped: number; updated: number } {
  ensureDir(targetDir);

  if (lstatSync(targetDir).isSymbolicLink()) {
    unlinkSync(targetDir);
    mkdirSync(targetDir, { recursive: true });
  }

  const items = readdirSync(sourceDir);
  let linked = 0, skipped = 0, updated = 0;

  for (const item of items) {
    const src = join(sourceDir, item);
    const dst = join(targetDir, item);

    let dstExists = false;
    try { lstatSync(dst); dstExists = true; } catch {}

    if (dstExists) {
      const stat = lstatSync(dst);
      if (stat.isSymbolicLink()) {
        const currentLink = readlinkSync(dst);
        if (currentLink === src) { skipped++; continue; }
        if (currentLink.startsWith(SOURCE_DIR) || currentLink.startsWith(LOCAL_SOURCE_DIR)) {
          unlinkSync(dst);
          symlinkSync(src, dst);
          updated++;
          continue;
        }
      }
      skipped++;
      continue;
    }

    symlinkSync(src, dst);
    linked++;
  }

  return { linked, skipped, updated };
}

function overrideDir(sourceDir: string, targetDir: string) {
  let dstExists = false;
  try { lstatSync(targetDir); dstExists = true; } catch {}

  if (dstExists) {
    const stat = lstatSync(targetDir);
    if (stat.isSymbolicLink()) {
      unlinkSync(targetDir);
    } else if (stat.isDirectory()) {
      require("child_process").execSync(`rm -rf "${targetDir}"`);
    }
  }

  symlinkSync(sourceDir, targetDir);
}

export const claudeConfig: IModule = {
  id: "claude-config",
  name: "Claude Config",
  emoji: "🤖",
  description: "Skills, agents, guides e templates do Claude Code",
  installsSoftware: false,

  async run() {
    log.title("claude", "Claude Code Config");

    ensureDir(CLAUDE_DIR);

    const hasExistingSkills = existsSync(join(CLAUDE_DIR, "skills")) &&
      !lstatSync(join(CLAUDE_DIR, "skills")).isSymbolicLink() &&
      readdirSync(join(CLAUDE_DIR, "skills")).length > 0;

    let mode: Mode = "merge";

    if (!hasExistingSkills) {
      mode = await select({
        message: "Como instalar skills e agents?",
        default: "merge",
        choices: [
          { value: "merge" as Mode, name: "Merge", description: "Symlink individual — convive com FlowForge e outros" },
          { value: "override" as Mode, name: "Override", description: "Substitui ~/.claude/skills e agents por symlink direto" },
        ],
      });
    }

    const dirs = ["skills", "agents", "guides", "templates"];

    if (mode === "merge") {
      log.add("Modo merge: criando symlinks individuais...");
      for (const dir of dirs) {
        const src = join(SOURCE_DIR, dir);
        const dst = join(CLAUDE_DIR, dir);
        if (!existsSync(src)) continue;

        const result = mergeDir(src, dst);
        const total = readdirSync(dst).length;
        log.ok(`${dir}: ${result.linked} novos, ${result.updated} atualizados, ${result.skipped} mantidos (total: ${total})`);
      }

      for (const dir of dirs) {
        const src = join(LOCAL_SOURCE_DIR, dir);
        if (!existsSync(src)) continue;

        const result = mergeDir(src, join(CLAUDE_DIR, dir));
        log.ok(`${dir} (local): ${result.linked} novos, ${result.updated} atualizados, ${result.skipped} mantidos`);
      }
    } else {
      log.add("Modo override: substituindo por symlinks diretos...");
      if (existsSync(LOCAL_SOURCE_DIR)) {
        log.warn("local/claude existe mas o modo override nao o inclui — use merge para somar as duas camadas");
      }
      for (const dir of dirs) {
        const src = join(SOURCE_DIR, dir);
        const dst = join(CLAUDE_DIR, dir);
        if (!existsSync(src)) continue;

        overrideDir(src, dst);
        const count = readdirSync(src).length;
        log.ok(`${dir}: ${count} items (symlink direto)`);
      }
    }

    tracker.configured("claude");
  },
};
