import { scan } from '@atlas/core';
import type { AtlasWorkspaceConfig, ManifestProject } from '@atlas/schema';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { header, stat, blank, icons, pc } from '../ui.js';

export interface GeneratePlanRepo {
  path: string;
  name: string;
  slug: string;
  title: string;
  description: string;
  tagline: string;
  techStack: string[];
  gitRemote: string | undefined;
  gitVisibility: 'public' | 'private' | 'unknown';
  gitIsFork: boolean;
  gitIsOwned: boolean;
  gitOwner: string | undefined;
  hasReadme: boolean;
  readmePath: string | null;
  packageManifest: string | null;
  tier: string;
  category: string;
  origin: string;
}

export interface GeneratePlan {
  generatedAt: string;
  total: number;
  repos: GeneratePlanRepo[];
}

export async function generateCommand(config: AtlasWorkspaceConfig, cwd: string, opts: { includeNotOwned?: boolean; json?: boolean }) {
  const result = await scan(config);

  // Filter to repos that need cards (inferred = no .atlas/project.yaml)
  const needsCards = result.manifest.projects.filter((p: ManifestProject) => p._source.origin === 'inferred');

  // Filter out not-owned repos unless explicitly included
  const filtered = opts.includeNotOwned
    ? needsCards
    : needsCards.filter((p: ManifestProject) => p._source.gitIsOwned);

  const plan: GeneratePlan = {
    generatedAt: new Date().toISOString(),
    total: filtered.length,
    repos: filtered.map((p: ManifestProject) => ({
      path: p._source.repoPath,
      name: p.slug,
      slug: p.slug,
      title: p.title,
      description: p.description,
      tagline: p.tagline,
      techStack: p.techStack,
      gitRemote: p._source.gitRemote,
      gitVisibility: p._source.gitVisibility,
      gitIsFork: p._source.gitIsFork,
      gitIsOwned: p._source.gitIsOwned,
      gitOwner: p._source.gitOwner,
      hasReadme: true, // If it made it to manifest, it was discovered
      readmePath: null, // Not tracked in manifest, but agent will find it
      packageManifest: null, // Same — agent discovers this
      tier: p.tier,
      category: p.category,
      origin: p._source.origin,
    })),
  };

  if (opts.json) {
    console.log(JSON.stringify(plan, null, 2));
    return plan;
  }

  header('Generate Plan');

  const skippedNotOwned = needsCards.length - filtered.length;
  stat('Repos needing cards', filtered.length, pc.bold);
  if (skippedNotOwned > 0) {
    stat('Skipped (not owned)', skippedNotOwned, pc.dim);
  }
  blank();

  for (const repo of plan.repos) {
    const vis = repo.gitVisibility === 'public' ? pc.green('○') : repo.gitVisibility === 'private' ? pc.red('●') : pc.yellow('?');
    console.log(`    ${vis} ${repo.title.padEnd(35)}${pc.dim(repo.path)}`);
  }
  blank();

  // Write plan to output dir
  const outputDir = resolve(cwd, config.output.dir);
  mkdirSync(outputDir, { recursive: true });
  const planPath = resolve(outputDir, 'generate-plan.json');
  writeFileSync(planPath, JSON.stringify(plan, null, 2), 'utf-8');
  console.log(`  ${icons.check} Plan written to ${pc.dim(planPath)}`);
  console.log(`  ${pc.dim('Use /atlas-cards to dispatch agents for card generation')}`);
  blank();

  return plan;
}
