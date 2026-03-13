# Atlas Theme — Custom Portfolio Design

Customize the built-in Atlas theme to create a distinctive portfolio. The base theme at `packages/atlas-theme/` provides the structure — this skill transforms the aesthetics to match the user's identity and taste.

## When to use

- User runs `/atlas-theme` to customize their portfolio's look
- Called by `/atlas-bootstrap` as step 4
- User wants to redesign or iterate on their theme

## Prerequisites

- Atlas scan has been run and `.atlas-output/atlas.manifest.json` exists
- Profile exists at `.atlas/profile.yaml` (optional but recommended — feeds hero/about)

## The base theme

Atlas ships with a built-in theme at `packages/atlas-theme/`. It has:

- `src/pages/index.astro` — Homepage: hero + flagship cards + lab grid
- `src/pages/projects/[slug].astro` — Flagship detail pages with content
- `src/pages/lab.astro` — Lab project grid
- `src/layouts/Base.astro` — Shell: head, nav, footer
- `src/components/` — ProjectCard, Hero, TechBadge, Nav
- `src/styles/global.css` — Design tokens via CSS custom properties
- `src/data.ts` — Typed manifest loader

The base uses Instrument Serif + DM Mono, dark monochrome with lime accent. Your job is to make it theirs.

## Workflow

### Step 1: Understand the user's aesthetic

Don't present a style menu. Ask 2 questions:

**Q1**: "Show me something you like — a website, a portfolio, a design. What specifically about it?"

**Q2**: "What's the one thing someone should remember after visiting your site?"

From these answers plus the profile data, determine:
- Light or dark base
- Motion level (minimal, moderate, theatrical)
- Density (spacious or packed)
- Tone (editorial, technical, playful, brutalist, refined)
- The overall mood

### Step 2: Design direction

Commit to a bold direction. Apply **frontend-design skill** principles:

- **Typography**: Distinctive fonts from Google Fonts. Never Inter, Roboto, or system fonts. Pair a display font with a body font. Each portfolio should have a unique type pairing.
- **Color**: Cohesive palette via CSS custom properties in `global.css`. Dominant color with sharp accents. Not every portfolio needs to be dark.
- **Layout**: Asymmetry, grid-breaking elements, generous negative space OR controlled density. Match the user's personality.
- **Motion**: High-impact page load with staggered reveals. Scroll-triggered effects. Hover states that surprise. CSS-only where possible.
- **Atmosphere**: Background textures, gradients, noise, grain, geometric patterns. Match the mood. Don't default to flat backgrounds.

Present the direction as a 3-4 sentence pitch. Get a thumbs up before building.

### Step 3: Customize the theme

Edit these files in `packages/atlas-theme/`:

1. **`src/styles/global.css`** — All CSS custom properties. Change fonts, colors, spacing, radii. This is where 80% of the visual identity lives.

2. **`src/layouts/Base.astro`** — Font imports, meta tags, any global background effects.

3. **`src/components/Hero.astro`** — The hero section. This sets the tone. Make it memorable. Add background effects, unique typography treatment, or motion.

4. **`src/components/ProjectCard.astro`** — Card design. Consider the card's shape, hover behavior, information hierarchy.

5. **`src/components/Nav.astro`** — Navigation style. Minimal, sticky, dramatic — match the aesthetic.

6. **`src/pages/index.astro`** — Page structure. Maybe add an about section, rearrange the grid, add a featured project hero.

### Step 4: Preview and iterate

```bash
cd ~/projects/atlas && atlas site --dev
```

Review at desktop and mobile widths. Look for:
- Does the hero section feel distinctive?
- Do the cards look like they belong to this specific person?
- Is the typography readable AND interesting?
- Do the animations enhance without distracting?

Offer specific refinements rather than asking "what do you think?"

## Design rules

- **No two portfolios should look the same.** Vary fonts, colors, layout, and aesthetic direction between users.
- **Match the person.** A systems engineer gets a different vibe than a designer or a creative coder.
- **The profile drives content.** `hero.headline`, `hero.subline`, `specialties`, and `bio` should all appear prominently.
- **Content from repos is the star.** The design frames the work, not the other way around.

## Writing rules for theme copy

Any text the theme adds (section headers, CTAs, footer):
- No "Welcome to my portfolio" or "Explore my work"
- No "passionate developer" or "crafting solutions"
- Be specific about what the visitor will find
- Match the user's voice from their profile

## Building the site

After customization:

```bash
# Preview
atlas site --dev

# Build for deployment
atlas site

# Output lands at .atlas-output/site/
# Deploy from there to Vercel, Netlify, GitHub Pages, or anywhere
```

## Manifest shape reference

Each project in `atlas.manifest.json`:

```typescript
{
  slug: string;
  title: string;
  tagline: string;
  description: string;
  tier: 'flagship' | 'lab';
  category: 'infrastructure' | 'product' | 'research' | 'tool';
  status: 'active' | 'shipped' | 'research' | 'archived';
  featured: boolean;
  techStack: string[];
  metrics: { label: string; value: string; }[];
  links: { github?: string; live?: string; docs?: string; };
  tags: string[];
  content: {
    body?: string;       // Raw markdown from page.mdx
    bodyRaw?: string;
    docs: { slug: string; title: string; bodyRaw?: string; }[];
  };
}
```

Profile at `manifest.profile` (optional, `AtlasProfile` type).
