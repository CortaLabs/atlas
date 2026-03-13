#!/usr/bin/env bash
set -euo pipefail

# ─── Atlas Installer ──────────────────────────────────────────────────
#
#   curl -fsSL https://raw.githubusercontent.com/CortaLabs/atlas/main/install.sh | bash
#
# ──────────────────────────────────────────────────────────────────────

REPO="CortaLabs/atlas"
INSTALL_DIR="${ATLAS_HOME:-$HOME/.atlas-engine}"
BIN_DIR="${HOME}/.local/bin"

# ─── Terminal styling ─────────────────────────────────────────────────

RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
MAGENTA='\033[0;35m'
CYAN='\033[0;36m'
WHITE='\033[1;37m'
BOLD='\033[1m'
DIM='\033[2m'
RESET='\033[0m'

info()    { echo -e "  ${CYAN}→${RESET} $1"; }
ok()      { echo -e "  ${GREEN}✓${RESET} $1"; }
warn()    { echo -e "  ${YELLOW}!${RESET} $1"; }
fail()    { echo -e "\n  ${RED}✗ $1${RESET}\n"; exit 1; }
step()    { echo -e "\n  ${MAGENTA}${BOLD}$1${RESET}\n"; }
dimline() { echo -e "  ${DIM}$1${RESET}"; }

# ─── Banner ───────────────────────────────────────────────────────────

clear 2>/dev/null || true
echo ""
echo -e "  ${BOLD}${WHITE}┌─────────────────────────────────────────┐${RESET}"
echo -e "  ${BOLD}${WHITE}│${RESET}                                         ${BOLD}${WHITE}│${RESET}"
echo -e "  ${BOLD}${WHITE}│${RESET}   ${BOLD}${CYAN}▲${RESET} ${BOLD}${WHITE}Atlas${RESET}                              ${BOLD}${WHITE}│${RESET}"
echo -e "  ${BOLD}${WHITE}│${RESET}   ${DIM}Headless portfolio engine${RESET}             ${BOLD}${WHITE}│${RESET}"
echo -e "  ${BOLD}${WHITE}│${RESET}                                         ${BOLD}${WHITE}│${RESET}"
echo -e "  ${BOLD}${WHITE}│${RESET}   ${DIM}Scan your projects. Generate cards.${RESET}   ${BOLD}${WHITE}│${RESET}"
echo -e "  ${BOLD}${WHITE}│${RESET}   ${DIM}Build a portfolio. Ship it.${RESET}           ${BOLD}${WHITE}│${RESET}"
echo -e "  ${BOLD}${WHITE}│${RESET}                                         ${BOLD}${WHITE}│${RESET}"
echo -e "  ${BOLD}${WHITE}└─────────────────────────────────────────┘${RESET}"
echo ""

# ─── Step 1: Check what's installed ──────────────────────────────────

step "1/4  Checking your system"

MISSING_CRITICAL=false
MISSING_OPTIONAL=""

# Node.js
if command -v node &>/dev/null; then
  NODE_VERSION=$(node -v | sed 's/v//')
  NODE_MAJOR=$(echo "$NODE_VERSION" | cut -d. -f1)
  if [ "$NODE_MAJOR" -ge 18 ]; then
    ok "Node.js ${NODE_VERSION}"
  else
    echo ""
    echo -e "  ${RED}Node.js 18+ is required${RESET} (you have ${NODE_VERSION})"
    echo ""
    echo -e "  ${DIM}Install the latest version:${RESET}"
    echo -e "    ${CYAN}https://nodejs.org${RESET}"
    echo ""
    echo -e "  ${DIM}Or with nvm:${RESET}"
    echo -e "    ${CYAN}nvm install --lts${RESET}"
    echo ""
    exit 1
  fi
else
  echo ""
  echo -e "  ${RED}Node.js is required but not installed.${RESET}"
  echo ""
  echo -e "  ${DIM}Install it from:${RESET}"
  echo -e "    ${CYAN}https://nodejs.org${RESET}  ${DIM}(recommended: LTS version)${RESET}"
  echo ""
  echo -e "  ${DIM}Or with a package manager:${RESET}"
  echo -e "    ${CYAN}brew install node${RESET}          ${DIM}(macOS)${RESET}"
  echo -e "    ${CYAN}sudo apt install nodejs${RESET}    ${DIM}(Ubuntu/Debian)${RESET}"
  echo -e "    ${CYAN}winget install nodejs${RESET}      ${DIM}(Windows)${RESET}"
  echo ""
  echo -e "  ${DIM}Then re-run this installer.${RESET}"
  echo ""
  exit 1
fi

# pnpm
if command -v pnpm &>/dev/null; then
  ok "pnpm $(pnpm -v)"
else
  info "pnpm not found — installing it now..."
  if command -v corepack &>/dev/null; then
    corepack enable pnpm 2>/dev/null && corepack prepare pnpm@latest --activate 2>/dev/null
  else
    npm install -g pnpm 2>/dev/null
  fi

  if command -v pnpm &>/dev/null; then
    ok "pnpm $(pnpm -v) installed"
  else
    fail "Could not install pnpm. Run: npm install -g pnpm"
  fi
