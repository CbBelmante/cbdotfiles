import { $ } from "bun";
import { existsSync, lstatSync, readdirSync } from "fs";
import type { IModule, IRunContext } from "./index";
import {
  DOTFILES_DIR,
  HOME,
  checkboxWithAll,
  commandExists,
  getDistro,
  isMacos,
  pkgInstall,
  symlink,
  versionGte,
} from "../helpers";
import { log, tracker } from "../log";
import { EDITOR, DEV_TOOLS_ENABLED } from "../defaults";

// ---------------------------------------------------------------------------
// Dev tool definitions
// ---------------------------------------------------------------------------

interface IDevTool {
  id: string;
  name: string;
  emoji: string;
  isInstalled: () => Promise<boolean>;
  install: (distro: string) => Promise<void>;
  configure?: () => Promise<void>;
}

const NVIM_MIN_VERSION = EDITOR.nvimMinVersion;

const DEV_TOOLS: IDevTool[] = [
  {
    id: "nvim",
    name: "Neovim",
    emoji: "✏️",
    async isInstalled() {
      return commandExists("nvim");
    },
    async install(distro) {
      // Verifica versao se ja existe
      if (await commandExists("nvim")) {
        const versionOutput = (await $`nvim --version`.text()).split("\n")[0];
        const current = versionOutput.match(/\d+\.\d+\.\d+/)?.[0] || "0.0.0";
        if (versionGte(current, NVIM_MIN_VERSION)) {
          log.ok(`Neovim ja instalado: v${current} (>= ${NVIM_MIN_VERSION})`);
          return;
        }
        log.warn(`Neovim v${current} encontrado, mas LazyVim requer >= ${NVIM_MIN_VERSION}`);
      }

      log.add(`Instalando Neovim >= ${NVIM_MIN_VERSION}...`);
      if (distro === "arch" || distro === "macos") {
        await pkgInstall("neovim");
      } else {
        await $`mkdir -p ${HOME}/.local/bin ${HOME}/.local/nvim`;
        log.add("Baixando Neovim do GitHub (latest stable)...");
        await $`curl -sL https://github.com/neovim/neovim/releases/latest/download/nvim-linux-x86_64.tar.gz -o /tmp/nvim.tar.gz`;
        await $`tar xz --strip-components=1 -C ${HOME}/.local/nvim/ -f /tmp/nvim.tar.gz`;
        await $`rm -f /tmp/nvim.tar.gz`;
        await $`ln -sf ${HOME}/.local/nvim/bin/nvim ${HOME}/.local/bin/nvim`;
        await $`chmod +x ${HOME}/.local/bin/nvim`;
      }

      const nvimBin = `${HOME}/.local/bin/nvim`;
      if ((await commandExists("nvim")) || existsSync(nvimBin)) {
        try {
          const ver = (await $`${nvimBin} --version`.text())
            .split("\n")[0]
            .match(/\d+\.\d+\.\d+/)?.[0];
          log.ok(`Neovim v${ver} instalado`);
        } catch {
          const ver = (await $`nvim --version`.text())
            .split("\n")[0]
            .match(/\d+\.\d+\.\d+/)?.[0];
          log.ok(`Neovim v${ver} instalado`);
        }
      } else {
        log.warn("Falha ao instalar Neovim");
      }
    },
    async configure() {
      await $`mkdir -p ${HOME}/.config`;
      const nvimConfig = `${HOME}/.config/nvim`;

      if (existsSync(nvimConfig) && !lstatSync(nvimConfig).isSymbolicLink()) {
        const backup = `${nvimConfig}.bak.${new Date().toISOString().slice(0, 10).replace(/-/g, "")}`;
        log.warn(`Backup: ~/.config/nvim -> ${backup}`);
        await $`mv ${nvimConfig} ${backup}`;
      }

      await $`ln -sfn ${DOTFILES_DIR}/nvim ${nvimConfig}`;
      log.ok("~/.config/nvim -> cbdotfiles");

      // markdownlint-cli2 config (desabilita MD013/MD058)
      await symlink(
        `${DOTFILES_DIR}/nvim/.markdownlint-cli2.yaml`,
        `${HOME}/.markdownlint-cli2.yaml`
      );
      log.ok("~/.markdownlint-cli2.yaml -> cbdotfiles");

      // ImageMagick 7 (dependencia do image.nvim — v6 nao suporta SVG inline)
      if (await commandExists("magick")) {
        log.ok("ImageMagick 7 (magick) ja instalado");
      } else {
        const distro = await getDistro();
        if (distro === "arch" || distro === "macos") {
          log.add("Instalando ImageMagick...");
          await pkgInstall("imagemagick");
        } else {
          // Debian/Ubuntu/Pop: apt instala v6, precisa baixar v7 binario
          log.add("Instalando ImageMagick 7 (AppImage)...");
          await $`mkdir -p ${HOME}/.local/bin`;
          await $`curl -sL https://imagemagick.org/archive/binaries/magick -o ${HOME}/.local/bin/magick`.nothrow();
          await $`chmod +x ${HOME}/.local/bin/magick`.nothrow();
        }
        if (await commandExists("magick")) {
          log.ok("ImageMagick 7 instalado");
        } else {
          log.warn("Falha ao instalar ImageMagick 7 — instale manualmente");
        }
      }

      // luarocks para image.nvim (magick rock)
      if (!(await commandExists("luarocks"))) {
        log.add("Instalando luarocks (dependencia do image.nvim)...");
        await pkgInstall("luarocks");
        if (await commandExists("luarocks")) {
          log.ok("luarocks instalado");
        } else {
          log.warn("Falha ao instalar luarocks — instale manualmente");
        }
      } else {
        log.ok("luarocks ja instalado");
      }

      // luarocks magick (binding Lua para ImageMagick)
      if (await commandExists("luarocks")) {
        try {
          const rocks = await $`luarocks --local list magick 2>/dev/null`.text();
          if (!rocks.includes("magick")) {
            log.add("Instalando luarocks magick...");
            await $`luarocks --local --lua-version=5.1 install magick`.nothrow();
          }
          log.ok("luarocks magick instalado");
        } catch {
          log.warn("Falha ao instalar luarocks magick — instale manualmente: luarocks --local --lua-version=5.1 install magick");
        }
      }

      // Mermaid CLI (mmdc) para diagram.nvim renderizar Mermaid no terminal
      if (!(await commandExists("mmdc"))) {
        if (await commandExists("npm")) {
          log.add("Instalando mermaid-cli (mmdc)...");
          await $`npm install -g @mermaid-js/mermaid-cli`.nothrow();
          if (await commandExists("mmdc")) {
            log.ok("mmdc instalado (mermaid-cli)");
          } else {
            log.warn("Falha ao instalar mmdc — instale manualmente: npm i -g @mermaid-js/mermaid-cli");
          }
        } else {
          log.warn("npm nao encontrado — mmdc nao instalado (instale Node primeiro via shell-tools)");
        }
      } else {
        log.ok("mmdc ja instalado (mermaid-cli)");
      }

      // claudecode.nvim cuida da integracao Claude Code <-> Neovim via WebSocket
    },
  },
  {
    id: "tmux",
    name: "tmux",
    emoji: "🪟",
    async isInstalled() {
      return commandExists("tmux");
    },
    async install(distro) {
      if (await commandExists("tmux")) {
        const version = (await $`tmux -V`.text()).trim();
        log.ok(`tmux ja instalado: ${version}`);
        return;
      }

      log.add("Instalando tmux...");
      await pkgInstall("tmux");
      if (await commandExists("tmux")) {
        const version = (await $`tmux -V`.text()).trim();
        log.ok(`tmux instalado: ${version}`);
      } else {
        log.warn("Falha ao instalar tmux");
      }
    },
    async configure() {
      // Symlink config
      await symlink(
        `${DOTFILES_DIR}/tmux/tmux.conf`,
        `${HOME}/.tmux.conf`
      );
      log.ok("~/.tmux.conf -> cbdotfiles");

      // Instalar TPM (Tmux Plugin Manager)
      const tpmDir = `${HOME}/.tmux/plugins/tpm`;
      if (!existsSync(tpmDir)) {
        log.add("Instalando TPM (Tmux Plugin Manager)...");
        await $`git clone https://github.com/tmux-plugins/tpm ${tpmDir}`.nothrow();
        if (existsSync(tpmDir)) {
          log.ok("TPM instalado");
        } else {
          log.warn("Falha ao instalar TPM — instale manualmente");
        }
      } else {
        log.ok("TPM ja instalado");
      }

      // Instalar plugins via TPM
      const tpmInstall = `${tpmDir}/bin/install_plugins`;
      if (existsSync(tpmInstall)) {
        log.add("Instalando plugins do tmux...");
        await $`${tpmInstall}`.nothrow();
        log.ok("Plugins do tmux instalados");
      }
    },
  },
  {
    id: "zellij",
    name: "Zellij",
    emoji: "🖥️",
    async isInstalled() {
      return commandExists("zellij");
    },
    async install(distro) {
      if (await commandExists("zellij")) {
        const version = (await $`zellij --version`.text()).trim();
        log.ok(`Zellij ja instalado: ${version}`);
        return;
      }

      log.add("Instalando Zellij...");
      if (distro === "arch" || distro === "macos") {
        await pkgInstall("zellij");
      } else {
        await $`mkdir -p ${HOME}/.local/bin`;
        await $`curl -sL https://github.com/zellij-org/zellij/releases/latest/download/zellij-x86_64-unknown-linux-musl.tar.gz -o /tmp/zellij.tar.gz`;
        await $`tar xz -C ${HOME}/.local/bin/ -f /tmp/zellij.tar.gz`;
        await $`rm -f /tmp/zellij.tar.gz`;
        await $`chmod +x ${HOME}/.local/bin/zellij`;
      }
      log.ok("Zellij instalado");
    },
    async configure() {
      await $`mkdir -p ${HOME}/.config/zellij/layouts`;
      await symlink(
        `${DOTFILES_DIR}/zellij/config.kdl`,
        `${HOME}/.config/zellij/config.kdl`
      );
      log.ok("~/.config/zellij/config.kdl -> cbdotfiles");

      const zellijDir = `${DOTFILES_DIR}/zellij`;
      const layouts = readdirSync(zellijDir).filter(
        (f) => f.endsWith(".kdl") && f !== "config.kdl"
      );

      for (const layout of layouts) {
        await symlink(
          `${zellijDir}/${layout}`,
          `${HOME}/.config/zellij/layouts/${layout}`
        );
        log.ok(`~/.config/zellij/layouts/${layout} -> cbdotfiles`);
      }
    },
  },
  {
    id: "vscode",
    name: "VS Code",
    emoji: "💻",
    async isInstalled() {
      if (isMacos() && existsSync("/Applications/Visual Studio Code.app")) return true;
      return commandExists("code");
    },
    async install(distro) {
      if (await commandExists("code")) {
        const version = (await $`code --version`.text()).split("\n")[0].trim();
        log.ok(`VS Code ja instalado: ${version}`);
        return;
      }

      log.add("Instalando VS Code...");
      switch (distro) {
        case "arch":
          await pkgInstall("code");
          break;
        case "macos":
          await $`brew install --cask visual-studio-code`;
          break;
        case "debian":
          await $`curl -fsSL https://packages.microsoft.com/keys/microsoft.asc -o /tmp/microsoft-key.asc`;
          await $`sudo gpg --yes --dearmor -o /usr/share/keyrings/microsoft.gpg /tmp/microsoft-key.asc`;
          await $`rm -f /tmp/microsoft-key.asc`;
          await $`sudo bash -c 'echo "deb [signed-by=/usr/share/keyrings/microsoft.gpg] https://packages.microsoft.com/repos/code stable main" > /etc/apt/sources.list.d/vscode.list'`;
          await $`sudo apt update -qq`.quiet();
          await $`sudo apt install -y code`;
          break;
        case "fedora":
          await $`sudo rpm --import https://packages.microsoft.com/keys/microsoft.asc`;
          await $`sudo bash -c 'echo -e "[code]\nname=Visual Studio Code\nbaseurl=https://packages.microsoft.com/yumrepos/vscode\nenabled=1\ngpgcheck=1\ngpgkey=https://packages.microsoft.com/keys/microsoft.asc" > /etc/yum.repos.d/vscode.repo'`;
          await $`sudo dnf install -y code`;
          break;
      }
      if (await commandExists("code")) log.ok("VS Code instalado");
    },
  },
  {
    id: "gitkraken",
    name: "GitKraken",
    emoji: "🐙",
    async isInstalled() {
      if (await commandExists("gitkraken")) return true;
      if (isMacos()) return existsSync("/Applications/GitKraken.app");
      try {
        const flatpakList = await $`flatpak list 2>/dev/null`.text();
        return flatpakList.includes("gitkraken");
      } catch {
        return false;
      }
    },
    async install(distro) {
      log.add("Instalando GitKraken...");
      switch (distro) {
        case "arch":
          await pkgInstall("gitkraken");
          break;
        case "macos":
          await $`brew install --cask gitkraken`;
          break;
        case "debian": {
          log.add("Baixando GitKraken .deb...");
          const deb = "/tmp/gitkraken.deb";
          await $`curl -sL https://release.gitkraken.com/linux/gitkraken-amd64.deb -o ${deb}`;
          await $`sudo dpkg -i ${deb}`.nothrow();
          await $`sudo apt install -f -y`.nothrow();
          await $`rm -f ${deb}`;
          break;
        }
        case "fedora": {
          log.add("Baixando GitKraken .rpm...");
          const rpm = "/tmp/gitkraken.rpm";
          await $`curl -sL https://release.gitkraken.com/linux/gitkraken-amd64.rpm -o ${rpm}`;
          await $`sudo dnf install -y ${rpm}`;
          await $`rm -f ${rpm}`;
          break;
        }
      }
      log.ok("GitKraken instalado");
    },
  },
  {
    id: "lazygit",
    name: "LazyGit",
    emoji: "🦥",
    async isInstalled() {
      return commandExists("lazygit");
    },
    async install(distro) {
      if (await commandExists("lazygit")) {
        const version = (await $`lazygit --version`.text()).split("\n")[0].trim();
        log.ok(`LazyGit ja instalado: ${version}`);
        return;
      }

      log.add("Instalando LazyGit...");
      if (distro === "arch" || distro === "macos") {
        await pkgInstall("lazygit");
      } else {
        try {
          const release = await fetch(
            "https://api.github.com/repos/jesseduffield/lazygit/releases/latest"
          ).then((r) => r.json());

          const version = (release as { tag_name: string }).tag_name.replace("v", "");
          await $`curl -Lo /tmp/lazygit.tar.gz https://github.com/jesseduffield/lazygit/releases/latest/download/lazygit_${version}_Linux_x86_64.tar.gz`;
          await $`tar xf /tmp/lazygit.tar.gz -C /tmp lazygit`;
          await $`sudo install /tmp/lazygit /usr/local/bin`;
          await $`rm -f /tmp/lazygit /tmp/lazygit.tar.gz`;
        } catch {
          log.warn("Falha ao instalar LazyGit");
          return;
        }
      }
      log.ok("LazyGit instalado");
    },
    async configure() {
      await symlink(
        `${DOTFILES_DIR}/lazygit/config.yml`,
        `${HOME}/.config/lazygit/config.yml`
      );
      log.ok("~/.config/lazygit/config.yml -> cbdotfiles");
    },
  },
  {
    id: "delta",
    name: "Delta",
    emoji: "🔀",
    async isInstalled() {
      return commandExists("delta");
    },
    async install(distro) {
      if (await commandExists("delta")) {
        const version = (await $`delta --version`.text()).trim();
        log.ok(`Delta ja instalado: ${version}`);
        return;
      }

      log.add("Instalando Delta (git pager)...");
      if (distro === "arch" || distro === "macos") {
        await pkgInstall("git-delta");
      } else if (await commandExists("cargo")) {
        await $`cargo install git-delta`;
      } else {
        try {
          const release = await fetch(
            "https://api.github.com/repos/dandavison/delta/releases/latest"
          ).then((r) => r.json());

          const version = (release as { tag_name: string }).tag_name;
          const deb = `/tmp/git-delta.deb`;
          await $`curl -Lo ${deb} https://github.com/dandavison/delta/releases/download/${version}/git-delta_${version}_amd64.deb`;
          await $`sudo dpkg -i ${deb}`;
          await $`rm -f ${deb}`;
        } catch {
          log.warn("Falha ao instalar Delta — instale manualmente: cargo install git-delta");
          return;
        }
      }
      if (await commandExists("delta")) {
        const version = (await $`delta --version`.text()).trim();
        log.ok(`Delta instalado: ${version}`);
      }
    },
  },
  {
    id: "gh",
    name: "GitHub CLI",
    emoji: "🐙",
    async isInstalled() {
      return commandExists("gh");
    },
    async install(distro) {
      if (await commandExists("gh")) {
        const version = (await $`gh --version`.text()).split("\n")[0].trim();
        log.ok(`GitHub CLI ja instalado: ${version}`);
        return;
      }

      log.add("Instalando GitHub CLI...");
      switch (distro) {
        case "arch":
          await pkgInstall("github-cli");
          break;
        case "macos":
          await pkgInstall("gh");
          break;
        case "debian": {
          await $`curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /tmp/gh-keyring.gpg`;
          await $`sudo install -o root -g root -m 644 /tmp/gh-keyring.gpg /etc/apt/keyrings/githubcli-archive-keyring.gpg`;
          await $`rm -f /tmp/gh-keyring.gpg`;
          const arch = (await $`dpkg --print-architecture`.text()).trim();
          await $`sudo bash -c 'echo "deb [arch=${arch} signed-by=/etc/apt/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" > /etc/apt/sources.list.d/github-cli.list'`;
          await $`sudo apt update -qq`.quiet();
          await $`sudo apt install -y gh`;
          break;
        }
        case "fedora":
          await $`sudo dnf install -y gh`;
          break;
      }
      if (await commandExists("gh")) log.ok("GitHub CLI instalado");
    },
  },
  {
    id: "lazydocker",
    name: "LazyDocker",
    emoji: "🐳",
    async isInstalled() {
      return commandExists("lazydocker");
    },
    async install(distro) {
      if (await commandExists("lazydocker")) {
        const version = (await $`lazydocker --version`.text()).split("\n")[0].trim();
        log.ok(`LazyDocker ja instalado: ${version}`);
        return;
      }

      log.add("Instalando LazyDocker...");
      if (distro === "arch" || distro === "macos") {
        await pkgInstall("lazydocker");
      } else {
        try {
          const release = await fetch(
            "https://api.github.com/repos/jesseduffield/lazydocker/releases/latest"
          ).then((r) => r.json());

          const version = (release as { tag_name: string }).tag_name.replace("v", "");
          await $`curl -Lo /tmp/lazydocker.tar.gz https://github.com/jesseduffield/lazydocker/releases/latest/download/lazydocker_${version}_Linux_x86_64.tar.gz`;
          await $`tar xf /tmp/lazydocker.tar.gz -C /tmp lazydocker`;
          await $`sudo install /tmp/lazydocker /usr/local/bin`;
          await $`rm -f /tmp/lazydocker /tmp/lazydocker.tar.gz`;
        } catch {
          log.warn("Falha ao instalar LazyDocker");
          return;
        }
      }
      log.ok("LazyDocker instalado");
    },
  },
  {
    id: "tauri",
    name: "Tauri Dev",
    emoji: "🦀",
    async isInstalled() {
      return commandExists("cargo");
    },
    async install(distro) {
      // 1. Rust via rustup
      if (!(await commandExists("cargo"))) {
        log.add("Instalando Rust via rustup...");
        await $`curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y`;
        // Atualiza PATH pra sessao atual
        process.env.PATH = `${HOME}/.cargo/bin:${process.env.PATH}`;
        if (await commandExists("cargo")) {
          const version = (await $`rustc --version`.text()).trim();
          log.ok(`Rust instalado: ${version}`);
        } else {
          log.warn("Falha ao instalar Rust — instale manualmente: https://rustup.rs");
          return;
        }
      } else {
        const version = (await $`rustc --version`.text()).trim();
        log.ok(`Rust ja instalado: ${version}`);
      }

      // 2. Libs de sistema pra Tauri (WebView nativo)
      if (distro === "macos") {
        log.ok("macOS: Xcode CLT fornece WebView nativo (WKWebView)");
      } else {
        log.add("Instalando dependencias de sistema do Tauri...");
        switch (distro) {
          case "arch":
            await pkgInstall(
              "webkit2gtk-4.1", "base-devel", "curl", "wget", "file",
              "openssl", "appmenu-gtk-module", "gtk3",
              "libappindicator-gtk3", "librsvg", "patchelf"
            );
            break;
          case "debian":
            await pkgInstall(
              "libwebkit2gtk-4.1-dev", "build-essential", "curl", "wget",
              "file", "libxdo-dev", "libssl-dev", "libgtk-3-dev",
              "libsoup-3.0-dev", "libayatana-appindicator3-dev",
              "librsvg2-dev", "patchelf"
            );
            break;
          case "fedora":
            await pkgInstall(
              "webkit2gtk4.1-devel", "openssl-devel", "curl", "wget",
              "file", "libappindicator-gtk3-devel", "librsvg2-devel",
              "gtk3-devel", "libsoup3-devel", "patchelf"
            );
            break;
        }
        log.ok("Dependencias de sistema do Tauri instaladas");
      }

      // 3. Tauri CLI
      if (await commandExists("cargo-tauri")) {
        log.ok("cargo-tauri ja instalado");
      } else {
        log.add("Instalando Tauri CLI via cargo (pode demorar)...");
        await $`cargo install tauri-cli --locked`.nothrow();
        if (await commandExists("cargo-tauri")) {
          log.ok("Tauri CLI instalado");
        } else {
          log.warn("Falha ao instalar Tauri CLI — instale manualmente: cargo install tauri-cli");
        }
      }
    },
  },
  {
    id: "sqlite",
    name: "SQLite",
    emoji: "🗄️",
    async isInstalled() {
      return commandExists("sqlite3");
    },
    async install(distro) {
      if (await commandExists("sqlite3")) {
        const version = (await $`sqlite3 --version`.text()).trim().split(" ")[0];
        log.ok(`SQLite ja instalado: v${version}`);
        return;
      }

      log.add("Instalando SQLite...");
      switch (distro) {
        case "arch":
          await pkgInstall("sqlite");
          break;
        case "macos":
          await pkgInstall("sqlite3");
          break;
        case "debian":
          await pkgInstall("sqlite3", "libsqlite3-dev");
          break;
        case "fedora":
          await pkgInstall("sqlite", "sqlite-devel");
          break;
      }
      if (await commandExists("sqlite3")) {
        const version = (await $`sqlite3 --version`.text()).trim().split(" ")[0];
        log.ok(`SQLite instalado: v${version}`);
      }
    },
  },
  {
    id: "psql",
    name: "PostgreSQL client (psql)",
    emoji: "🐘",
    async isInstalled() {
      return commandExists("psql");
    },
    async install(distro) {
      if (await commandExists("psql")) {
        const version = (await $`psql --version`.text()).trim().split(" ").pop() || "?";
        log.ok(`psql ja instalado: v${version}`);
        return;
      }

      // Só o CLIENTE, nunca o servidor: o banco de desenvolvimento roda em
      // container pelo Supabase CLI, e instalar o postgresql completo deixaria
      // um serviço a escutar a porta 5432 disputando com ele.
      log.add("Instalando o cliente do PostgreSQL...");
      switch (distro) {
        case "arch":
          await pkgInstall("postgresql-libs");
          break;
        case "macos":
          await pkgInstall("libpq");
          // O libpq do brew é keg-only: os binários não entram no PATH sozinhos.
          await $`brew link --force libpq`.quiet().nothrow();
          break;
        case "debian":
          await pkgInstall("postgresql-client");
          break;
        case "fedora":
          await pkgInstall("postgresql");
          break;
      }
      if (await commandExists("psql")) {
        const version = (await $`psql --version`.text()).trim().split(" ").pop() || "?";
        log.ok(`psql instalado: v${version}`);
      } else {
        log.warn("psql nao encontrado no PATH depois da instalacao");
      }
    },
  },
  {
    id: "docker",
    name: "Docker",
    emoji: "🐋",
    async isInstalled() {
      return commandExists("docker");
    },
    async install(distro) {
      if (await commandExists("docker")) {
        const version = (await $`docker --version`.text()).trim();
        log.ok(`Docker ja instalado: ${version}`);
        return;
      }

      log.add("Instalando Docker...");
      switch (distro) {
        case "arch":
          await pkgInstall("docker", "docker-compose");
          break;
        case "macos":
          await $`brew install --cask docker`;
          log.ok("Docker Desktop instalado — abra o app para iniciar o daemon");
          break;
        case "debian": {
          // Dependencias
          await $`sudo apt install -y ca-certificates curl`;
          await $`sudo install -m 0755 -d /etc/apt/keyrings`;

          // GPG key
          await $`curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /tmp/docker-key.asc`;
          await $`sudo gpg --yes --dearmor -o /etc/apt/keyrings/docker.gpg /tmp/docker-key.asc`;
          await $`rm -f /tmp/docker-key.asc`;
          await $`sudo chmod a+r /etc/apt/keyrings/docker.gpg`;

          // Repo (detecta codename: ubuntu ou debian)
          const codename = (await $`bash -c '. /etc/os-release && echo $VERSION_CODENAME'`.text()).trim();
          const id = (await $`bash -c '. /etc/os-release && echo $ID'`.text()).trim();
          // Pop!_OS usa Ubuntu como base
          const baseId = id === "pop" ? "ubuntu" : id;
          const baseCodename = codename || (await $`bash -c '. /etc/os-release && echo $UBUNTU_CODENAME'`.text()).trim();

          await $`sudo bash -c 'echo "deb [arch=amd64 signed-by=/etc/apt/keyrings/docker.gpg] https://download.docker.com/linux/${baseId} ${baseCodename} stable" > /etc/apt/sources.list.d/docker.list'`;
          await $`sudo apt update -qq`.quiet();
          await $`sudo apt install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`;
          break;
        }
        case "fedora":
          await $`sudo dnf config-manager --add-repo https://download.docker.com/linux/fedora/docker-ce.repo`;
          await $`sudo dnf install -y docker-ce docker-ce-cli containerd.io docker-buildx-plugin docker-compose-plugin`;
          break;
      }

      if (!isMacos()) {
        // Adiciona usuario ao grupo docker (sem precisar sudo)
        try {
          await $`sudo groupadd docker`.nothrow();
          await $`sudo usermod -aG docker ${process.env.USER}`;
          log.ok("Usuario adicionado ao grupo docker (efetivo no proximo login)");
        } catch {}

        // Habilita e inicia o servico
        try {
          await $`sudo systemctl enable docker`;
          await $`sudo systemctl start docker`;
          log.ok("Docker servico habilitado e iniciado");
        } catch {
          log.warn("Falha ao iniciar servico Docker — inicie manualmente: sudo systemctl start docker");
        }
      }

      if (await commandExists("docker")) {
        const version = (await $`docker --version`.text()).trim();
        log.ok(`Docker instalado: ${version}`);
      }
    },
  },
  {
    id: "firebase",
    name: "Firebase CLI",
    emoji: "🔥",
    async isInstalled() {
      return commandExists("firebase");
    },
    async install() {
      if (await commandExists("firebase")) {
        const version = (await $`firebase --version`.text()).trim();
        log.ok(`Firebase CLI ja instalado: ${version}`);
        return;
      }

      log.add("Instalando Firebase CLI...");
      if (await commandExists("npm")) {
        await $`npm install -g firebase-tools`;
      } else if (isMacos()) {
        await pkgInstall("firebase-cli");
      } else {
        await $`curl -sL https://firebase.tools -o /tmp/firebase-install.sh`;
        await $`bash /tmp/firebase-install.sh`;
        await $`rm -f /tmp/firebase-install.sh`;
      }
      if (await commandExists("firebase")) {
        const version = (await $`firebase --version`.text()).trim();
        log.ok(`Firebase CLI instalado: ${version}`);
      }
    },
  },
  {
    id: "supabase",
    name: "Supabase CLI",
    emoji: "⚡",
    async isInstalled() {
      return commandExists("supabase");
    },
    async install(distro) {
      if (await commandExists("supabase")) {
        const version = (await $`supabase --version`.text()).trim();
        log.ok(`Supabase CLI ja instalado: ${version}`);
        return;
      }

      log.add("Instalando Supabase CLI...");
      if (await commandExists("npm")) {
        await $`npm install -g supabase`;
      } else if (await commandExists("brew")) {
        await $`brew install supabase/tap/supabase`;
      } else {
        // Download binario direto
        try {
          const release = await fetch(
            "https://api.github.com/repos/supabase/cli/releases/latest"
          ).then((r) => r.json());
          const version = (release as { tag_name: string }).tag_name.replace("v", "");
          await $`curl -Lo /tmp/supabase.deb https://github.com/supabase/cli/releases/download/v${version}/supabase_${version}_linux_amd64.deb`;
          await $`sudo apt install -y /tmp/supabase.deb`;
          await $`rm -f /tmp/supabase.deb`;
        } catch {
          log.warn("Falha ao instalar Supabase CLI — instale manualmente: npm i -g supabase");
          return;
        }
      }
      if (await commandExists("supabase")) {
        const version = (await $`supabase --version`.text()).trim();
        log.ok(`Supabase CLI instalado: ${version}`);
      }
    },
  },
  {
    id: "postman",
    name: "Postman",
    emoji: "📮",
    async isInstalled() {
      if (await commandExists("postman")) return true;
      if (isMacos()) return existsSync("/Applications/Postman.app");
      try {
        const list = await $`flatpak list --app 2>/dev/null`.text();
        return list.includes("com.getpostman.Postman");
      } catch {
        return false;
      }
    },
    async install(distro) {
      log.add("Instalando Postman...");
      switch (distro) {
        case "arch":
          if (await commandExists("yay")) {
            await $`yay -S --noconfirm postman-bin`;
          } else if (await commandExists("paru")) {
            await $`paru -S --noconfirm postman-bin`;
          } else {
            log.warn("Instale postman via AUR (yay -S postman-bin)");
          }
          break;
        case "macos":
          await $`brew install --cask postman`;
          break;
        case "debian":
        case "fedora":
          if (!(await commandExists("flatpak"))) {
            if (distro === "debian") await $`sudo apt install -y flatpak`;
          }
          await $`flatpak remote-add --if-not-exists flathub https://dl.flathub.org/repo/flathub.flatpakrepo`.quiet();
          await $`flatpak install --user -y flathub com.getpostman.Postman`;
          break;
      }
      if (await commandExists("postman") || (await $`flatpak list --app 2>/dev/null`.text()).includes("Postman")) {
        log.ok("Postman instalado");
      }
    },
  },
  {
    id: "insomnia",
    name: "Insomnia",
    emoji: "🌙",
    async isInstalled() {
      if (isMacos()) return existsSync("/Applications/Insomnia.app");
      return commandExists("insomnia");
    },
    async install(distro) {
      log.add("Instalando Insomnia...");
      switch (distro) {
        case "arch":
          if (await commandExists("yay")) {
            await $`yay -S --noconfirm insomnia-bin`;
          } else if (await commandExists("paru")) {
            await $`paru -S --noconfirm insomnia-bin`;
          } else {
            log.warn("Instale insomnia via AUR (yay -S insomnia-bin)");
          }
          break;
        case "macos":
          await $`brew install --cask insomnia`;
          break;
        case "debian":
          await $`curl -fsSL https://updates.insomnia.rest/downloads/ubuntu/latest -o /tmp/insomnia.deb`;
          await $`sudo apt install -y /tmp/insomnia.deb`;
          await $`rm -f /tmp/insomnia.deb`;
          break;
        case "fedora":
          await $`curl -fsSL https://updates.insomnia.rest/downloads/ubuntu/latest -o /tmp/insomnia.deb`;
          await $`sudo dnf install -y /tmp/insomnia.deb`.nothrow();
          await $`rm -f /tmp/insomnia.deb`;
          break;
      }
      if (await commandExists("insomnia")) log.ok("Insomnia instalado");
    },
  },
  {
    id: "stochos",
    name: "Stochos",
    emoji: "🎯",
    async isInstalled() {
      return commandExists("stochos");
    },
    async install() {
      if (!(await commandExists("cargo"))) {
        log.add("Instalando Rust via rustup...");
        await $`curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh -s -- -y`.nothrow();
        process.env.PATH = `${HOME}/.cargo/bin:${process.env.PATH}`;
      }
      if (await commandExists("cargo")) {
        log.add("Instalando Stochos via cargo...");
        await $`cargo install stochos`.nothrow();
      }
      if (await commandExists("stochos")) {
        log.ok("Stochos instalado");
      } else {
        log.warn("Falha ao instalar Stochos");
      }
    },
    async configure() {
      const configSrc = `${DOTFILES_DIR}/stochos/config.toml`;
      if (existsSync(configSrc)) {
        await symlink(configSrc, `${HOME}/.config/stochos/config.toml`);
        log.ok("~/.config/stochos/config.toml -> cbdotfiles");
      }
    },
  },
  {
    id: "phonto",
    name: "Phonto",
    emoji: "🎬",
    async isInstalled() {
      return commandExists("phonto");
    },
    async install(distro) {
      log.add("Instalando Phonto (video wallpaper)...");
      switch (distro) {
        case "macos":
          await $`brew tap museslabs/phonto`.nothrow();
          await $`brew install phonto`.nothrow();
          break;
        case "arch":
          if (await commandExists("yay")) {
            await $`yay -S --noconfirm phonto`.nothrow();
          } else if (await commandExists("paru")) {
            await $`paru -S --noconfirm phonto`.nothrow();
          } else if (await commandExists("cargo")) {
            await $`cargo install phonto`.nothrow();
          }
          break;
        default:
          if (await commandExists("cargo")) {
            await $`cargo install phonto`.nothrow();
          } else {
            log.warn("Rust nao encontrado — instale via: cargo install phonto");
            return;
          }
      }
      if (await commandExists("phonto")) {
        log.ok("Phonto instalado");
      } else {
        log.warn("Falha ao instalar Phonto");
      }
    },
  },
  {
    id: "claude-config",
    name: "Claude Config",
    emoji: "⚙️",
    async isInstalled() {
      const configRepo = `${HOME}/Workspaces/cbClaudeConfig`;
      if (!existsSync(configRepo)) return false;
      try {
        const agentsLink = await $`readlink ${HOME}/.claude/agents 2>/dev/null`.text();
        return agentsLink.trim().includes("cbClaudeConfig");
      } catch {
        return false;
      }
    },
    async install() {
      const configRepo = `${HOME}/Workspaces/cbClaudeConfig`;
      if (!existsSync(configRepo)) {
        log.warn("cbClaudeConfig nao encontrado em ~/Workspaces — clone primeiro: git clone git@github.com:CbBelmante/cbClaudeConfig.git ~/Workspaces/cbClaudeConfig");
        return;
      }

      log.add("Linkando Claude Config...");
      const dirs = ["agents", "skills"];
      for (const dir of dirs) {
        const source = `${configRepo}/${dir}`;
        const target = `${HOME}/.claude/${dir}`;
        if (existsSync(source)) {
          await $`rm -rf ${target}`.nothrow();
          await $`ln -sfn ${source} ${target}`;
          log.ok(`~/.claude/${dir} -> cbClaudeConfig`);
        }
      }
    },
  },
  {
    id: "claude-desktop",
    name: "Claude Desktop",
    emoji: "🤖",
    async isInstalled() {
      if (isMacos()) return existsSync("/Applications/Claude.app");
      return commandExists("claude-desktop");
    },
    async install(distro) {
      log.add("Instalando Claude Desktop...");
      switch (distro) {
        case "macos":
          await $`brew install --cask claude`;
          break;
        case "arch":
          if (await commandExists("yay")) {
            await $`yay -S --noconfirm claude-desktop`;
          } else if (await commandExists("paru")) {
            await $`paru -S --noconfirm claude-desktop`;
          } else {
            log.warn("Instale claude-desktop via AUR (yay -S claude-desktop)");
          }
          break;
        case "debian":
          await $`curl -fsSL https://storage.googleapis.com/anthropic-public/claude-desktop/claude-desktop-debian.gpg -o /tmp/claude.gpg`;
          await $`sudo install -o root -g root -m 644 /tmp/claude.gpg /etc/apt/keyrings/claude-desktop.gpg`;
          await $`rm -f /tmp/claude.gpg`;
          await $`sudo bash -c 'echo "deb [signed-by=/etc/apt/keyrings/claude-desktop.gpg] https://storage.googleapis.com/anthropic-public/claude-desktop/debian stable main" > /etc/apt/sources.list.d/claude-desktop.list'`;
          await $`sudo apt update -qq`.quiet();
          await $`sudo apt install -y claude-desktop`;
          break;
      }
      if (isMacos() ? existsSync("/Applications/Claude.app") : await commandExists("claude-desktop")) {
        log.ok("Claude Desktop instalado");
      }
    },
  },
  {
    id: "claude-code",
    name: "Claude Code",
    emoji: "🧠",
    async isInstalled() {
      return commandExists("claude");
    },
    async install() {
      log.add("Instalando Claude Code...");
      await $`npm install -g @anthropic-ai/claude-code`.nothrow();
      if (await commandExists("claude")) {
        log.ok("Claude Code instalado");
      } else {
        log.warn("Falha ao instalar Claude Code");
      }
    },
  },
  {
    id: "antigravity-cli",
    name: "Antigravity CLI",
    emoji: "🚀",
    async isInstalled() {
      return commandExists("agy");
    },
    async install() {
      log.add("Instalando Antigravity CLI...");
      await $`curl -fsSL https://antigravity.google/cli/install.sh | bash`.nothrow();
      if (await commandExists("agy")) {
        log.ok("Antigravity CLI instalado");
      } else {
        log.warn("Falha ao instalar Antigravity CLI");
      }
    },
  },
  {
    id: "kimi-cli",
    name: "Kimi Code",
    emoji: "🌙",
    async isInstalled() {
      return commandExists("kimi");
    },
    async install() {
      log.add("Instalando Kimi Code...");
      await $`npm install -g @moonshot-ai/kimi-code`.nothrow();
      if (await commandExists("kimi")) {
        log.ok("Kimi Code instalado");
      } else {
        log.warn("Falha ao instalar Kimi Code");
      }
    },
  },
  {
    id: "codex-cli",
    name: "Codex CLI",
    emoji: "🧪",
    async isInstalled() {
      return commandExists("codex");
    },
    async install() {
      log.add("Instalando Codex CLI...");
      await $`npm install -g @openai/codex`.nothrow();
      if (await commandExists("codex")) {
        log.ok("Codex CLI instalado");
      } else {
        log.warn("Falha ao instalar Codex CLI");
      }
    },
  },
  {
    id: "flowforge",
    name: "FlowForge",
    emoji: "⚒️",
    async isInstalled() {
      return commandExists("flowforge");
    },
    async install() {
      log.add("Instalando FlowForge...");
      await $`curl -fsSL https://get.flowforgesoft.com/install.sh | sh`.nothrow();
      if (await commandExists("flowforge")) {
        log.ok("FlowForge instalado");
      } else {
        log.warn("Falha ao instalar FlowForge");
      }
    },
  },
  {
    id: "tailscale",
    name: "Tailscale",
    emoji: "🔗",
    async isInstalled() {
      if (isMacos()) return existsSync("/Applications/Tailscale.app");
      return commandExists("tailscale");
    },
    async install(distro) {
      log.add("Instalando Tailscale...");
      switch (distro) {
        case "macos":
          await $`brew install --cask tailscale`.nothrow();
          break;
        case "arch":
          await pkgInstall("tailscale");
          await $`sudo systemctl enable --now tailscaled`.nothrow();
          break;
        case "debian":
        case "fedora":
          await $`curl -fsSL https://tailscale.com/install.sh | sh`.nothrow();
          await $`sudo systemctl enable --now tailscaled`.nothrow();
          break;
      }
      if (isMacos()) {
        if (existsSync("/Applications/Tailscale.app")) {
          log.ok("Tailscale instalado");
        } else {
          log.warn("Falha ao instalar Tailscale");
        }
      } else if (await commandExists("tailscale")) {
        log.ok("Tailscale instalado");
        log.warn("Execute 'sudo tailscale up' para autenticar");
      } else {
        log.warn("Falha ao instalar Tailscale");
      }
    },
  },
];

