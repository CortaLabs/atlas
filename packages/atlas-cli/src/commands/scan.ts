import { scan } from '@atlas/core';
import type { AtlasWorkspaceConfig, ManifestProject } from '@atlas/schema';
import { writeManifest } from '../output.js';
import { header, stat, blank, divider, visIcon, tierColor, categoryColor, originColor, icons, pc } from '../ui.js';

export interface ScanOptions {
  dryRun?: boolean;
  verbose?: boolean;
  cwd: string;
}

export async function scanCommand(config: AtlasWorkspaceConfig, opts: ScanOptions) {
  const result = await scan(config);
  const { stats, manifest, validation } = result;

  header('Atlas Scan');

  stat('Discovered', stats.discovered, pc.bold);
  stat('Explicit', stats.explicit, pc.green);
  stat('Inferred', stats.inferred, pc.yellow);
  stat('Hybrid', stats.hybrid, pc.cyan);
  stat('Skipped', stats.skipped, pc.dim);

  if (stats.errored > 0) {
    stat('Errors', stats.errored, pc.red);
  }

  blank();

  // List projects
  if (manifest.projects.length > 0) {
    console.log(`  ${pc.bold('Projects')}`);
    blank();
    const maxTitle = Math.max(...manifest.projects.map((p: ManifestProject) => p.title.length), 5);

    for (const project of manifest.projects) {
      const vis = visIcon(project._source.gitVisibility);
      const title = project.title.padEnd(maxTitle + 2);
      const tier = tierColor(project.tier.padEnd(10));
      const cat = categoryColor(project.category.padEnd(16));
      const origin = originColor(project._source.origin.padEnd(10));

      const flags: string[] = [];
      if (project._source.gitIsFork) flags.push(pc.dim('fork'));
      if (!project._source.gitIsOwned) flags.push(pc.red('not owned'));
      const flagStr = flags.length > 0 ? pc.dim(` (${flags.join(', ')})`) : '';

      console.log(`    ${vis} ${title}${tier}${cat}${origin}${flagStr}`);
    }
    blank();
  }

  // Show validation errors
  if (validation.invalid.length > 0) {
    console.log(`  ${pc.bold(pc.red('Validation Errors'))}`);
    blank();
    for (const { project, errors } of validation.invalid) {
      console.log(`    ${pc.red(icons.cross)} ${pc.dim(project.repo.path)}`);
      for (const issue of errors.issues) {
        console.log(`      ${pc.dim('─')} ${issue.path.join('.')}: ${pc.yellow(issue.message)}`);
      }
    }
    blank();
  }

  // Write output
  if (!opts.dryRun) {
    const manifestPath = writeManifest(manifest, config, opts.cwd);
    console.log(`  ${icons.check} Manifest written to ${pc.dim(manifestPath)}`);
    console.log(`  ${icons.check} ${pc.bold(String(manifest.projects.length))} projects exported`);
    blank();
  } else {
    console.log(`  ${pc.dim('Dry run — no files written')}`);
    blank();
  }

  // Legend
  console.log(`  ${pc.dim(`${icons.public} public  ${icons.private} private  ${icons.unknown} unknown`)}`);
  blank();

  return result;
}