fi

# git (optional)
if command -v git &>/dev/null; then
  ok "git $(git --version | cut -d' ' -f3)"
else
  warn "git not found — Atlas can still scan non-git project directories"
  MISSING_OPTIONAL="${MISSING_OPTIONAL}git "
fi

# gh CLI (optional)
if command -v gh &>/dev/null; then
  if gh auth status &>/dev/null 2>&1; then
    ok "GitHub CLI (authenticated)"
  else
    ok "GitHub CLI (not authenticated)"
    dimline "Run 'gh auth login' later for visibility detection"
  fi
else
  dimline "GitHub CLI not installed — that's fine, it's optional"
  dimline "Install later for public/private repo detection: https://cli.github.com"
fi

# ─── Step 2: Install Atlas ───────────────────────────────────────────

step "2/4  Installing Atlas"

if [ -d "$INSTALL_DIR/.git" ]; then
  info "Atlas found at ${DIM}${INSTALL_DIR}${RESET}"
  info "Pulling latest..."
  cd "$INSTALL_DIR"
  git pull --quiet origin main 2>/dev/null || warn "Could not pull — using existing version"
elif [ -d "$INSTALL_DIR" ]; then
  info "Atlas directory exists at ${DIM}${INSTALL_DIR}${RESET}"
  cd "$INSTALL_DIR"
else
  info "Downloading Atlas..."
  if command -v git &>/dev/null; then
    git clone --quiet --depth 1 "https://github.com/$REPO.git" "$INSTALL_DIR"
  else
    # No git? Download as tarball
    info "Downloading release archive..."
    mkdir -p "$INSTALL_DIR"
    curl -fsSL "https://github.com/$REPO/archive/refs/heads/main.tar.gz" | \
      tar xz --strip-components=1 -C "$INSTALL_DIR"
  fi
  cd "$INSTALL_DIR"
  ok "Downloaded to ${DIM}${INSTALL_DIR}${RESET}"
fi

info "Installing dependencies..."
pnpm install --silent 2>/dev/null || pnpm install 2>&1 | tail -1
ok "Dependencies ready"

info "Building..."
pnpm run build --silent 2>/dev/null || pnpm run build 2>&1 | tail -1
ok "Build complete"

# ─── Step 3: Make atlas command available ─────────────────────────────

step "3/4  Setting up the atlas command"

mkdir -p "$BIN_DIR"
ATLAS_BIN="$INSTALL_DIR/packages/atlas-cli/dist/bin.js"

cat > "$BIN_DIR/atlas" << WRAPPER
#!/usr/bin/env bash
export ATLAS_HOME="$INSTALL_DIR"
exec node "$ATLAS_BIN" "\$@"
WRAPPER
chmod +x "$BIN_DIR/atlas"

ok "atlas command installed"

# Check PATH
if [[ ":$PATH:" == *":$BIN_DIR:"* ]]; then
  ok "~/.local/bin is in your PATH"
else
  warn "~/.local/bin is not in your PATH yet"
  echo ""

  # Detect shell and give specific instructions
  SHELL_NAME=$(basename "${SHELL:-/bin/bash}")
  case "$SHELL_NAME" in
    zsh)  RC_FILE="~/.zshrc" ;;
    fish) RC_FILE="~/.config/fish/config.fish" ;;
    *)    RC_FILE="~/.bashrc" ;;
  esac

  dimline "Add this line to ${RC_FILE}:"
  echo ""
  echo -e "    ${CYAN}export PATH=\"\$HOME/.local/bin:\$PATH\"${RESET}"
  echo ""
  dimline "Then reload your shell:"
  echo ""
  echo -e "    ${CYAN}source ${RC_FILE}${RESET}"
  echo ""

  # Offer to do it automatically
  if [ -t 0 ]; then
    echo -ne "  ${BOLD}Add it now?${RESET} ${DIM}[Y/n]${RESET} "
    read -r REPLY
    REPLY=${REPLY:-Y}
    if [[ "$REPLY" =~ ^[Yy]$ ]]; then
      REAL_RC_FILE="${RC_FILE/#\~/$HOME}"
      echo '' >> "$REAL_RC_FILE"
      echo '# Atlas' >> "$REAL_RC_FILE"
      echo 'export PATH="$HOME/.local/bin:$PATH"' >> "$REAL_RC_FILE"
      ok "Added to ${RC_FILE}"
      export PATH="$HOME/.local/bin:$PATH"
    fi
  fi
fi

# ─── Step 4: Interactive setup ────────────────────────────────────────

step "4/4  Quick setup"

