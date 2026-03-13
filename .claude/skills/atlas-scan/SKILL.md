# Atlas Scan — Discover and Review

Run the Atlas scanner against the user's projects directory, show results with visibility and ownership info, and confirm which repos to include.

## When to use

- User wants to see what Atlas discovered in their repos
- First step before card generation
- Called by `/atlas-bootstrap` as step 1

## Workflow

### Step 1: Run the scan

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js scan --dry-run
```

This discovers all git repos under the configured roots, extracts metadata, and shows:
- Visibility: ○ public, ● private, ? unknown
- Ownership: repos not owned by the user are flagged
- Origin: explicit (has .atlas/), inferred (no .atlas/), hybrid (partial config)

### Step 2: Review with the user

Show them the results and call out:
- **Total repos found** and how many already have `.atlas/project.yaml`
- **Not-owned repos** (forks, clones of upstream projects) — these are excluded by default
- **Card coverage** — what percentage of owned repos have cards

### Step 3: Check status

For a fuller picture:

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js status
```

This shows the dashboard: scan coverage, tier breakdown, profile status, and next steps.

### Step 4: Generate plan (if proceeding to cards)

```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js generate
```

This outputs the list of repos needing cards, ready for `/atlas-cards` to consume.

## Notes

- The scanner auto-detects git visibility via `gh` CLI
- Ownership is checked against the authenticated GitHub user + their orgs
- Not-owned repos (like upstream clones or forks) are filtered from card generation
- The scan is read-only — `--dry-run` means no files are written
- Run without `--dry-run` to write the manifest after cards are generated
