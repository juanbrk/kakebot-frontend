#!/bin/bash
set -e

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

PROJECT_PREFIX="kakebot-frontend"
MAIN_REPO=$(git rev-parse --show-toplevel)
PARENT_DIR=$(dirname "$MAIN_REPO")

normalize_slug() {
  echo "$1" \
    | tr '[:upper:]' '[:lower:]' \
    | sed 's/[^a-z0-9]/-/g' \
    | sed 's/-\{2,\}/-/g' \
    | sed 's/^-//' \
    | sed 's/-$//'
}

print_header() {
  echo ""
  echo -e "${BLUE}──────────────────────────────────────────${NC}"
  echo -e "  Worktree:  ${YELLOW}${WORKTREE_NAME}${NC}"
  echo -e "  Rama:      ${YELLOW}${BRANCH_NAME}${NC} ($1)"
  echo -e "  Ruta:      ${WORKTREE_PATH}"
  echo -e "${BLUE}──────────────────────────────────────────${NC}"
  echo ""
}

fail_if_path_exists() {
  if [ -d "$WORKTREE_PATH" ]; then
    echo -e "${RED}Error: ya existe un directorio en ${WORKTREE_PATH}${NC}"
    echo "Elegí un nombre diferente o removelo con: git worktree remove \"$WORKTREE_PATH\""
    exit 1
  fi
}

# ── Mode detection ─────────────────────────────────────────────────────────────

if [ "$1" = "--from-remote" ]; then
  # ── Existing remote branch mode ──────────────────────────────────────────────

  REMOTE_BRANCH="${2:-}"

  if [ -z "$REMOTE_BRANCH" ]; then
    echo -e "${RED}Error: --from-remote requiere el nombre de una rama.${NC}"
    echo ""
    echo "Uso: bash scripts/new-worktree.sh --from-remote <rama>"
    echo "Ej:  bash scripts/new-worktree.sh --from-remote feature/mi-rama"
    exit 1
  fi

  SLUG=$(normalize_slug "${REMOTE_BRANCH##*/}")
  if [ -z "$SLUG" ]; then
    echo -e "${RED}Error: la rama no produce un slug válido.${NC}"
    exit 1
  fi

  BRANCH_NAME="$REMOTE_BRANCH"
  WORKTREE_NAME="${PROJECT_PREFIX}-${SLUG}"
  WORKTREE_PATH="${PARENT_DIR}/${WORKTREE_NAME}"

  print_header "remota existente"
  fail_if_path_exists

  echo -e "${YELLOW}[1/3] Trayendo la rama y creando worktree...${NC}"
  git fetch origin "$BRANCH_NAME"
  if git show-ref --verify --quiet "refs/heads/$BRANCH_NAME"; then
    git worktree add "$WORKTREE_PATH" "$BRANCH_NAME"
  else
    git worktree add "$WORKTREE_PATH" --track -b "$BRANCH_NAME" "origin/$BRANCH_NAME"
  fi
  echo -e "${GREEN}✓ Worktree creado${NC}"

else
  # ── New branch mode ──────────────────────────────────────────────────────────

  DESCRIPTION="${1:-}"
  TYPE_ARG="${2:-}"

  if [ -z "$DESCRIPTION" ]; then
    echo -e "${RED}Error: se requiere un slug o descripción.${NC}"
    echo ""
    echo "Uso: bash scripts/new-worktree.sh <slug> [feature|fix|improv|techDebt]"
    echo "     bash scripts/new-worktree.sh --from-remote <rama>"
    echo "Ej:  bash scripts/new-worktree.sh mi-nueva-feature feature"
    exit 1
  fi

  if [ -n "$TYPE_ARG" ]; then
    TYPE="$TYPE_ARG"
  else
    echo -e "${BLUE}Tipo de rama:${NC}"
    echo "  1) feature/"
    echo "  2) fix/"
    echo "  3) improv/"
    echo "  4) techDebt/"
    echo ""
    read -rp "Elegí (1-4): " TYPE_CHOICE
    case "$TYPE_CHOICE" in
      1) TYPE="feature" ;;
      2) TYPE="fix" ;;
      3) TYPE="improv" ;;
      4) TYPE="techDebt" ;;
      *) echo -e "${RED}Opción inválida: $TYPE_CHOICE${NC}"; exit 1 ;;
    esac
  fi

  SLUG=$(normalize_slug "$DESCRIPTION")
  if [ -z "$SLUG" ]; then
    echo -e "${RED}Error: la descripción no produce un slug válido.${NC}"
    exit 1
  fi

  BRANCH_NAME="${TYPE}/${SLUG}"
  WORKTREE_NAME="${PROJECT_PREFIX}-${SLUG}"
  WORKTREE_PATH="${PARENT_DIR}/${WORKTREE_NAME}"

  print_header "nueva"
  fail_if_path_exists

  echo -e "${YELLOW}[1/3] Creando worktree...${NC}"
  git worktree add "$WORKTREE_PATH" -b "$BRANCH_NAME"
  echo -e "${GREEN}✓ Worktree creado${NC}"
