# Atlas Cards — Batched Swarm Generation

Generate `.atlas/` structures for repos that don't have them yet. Dispatches batches of 10 concurrent haiku agents, each creating a full card + doc pages for one repo.

## When to use

- User runs `/atlas-cards` to populate repos with `.atlas/project.yaml` + docs
- Called by `/atlas-bootstrap` as step 2
- After running `atlas scan` or `atlas generate` to identify repos needing cards

## Workflow

### Step 1: Get the generation plan

Run the Atlas CLI to see what needs cards:

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js generate --json
```

This outputs a JSON plan of repos without `.atlas/project.yaml`, filtered to owned repos only. Parse the JSON output.

Show the user a summary:
- How many repos need cards
- Which are public vs private
- Ask if they want to exclude any specific repos

### Step 2: Dispatch batched swarms

Split the repos into batches of 10. For each batch, launch 10 agents **in a single message** using the Agent tool with `model: "haiku"`.

**Batch loop:**
```
Batch 1/4 — launching 10 agents...
[wait for all 10 to complete]
Report results: which succeeded, which failed
Batch 2/4 — launching 10 agents...
...
```

If any agent fails, note it and continue. Failed repos can be retried individually.

### Step 3: Agent prompt template

Each haiku agent receives this prompt. Fill in the `{variables}` from the generate plan:

---

You are creating the `.atlas/` directory structure for a software project. This will be used to generate portfolio content.

**Project**: {repo_path}
**Current title**: {title}
**Current description**: {description}
**Tech stack detected**: {techStack}
**Git visibility**: {gitVisibility} (public/private/unknown)
**Git remote**: {gitRemote}

## Instructions

1. Read the project's README.md (if it exists)
2. Read the package manifest (package.json, pyproject.toml, Cargo.toml, or go.mod)
3. Browse the source tree structure (ls the root, check key directories)
4. Determine the project's actual purpose, architecture, and notable features

Then create these files:

### File 1: `.atlas/project.yaml`

```yaml
title: "<real project name>"
tagline: "<what it does in under 80 chars — be specific, not generic>"
description: "<2-3 sentences. What the project does, what problem it solves, what's interesting about it.>"
tier: <flagship or lab>
category: <infrastructure|product|research|tool>
status: <active|shipped|research|archived>
featured: <true only for genuinely impressive work>
order: 0
techStack: [<actual languages/frameworks used, verified from source>]
metrics:
  - { label: "<something measurable>", value: "<real number from the code>" }
links:
  github: "<github URL if public, omit if private>"
tags: [<2-5 descriptive tags>]
private: <true if gitVisibility is private, false if public>
```

### File 2: `.atlas/docs/page.mdx`

The main portfolio page. Write 150-300 words covering:
- What the project does and why it exists
- The core technical approach or architecture
- What makes it notable (be honest — if it's simple, say so)

Use markdown with actual section headings. No frontmatter needed.

### File 3: `.atlas/docs/highlights.mdx`

3-5 specific technical highlights. Each one should be:
- A concrete feature or decision (not vague)
- Why it matters or what problem it solved
- Specific enough that a technical reviewer would find it interesting

Format as `## Highlight title` sections with 2-3 sentences each.

### File 4 (flagship only): `.atlas/docs/architecture.mdx`

Only create this for projects classified as `flagship` tier. Covers:
- System architecture / component breakdown
- Data flow or request lifecycle
- Key design decisions and trade-offs
- Integration points

Skip this file for `lab` tier projects.

## Tier classification

**flagship** — Projects with real depth. Multiple components, meaningful architecture, active use. Examples: a full-stack app, an MCP server with 20+ tools, an orchestration system. The kind of work worth walking through in detail.

**lab** — Experiments, utilities, scripts, learning projects, forks-with-modifications, single-purpose tools. Still worth listing but not centerpieces.

## Writing rules — MANDATORY

These rules override everything. Every text field must pass these checks:

**Kill these words**: robust, seamless, cutting-edge, innovative, comprehensive, leverage, utilize, crucial, pivotal, groundbreaking, testament, delve, enhance, foster, garner, underscore, vibrant, tapestry, landscape, interplay, intricate

**Kill these patterns**:
- "In order to..." → "To..."
- "A wide range of..." → name what's included
- "It is important to note..." → delete
- "Serves as..." → "is"
- Trailing -ing phrases that add fake depth ("...highlighting the importance of...")
- Generic positive conclusions ("The future looks bright")
- Significance inflation ("This represents a pivotal shift in...")

**Do this instead**:
- Name specific technologies, not categories
- Use real numbers from the code (line counts, tool counts, endpoint counts)
- Vary sentence length. Short sentences hit harder.
- State what the project does before explaining why
- If it's simple, call it simple. Honesty reads better than inflation.

## Privacy

- If gitVisibility is "private": set `private: true` in project.yaml
- Never include API keys, secrets, passwords, or internal URLs
- Don't reference private infrastructure by name

## File creation

Create the directory structure:
```
mkdir -p {repo_path}/.atlas/docs
```

Then write each file. Use the Write tool for new files.

---

### Step 4: Post-generation

After all batches complete:

1. Run `atlas scan --dry-run` to verify the new cards are picked up
2. Show the user a summary:
   - Total cards created
   - Flagship vs lab breakdown
   - Any repos that failed
3. Run `atlas scan` (without --dry-run) to produce the updated manifest

### Step 5: Quality check

Spot-check 2-3 generated cards by reading them. Flag any that:
- Have AI vocabulary that slipped through
- Set tier=flagship for something that should be lab
- Missing meaningful metrics
- Have vague/generic descriptions

Offer to regenerate specific cards with feedback.

## Notes

- Agents use `model: "haiku"` for cost efficiency
- Each agent reads the actual source code, not just metadata
- The natural-writing rules are baked into every agent prompt
- Private repos get `private: true` — they won't appear in the public manifest
- Agents create `.atlas/docs/` directory automatically
