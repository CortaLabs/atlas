# Atlas Profile — Code-Informed User Synthesis

Build a `.atlas/profile.yaml` by doing a light sweep across the user's repos, then confirming through a short interview. This is the broad-strokes step — project-level deep dives happen later during `/atlas-cards`. Here we're looking for patterns, tech identity, and the shape of who this person is as a builder.

## When to use

- User runs `/atlas-profile` to create their profile
- Called by `/atlas-bootstrap` as step 3
- User wants to update their portfolio's "about" content

## Phase 1: Light sweep (before asking anything)

Don't deep-dive every repo — that's what `/atlas-cards` does later. Instead, scan for high-level signals:

1. **Read the Atlas manifest** (if it exists) or run `atlas scan --dry-run` to get the project list
2. **Check GitHub identity**: `gh api user` for name, bio, company, location
3. **Org memberships**: `gh api user/orgs` for affiliations
4. Launch 1-2 haiku agents to do a quick sweep:

### Sweep agent prompt:

---

You're doing a quick survey of a developer's project portfolio to understand their identity as a builder. Don't read every file — skim for signals.

**Repos to survey**: {list all owned repo paths from the manifest}

For each repo, spend ~30 seconds:
- `ls` the root directory
- Read the first 20 lines of README.md if it exists
- Check what language/framework from package manifest
- `git log --oneline -5` to see recent activity level

Then report:

```
## Portfolio shape
- Total repos: X
- Primary languages: [ranked by frequency]
- Domains: [what areas they work in — AI, gaming, web, tools, etc.]
- Active vs dormant: [how many have commits in last 6 months]

## Patterns
- What tech shows up in 3+ repos?
- Do they build tools, products, infrastructure, or research?
- Builder vs consumer: do they mostly write original code or modify/extend existing projects?

## Standout repos
- Which 3-5 repos look the most substantial? (by directory size, commit count, or complexity)
- Anything surprising or unusual in the portfolio?

## Quick personality read
- Systems thinker or product builder?
- Starts many things or finishes fewer deeply?
- Solo builder or team contributor?
```

---

This gives enough context to ask informed questions without burning time on deep reads.

## Phase 2: Short interview (2-3 questions, informed by sweep)

You now know their tech stack, project domains, and portfolio shape. Questions are targeted, not generic.

### Question 1: The confirmation

Share your sweep observations:

> "From your repos I see [1-2 sentence summary — e.g., 'a lot of Python infrastructure, heavy MCP/agent work, some gaming mods, and a portfolio site']. What would you add or change about that picture?"

This validates and lets them add context the code can't show — motivation, career arc, what they're building toward.

### Question 2: The headline

Offer 2-3 hero line options based on what you found:

> "For the first line visitors see — which of these feels most like you?"
> 1. [option emphasizing what they build]
> 2. [option emphasizing how they think]
> 3. [option with some personality/edge]
> "Or riff on one."

### Question 3 (only if needed)

If the sweep left a real gap — something you genuinely couldn't infer:

> "One thing I couldn't tell from the code: [specific question]"

Don't ask if you already have enough. Two good questions beat five mediocre ones.

## Phase 3: Write the profile

Write `.atlas/profile.yaml` at `~/projects/atlas/.atlas/profile.yaml`:

```yaml
name: "<from gh api or interview>"
handle: "<github username>"
role: "<how they'd describe themselves — use their words>"
org: "<if applicable>"
bio: |
  <2-3 sentences, first person. Grounded in what the repos show.
  Use their words from the interview where possible.
  No "passionate developer" — say what they actually do.>
philosophy: "<only if a real connecting thread emerged — don't force it>"
specialties:
  - "<ranked by actual depth across repos, not just presence>"
  - "<specific: 'Python MCP servers with PostgreSQL' not 'backend development'>"
  - "<3-5 items>"
highlights:
  - title: "<most substantial project from the sweep>"
    description: "<why it stands out — grounded in specifics>"
  - title: "<second standout>"
    description: "<what makes it notable>"
links:
  github: "<from gh api>"
  site: "<if mentioned>"
hero:
  headline: "<the line they picked or refined>"
  subline: "<what visitors will find — synthesized from sweep + interview>"
```

### Writing rules

- First person for bio ("I build..." not "Austin builds...")
- Every claim traceable to repos or their own words
- No inflation — describe the actual portfolio, not an aspirational one
- Kill AI vocabulary (robust, seamless, cutting-edge, innovative, leverage, etc.)
- The hero headline should sound like them, not a marketing department

## Phase 4: Validate

1. Show the complete profile
2. Run `atlas profile` to validate:
```bash
cd ~/projects/atlas && node packages/atlas-cli/dist/bin.js profile
```
3. Ask: "Anything feel off?" — iterate once if needed

## Notes

- This is intentionally lightweight — the deep per-repo analysis happens during `/atlas-cards`
- The profile improves over time as cards are generated and the system learns more
- One profile per Atlas workspace, stored in the Atlas repo root
- `mkdir -p ~/projects/atlas/.atlas` if needed