fi

# ── Step 2: Copy local config files ────────────────────────────────────────────
# Before npm install: if the install fails, the worktree already has its env
# files and its hooks (protect-sensitive-files included); only `npm install` is left.

echo ""
echo -e "${YELLOW}[2/3] Copiando configuración local...${NC}"
ENV_COPIED=0
for ENV_FILE in .env .env.local .env.test .env.prod; do
  SRC="$MAIN_REPO/$ENV_FILE"
  if [ -f "$SRC" ]; then
    cp "$SRC" "$WORKTREE_PATH/$ENV_FILE"
    echo -e "  ${GREEN}✓${NC} $ENV_FILE"
    ENV_COPIED=$((ENV_COPIED + 1))
  fi
done
if [ "$ENV_COPIED" -eq 0 ]; then
  echo -e "  ${YELLOW}(no se encontraron archivos .env — creálos manualmente)${NC}"
fi

# Claude Code local settings (hooks). Gitignored, so it does not ride along with
# `git worktree add`. Copy the main repo's file; fall back to the committed
# template (already checked out in the worktree). Hook paths use
# $CLAUDE_PROJECT_DIR, so the copy resolves to the worktree, not to main.
CLAUDE_SETTINGS=".claude/settings.local.json"
CLAUDE_DEST="$WORKTREE_PATH/$CLAUDE_SETTINGS"
mkdir -p "$(dirname "$CLAUDE_DEST")"
if [ -f "$MAIN_REPO/$CLAUDE_SETTINGS" ]; then
  cp "$MAIN_REPO/$CLAUDE_SETTINGS" "$CLAUDE_DEST"
  echo -e "  ${GREEN}✓${NC} $CLAUDE_SETTINGS"
elif [ -f "$WORKTREE_PATH/.claude/settings.example.json" ]; then
  cp "$WORKTREE_PATH/.claude/settings.example.json" "$CLAUDE_DEST"
  echo -e "  ${GREEN}✓${NC} $CLAUDE_SETTINGS (desde settings.example.json)"
else
  echo -e "  ${YELLOW}(sin $CLAUDE_SETTINGS ni settings.example.json — el worktree no tendrá hooks)${NC}"
fi

# ── Step 3: Install dependencies ──────────────────────────────────────────────

echo ""
echo -e "${YELLOW}[3/3] Instalando dependencias...${NC}"
# @juanbrk/kakebot-shared comes from GitHub Packages, which needs NODE_AUTH_TOKEN
# (see .npmrc). A shell that does not load ~/.zshrc (e.g. Claude's) may lack it;
# npm's cache can still cover the install, so a missing token only warns.
if [ -z "${NODE_AUTH_TOKEN:-}" ]; then
  echo -e "  ${YELLOW}(NODE_AUTH_TOKEN no está definido: si @juanbrk/kakebot-shared no está en la caché de npm, el install falla con 401)${NC}"
fi
if ! (cd "$WORKTREE_PATH" && npm install); then
  echo ""
  echo -e "${RED}Error: npm install falló. El worktree y su configuración ya están creados.${NC}"
  echo "Si fue un 401 de GitHub Packages, exportá NODE_AUTH_TOKEN (PAT classic con read:packages) y corré:"
  echo "  cd \"$WORKTREE_PATH\" && npm install"
  exit 1
fi
# npm's ignore-scripts=true skips lifecycle scripts on install; run them by name
# if the project defines any (no-op today: --if-present).
if [ "$(npm config get ignore-scripts)" = "true" ]; then
  (cd "$WORKTREE_PATH" && npm run --if-present postinstall && npm run --if-present prepare)
fi
echo -e "${GREEN}✓ Dependencias instaladas${NC}"

# ── Summary ────────────────────────────────────────────────────────────────────

echo ""
echo -e "${GREEN}══════════════════════════════════════════${NC}"
echo -e "${GREEN}  ✅ Worktree listo${NC}"
echo -e "${GREEN}══════════════════════════════════════════${NC}"
echo ""
echo "  Ruta:   $WORKTREE_PATH"
echo "  Rama:   $BRANCH_NAME"
echo ""
echo -e "${BLUE}Próximos pasos:${NC}"
echo "  1. cd \"$WORKTREE_PATH\""
echo "  2. npm run dev"
echo ""