# Only run interactive setup if this is a terminal (not piped)
if [ -t 0 ]; then

  echo -e "  ${DIM}Atlas scans directories for projects and generates portfolio content.${RESET}"
  echo -e "  ${DIM}Projects can be code repos, creative work, writing — any organized folder.${RESET}"
  echo ""

  # Ask where their projects live
  DEFAULT_ROOT="$HOME/projects"
  echo -ne "  ${BOLD}Where do your projects live?${RESET} ${DIM}[${DEFAULT_ROOT}]${RESET} "
  read -r PROJECTS_ROOT
  PROJECTS_ROOT="${PROJECTS_ROOT:-$DEFAULT_ROOT}"
  PROJECTS_ROOT="${PROJECTS_ROOT/#\~/$HOME}"

  if [ ! -d "$PROJECTS_ROOT" ]; then
    warn "Directory not found: ${PROJECTS_ROOT}"
    echo -ne "  ${BOLD}Create it?${RESET} ${DIM}[Y/n]${RESET} "
    read -r REPLY
    REPLY=${REPLY:-Y}
    if [[ "$REPLY" =~ ^[Yy]$ ]]; then
      mkdir -p "$PROJECTS_ROOT"
      ok "Created ${PROJECTS_ROOT}"
    fi
  else
    ok "Found ${PROJECTS_ROOT}"
  fi

  # Ask what kind of projects
  echo ""
  echo -e "  ${BOLD}What kind of projects do you have?${RESET}"
  echo ""
  echo -e "    ${CYAN}1${RESET}  Code repos (git)          ${DIM}— developers, engineers${RESET}"
  echo -e "    ${CYAN}2${RESET}  Mixed (code + other)      ${DIM}— code, design, writing, anything${RESET}"
  echo -e "    ${CYAN}3${RESET}  Folders / creative work   ${DIM}— art, writing, music, portfolios${RESET}"
  echo ""
  echo -ne "  ${BOLD}Pick one${RESET} ${DIM}[2]${RESET} "
  read -r PROJECT_TYPE
  PROJECT_TYPE="${PROJECT_TYPE:-2}"

  case "$PROJECT_TYPE" in
    1) SCAN_MODE="git" ;;
    3) SCAN_MODE="directory" ;;
    *) SCAN_MODE="auto" ;;
  esac

  ok "Scan mode: ${SCAN_MODE}"

  # Write atlas.config.yaml in the install dir (atlas finds it via ATLAS_HOME fallback)
  CONFIG_PATH="$INSTALL_DIR/atlas.config.yaml"

  # Convert to ~ path for readability
  DISPLAY_ROOT="${PROJECTS_ROOT/#$HOME/\~}"

  cat > "$CONFIG_PATH" << YAML
version: 1
roots:
  - ${DISPLAY_ROOT}
output:
  dir: .atlas-output
  manifest: atlas.manifest.json
scan:
  mode: ${SCAN_MODE}
defaults:
  tier: lab
  status: active
  category: tool
privacy:
  requireExplicitOptIn: false
ai:
  enabled: false
YAML

  ok "Config written to ${DIM}${CONFIG_PATH}${RESET}"

  # Run a quick scan preview
  echo ""
  echo -ne "  ${BOLD}Run a quick scan to see what Atlas finds?${RESET} ${DIM}[Y/n]${RESET} "
  read -r REPLY
  REPLY=${REPLY:-Y}
  if [[ "$REPLY" =~ ^[Yy]$ ]]; then
    echo ""
    cd "$INSTALL_DIR"
    node packages/atlas-cli/dist/bin.js status 2>/dev/null || warn "Scan preview failed — try 'atlas status' manually"
  fi

else
  # Non-interactive — write a default config
  CONFIG_PATH="$INSTALL_DIR/atlas.config.yaml"
  if [ ! -f "$CONFIG_PATH" ]; then
    cat > "$CONFIG_PATH" << YAML
version: 1
roots:
  - ~/projects
output:
  dir: .atlas-output
  manifest: atlas.manifest.json
scan:
  mode: auto
defaults:
  tier: lab
  status: active
  category: tool
privacy:
  requireExplicitOptIn: false
ai:
  enabled: false
YAML
    ok "Default config written"
  fi
fi

# ─── Done ─────────────────────────────────────────────────────────────

echo ""
echo -e "  ${WHITE}${BOLD}┌─────────────────────────────────────────┐${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}                                         ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}   ${GREEN}${BOLD}Atlas is ready.${RESET}                       ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}                                         ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}   ${DIM}Commands:${RESET}                              ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}     ${CYAN}atlas scan${RESET}        ${DIM}Discover projects${RESET}  ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}     ${CYAN}atlas status${RESET}      ${DIM}See the dashboard${RESET}  ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}     ${CYAN}atlas site${RESET}        ${DIM}Build portfolio${RESET}   ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}     ${CYAN}atlas site --dev${RESET}  ${DIM}Preview locally${RESET}   ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}                                         ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}   ${DIM}With Claude Code:${RESET}                      ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}     ${CYAN}/atlas-bootstrap${RESET}  ${DIM}Full setup flow${RESET}   ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}     ${CYAN}/atlas-cards${RESET}      ${DIM}AI card gen${RESET}       ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}     ${CYAN}/atlas-profile${RESET}    ${DIM}Build profile${RESET}     ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}│${RESET}                                         ${WHITE}${BOLD}│${RESET}"
echo -e "  ${WHITE}${BOLD}└─────────────────────────────────────────┘${RESET}"
echo ""
