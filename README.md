<p align="center">
  <strong>▲ Atlas</strong>
  <br>
  <em>Headless portfolio engine by <a href="https://github.com/CortaLabs">Corta Labs</a></em>
</p>

<p align="center">
  <a href="#install">Install</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#commands">Commands</a> ·
  <a href="#skills">AI Skills</a> ·
  <a href="#configuration">Configuration</a>
</p>

---

Atlas scans your project directories, generates structured metadata, and produces a manifest that any frontend can consume. Source of truth lives in each project via `.atlas/` directories. Your portfolio stays up to date because it reads from the work itself.

Works for code repos, creative projects, writing, design — any organized directory. Git optional.

## Install

```bash
curl -fsSL https://raw.githubusercontent.com/CortaLabs/atlas/main/install.sh | bash
```

The installer handles everything:
- Checks for Node.js 18+ (tells you how to install it if missing)
- Installs pnpm if needed
- Downloads and builds Atlas
- Creates the `atlas` command
- Walks you through initial setup interactively

**Requirements**: Node.js 18+. That's it. Git and GitHub CLI are optional extras.

### Manual install

```bash
git clone https://github.com/CortaLabs/atlas.git ~/.atlas-engine
cd ~/.atlas-engine
pnpm install && pnpm run build

# Add to your PATH
echo 'export PATH="$HOME/.atlas-engine/packages/atlas-cli/dist:$PATH"' >> ~/.bashrc
```

## How it works

```
Your projects          Atlas                       Your portfolio
┌──────────┐          ┌────────────────┐           ┌──────────────┐
│ ~/project │─scan──→ │ atlas.manifest │──site──→  │ Static HTML  │
│ ~/project │         │    .json       │           │ ready to     │
│ ~/project │         └────────────────┘           │ deploy       │
└──────────┘                                       └──────────────┘
     │
     ▼
  .atlas/
    project.yaml    ← metadata (title, stack, links)
    docs/
      page.mdx      ← portfolio content
      highlights.mdx ← notable features
```

**Five-stage pipeline:**

1. **Discover** — find projects in your configured directories (git repos, marker files, or any folder)
2. **Extract** — read `.atlas/project.yaml` from projects that have one
3. **Infer** — for projects without config, infer metadata from package manifests and READMEs
4. **Merge** — combine explicit config + inferred data + workspace defaults
5. **Validate** — run everything through the schema, filter out invalid entries

The output is `atlas.manifest.json` — a single file any frontend theme can consume.

## Quick start

```bash
# 1. Create your config (from the included example)
cp atlas.config.example.yaml atlas.config.yaml
# Edit atlas.config.yaml — point "roots" at your projects directory

# 2. See what Atlas finds
atlas scan --dry-run

# 3. Check the dashboard
atlas status

# 4. Generate the manifest
atlas scan

# 5. Build and preview your portfolio
atlas site --dev
# Opens at http://localhost:4321

# 6. Add a card to a specific project
atlas init ~/projects/my-project
# Then edit ~/projects/my-project/.atlas/project.yaml
```

> **Note:** `atlas.config.yaml` is gitignored — it's your local config. The repo ships `atlas.config.example.yaml` as the starting point. If you run any command without a config, Atlas auto-creates one from the example.

## Commands

| Command | What it does |
|---------|-------------|
| `atlas init [path]` | Create workspace config, or initialize `.atlas/` in a project |
| `atlas scan` | Discover projects and generate the manifest |
| `atlas scan --dry-run` | Preview without writing files |
| `atlas list` | Formatted table of all projects |
| `atlas status` | Dashboard — coverage, tiers, profile, next steps |
| `atlas generate` | List repos needing cards (for AI agent consumption) |
| `atlas validate` | Check all `.atlas/project.yaml` files against the schema |
| `atlas profile` | Show and validate your `.atlas/profile.yaml` |
| `atlas sync` | Re-scan all `.atlas/` dirs and rebuild the manifest |
| `atlas site` | Build your portfolio site to `.atlas-output/site/` |
| `atlas site --dev` | Start a local dev server to preview your portfolio |

