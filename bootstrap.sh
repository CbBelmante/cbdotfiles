#!/bin/bash
# One-liner para maquina nova: clona o repo e roda o instalador
set -e

GREEN='\033[0;32m'
RED='\033[0;31m'
CYAN='\033[0;36m'
BOLD='\033[1m'
NC='\033[0m'

REPO="https://github.com/CbBelmante/cbdotfiles.git"
DEST="$HOME/Workspaces/cbdotfiles"

echo ""
echo -e "${CYAN}${BOLD}  cbdotfiles bootstrap${NC}"
echo -e "${CYAN}  =====================${NC}"
echo ""

# Pre-requisito: git (no macOS o /usr/bin/git e um shim que so abre o instalador
# das CLT, entao command -v git sempre retorna true — checar xcode-select -p)
if [[ "$(uname)" == "Darwin" ]] && ! xcode-select -p &>/dev/null; then
  echo -e "  ${CYAN}+${NC} Instalando Xcode Command Line Tools..."
  xcode-select --install 2>/dev/null || true
  echo -e "  ${CYAN}+${NC} Aguardando instalacao..."
  until xcode-select -p &>/dev/null; do sleep 5; done
  echo -e "  ${GREEN}+${NC} CLT instalado"
elif ! command -v git &> /dev/null; then
  echo -e "  ${RED}x${NC} git nao encontrado. Instale o git primeiro."
  exit 1
fi

# Clone ou pull
if [ -d "$DEST" ]; then
  echo -e "  ${GREEN}+${NC} Repositorio ja existe em $DEST"
  cd "$DEST"
  git pull --quiet
  echo -e "  ${GREEN}+${NC} git pull concluido"
else
  echo -e "  ${CYAN}+${NC} Clonando cbdotfiles..."
  mkdir -p "$(dirname "$DEST")"
  git clone "$REPO" "$DEST"
  echo -e "  ${GREEN}+${NC} Clonado em $DEST"
fi

# Roda o instalador (cuida de Bun + deps + TS installer)
# No macOS, Bun kqueue nao aceita /dev/tty generico via pipe — pega o TTY real
echo ""
if [ -t 0 ]; then
  "$DEST/install.sh" "$@"
else
  TTY_DEV="/dev/$(ps -o tty= -p $$ | tr -d ' ')"
  if [ -e "$TTY_DEV" ]; then
    "$DEST/install.sh" "$@" < "$TTY_DEV"
  else
    echo -e "  ${GREEN}+${NC} Repo clonado em $DEST"
    echo -e "  ${CYAN}+${NC} Agora rode: ${BOLD}~/Workspaces/cbdotfiles/install.sh${NC}"
  fi
fi