// ---------------------------------------------------------------------------
// Module
// ---------------------------------------------------------------------------

export const dev: IModule = {
  id: "dev",
  name: "Dev Tools",
  emoji: "🛠️",
  description: "Neovim + Zellij + tmux + VS Code + GitKraken + LazyGit + Delta + Docker + Firebase + Supabase + Postman...",
  installsSoftware: true,

  async run(ctx: IRunContext) {
    log.title("dev", "Dev Tools");

    const MINIMAL_SKIP = new Set([
      "docker", "firebase", "supabase", "gitkraken", "postman",
      "insomnia", "lazydocker", "tauri", "phonto",
      "claude-config", "claude-desktop", "claude-code",
      "antigravity-cli", "kimi-cli", "codex-cli", "flowforge",
    ]);

    // Mostra status atual
    const installed: IDevTool[] = [];
    const available: IDevTool[] = [];

    const enabledIds = DEV_TOOLS_ENABLED.map((t) => t.id);
    const defaultIds = DEV_TOOLS_ENABLED.filter((t) => t.defaultInstall).map((t) => t.id);
    let enabledTools = DEV_TOOLS.filter((t) => enabledIds.includes(t.id));

    if (ctx.isMinimal) {
      enabledTools = enabledTools.filter((t) => !MINIMAL_SKIP.has(t.id));
    }

    for (const tool of enabledTools) {
      if (await tool.isInstalled()) {
        log.ok(`${tool.emoji} ${tool.name} ja instalado`);
        installed.push(tool);
        tracker.skipped(tool.name);
      } else {
        available.push(tool);
      }
    }

    // Seleciona quais instalar
    const installedIds = new Set(installed.map((t) => t.id));
    let selected: IDevTool[] = [];

    if (ctx.isAll) {
      selected = enabledTools.filter((t) => defaultIds.includes(t.id));
    } else {
      selected = await checkboxWithAll("Quais dev tools deseja instalar?", enabledTools, installedIds);
    }

    const toInstall = selected.filter((t) => !installedIds.has(t.id));

    // Instala os selecionados
    if (toInstall.length > 0) {
      const distro = await getDistro();

      for (const tool of toInstall) {
        try {
          await tool.install(distro);
          if (await tool.isInstalled()) {
            installed.push(tool);
            tracker.installed(tool.name);
          } else {
            log.warn(`${tool.name}: instalacao pode ter falhado`);
            tracker.warning(tool.name);
          }
        } catch {
          log.warn(`Falha ao instalar ${tool.name}`);
          tracker.warning(tool.name);
        }
      }
    }

    // Configura symlinks para todas as tools selecionadas (instaladas ou nao)
    for (const tool of selected) {
      if (tool.configure && (await tool.isInstalled())) {
        try {
          await tool.configure();
          tracker.configured(tool.name);
        } catch {
          log.warn(`Falha ao configurar ${tool.name}`);
          tracker.warning(tool.name);
        }
      }
    }

    log.ok("Dev tools configurados");
  },
};