## Skills

Atlas ships with Claude Code skills for AI-powered card generation. These are optional — everything works without them.

| Skill | What it does |
|-------|-------------|
| `/atlas-bootstrap` | One-shot full setup: scan, generate cards, build profile, design theme |
| `/atlas-scan` | Interactive scan and review |
| `/atlas-cards` | Dispatch batched AI agents (10 at a time) to create `.atlas/` structures |
| `/atlas-profile` | Build your profile from code analysis + short interview |
| `/atlas-theme` | Design and build a frontend theme |

### The card generation flow

`/atlas-cards` dispatches concurrent AI agents that read your actual source code, READMEs, and package manifests to generate:

- `project.yaml` — structured metadata (title, description, tech stack, metrics)
- `docs/page.mdx` — portfolio page content
- `docs/highlights.mdx` — notable technical features
- `docs/architecture.mdx` — system design overview (flagship projects only)

All text follows strict natural-writing rules — no AI buzzwords, no filler, no inflation.

## Configuration

### `atlas.config.yaml`

```yaml
version: 1

# Where your projects live (supports ~ expansion)
roots:
  - ~/projects
  - ~/creative-work

# How to find projects
scan:
  # "git" = only git repos | "directory" = any folder | "auto" = both
  mode: auto
  # How deep to search
  depth: 3
  # Files that mark a directory as a project
  projectMarkers:
    - .git
    - .atlas
    - package.json
    - pyproject.toml
    - Cargo.toml

# Output location
output:
  dir: .atlas-output
  manifest: atlas.manifest.json

# Defaults for projects without explicit config
defaults:
  tier: lab        # flagship | lab
  status: active   # active | shipped | research | archived
  category: tool   # infrastructure | product | research | tool

# Privacy
privacy:
  requireExplicitOptIn: false  # true = only scan projects with .atlas/
```

### `.atlas/project.yaml`

Per-project metadata. Lives in each project directory.

```yaml
title: "My Project"
tagline: "What it does in one line"
description: "2-3 sentences about the project."
tier: flagship              # flagship = centerpiece, lab = experiment
category: infrastructure    # infrastructure | product | research | tool
status: active              # active | shipped | research | archived
featured: true
order: 1
techStack: [TypeScript, PostgreSQL, React]
metrics:
  - { label: "API endpoints", value: "47" }
  - { label: "Test coverage", value: "89%" }
links:
  github: "https://github.com/you/project"
  live: "https://project.dev"
tags: [backend, api, database]
```

### `.atlas/profile.yaml`

Your identity. Lives in the Atlas workspace root. Generated by `/atlas-profile`.

```yaml
name: "Your Name"
role: "What you do"
bio: "2-3 sentences, first person."
specialties: ["Your", "actual", "skills"]
hero:
  headline: "The first line visitors see"
  subline: "What they'll find here"
links:
  github: "https://github.com/you"
```

## Project types

Atlas works for anyone with organized project directories:

- **Developers** — code repos with package manifests, READMEs, git history
- **Designers** — project folders with assets, mockups, case studies
- **Writers** — manuscript directories, article collections
- **Artists** — portfolio folders with work samples
- **Researchers** — paper directories, data projects

Set `scan.mode: "directory"` to discover any folder, or `"auto"` to find both git repos and non-git project directories.

## Architecture

```
@atlas/schema     Zod schemas, types, zero runtime logic
    ↑
@atlas/core       Scanner pipeline: discover → extract → infer → merge → validate
    ↑
@atlas/cli        CLI commands, formatted output
```

The manifest is the contract. Themes consume `atlas.manifest.json` — they never touch source projects directly.

## License

MIT

---

<p align="center">
  <sub>Built by <a href="https://github.com/CortaLabs">Corta Labs</a></sub>
</p>
