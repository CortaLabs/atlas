# Atlas Bootstrap — One-Shot Portfolio Setup

Run the full Atlas pipeline from zero to built portfolio. Chains scan → profile → cards → theme → build. Designed to be run once and get a complete result, or re-run to update.

## When to use

- User wants the whole thing done in one shot
- First-time Atlas setup
- "Set and forget" automation mode via Codex/Claude

## Flow

### Step 0: Ensure Atlas is ready

Check that the Atlas CLI is built:

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js --version
```

If it fails, build first:
```bash
cd ~/projects/atlas && pnpm run build
```

Check for `atlas.config.yaml`. If missing, create a default:
```yaml
version: 1
roots:
  - ~/projects
output:
  dir: .atlas-output
  manifest: atlas.manifest.json
defaults:
  tier: lab
  status: active
  category: tool
privacy:
  requireExplicitOptIn: false
ai:
  enabled: false
```

### Step 1: Scan

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js status
```

Show the dashboard. If this is a first run, everything will be at 0%. That's expected.

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js scan --dry-run
```

Show the user what was discovered. Confirm they want to proceed with all owned repos. Let them exclude any if needed.

### Step 2: Profile (light sweep + interview)

Check if `.atlas/profile.yaml` already exists:
- **Exists**: Show it, ask if they want to update. Skip if they're happy with it.
- **Missing**: Run the `/atlas-profile` workflow:
  1. Light sweep of repos for tech identity and builder patterns
  2. 2-3 targeted questions
  3. Write `.atlas/profile.yaml`

In **automation mode** (Codex/unattended): Skip the interview. Generate a profile purely from code analysis. Mark it as `# AUTO-GENERATED — review with /atlas-profile` at the top.

### Step 3: Generate cards (batched swarm)

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js generate
```

Then run the `/atlas-cards` workflow:
1. Read the generate plan
2. Dispatch haiku agents in batches of 10
3. Each agent creates `.atlas/project.yaml` + `.atlas/docs/` for one repo
4. Report progress per batch

In **automation mode**: Run all batches without user confirmation between them.

### Step 4: Build manifest

After cards are created:

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js scan
```

This picks up all the new `.atlas/project.yaml` files and produces the full manifest at `.atlas-output/atlas.manifest.json`.

Show the updated status:
```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js status
```

Card coverage should now be near 100%.

### Step 5: Theme customization (if needed)

Check if the theme has been customized (look for non-default fonts/colors in `packages/atlas-theme/src/styles/global.css`):
- **Already customized**: Ask if they want to redesign. Skip if not.
- **Default template**: Run the `/atlas-theme` workflow:
  1. Two design questions
  2. Commit to aesthetic direction
  3. Customize the base theme (fonts, colors, layout, motion)

In **automation mode**: Use the base theme as-is. The user can customize later with `/atlas-theme`.

### Step 6: Build site + final summary

Build the portfolio:
```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js site
```

This runs `atlas site` which scans, loads content, and builds static HTML to `.atlas-output/site/`.

Show the final summary:
```
Atlas Bootstrap Complete

  Profile:     ✓ .atlas/profile.yaml
  Cards:       42/42 repos configured
  Manifest:    ✓ 38 projects exported
  Site:        ✓ Built at .atlas-output/site/

  Flagship:    8 projects with detail pages
  Lab:         30 projects in grid
  Private:     4 projects excluded

  Preview: atlas site --dev
  Deploy:  .atlas-output/site/
```

## Automation / Codex mode

When running unattended (no user to answer questions):

1. **Scan**: Run without confirmation
2. **Profile**: Generate from code analysis only, skip interview
3. **Cards**: Run all batches without pauses
4. **Theme**: Use default theme or existing theme
5. **Build**: Run and report

The bootstrap skill detects automation mode if the user explicitly says "run it all" or "unattended" or if invoked via Codex task. Otherwise, it pauses at each step for confirmation.

## Re-running

Bootstrap is idempotent:
- Scan always runs fresh
- Profile skips if exists (unless user requests update)
- Cards skip repos that already have `.atlas/project.yaml`
- Theme skips if exists (unless user requests redesign)
- Build always runs

This makes it safe for "set and forget" — run it periodically and it only updates what changed.

## Error handling

- If a card generation agent fails, note it and continue. Don't stop the whole pipeline.
- If the profile interview stalls, offer to skip and generate from code analysis.
- If the theme build fails, the manifest is still valid — theme issues don't block data.
- Always show what succeeded vs what needs attention at the end.
