import { scan } from '@atlas/core';
import type { AtlasWorkspaceConfig, ManifestProject } from '@atlas/schema';
import { header, blank, divider, tierColor, categoryColor, statusColor, originColor, visIcon, pc } from '../ui.js';

export async function listCommand(config: AtlasWorkspaceConfig) {
  const result = await scan(config);

  if (result.manifest.projects.length === 0) {
    console.log(`\n  ${pc.dim('No projects found.')}\n`);
    return;
  }

  header('Atlas Projects');

  const projects = result.manifest.projects;
  const maxTitle = Math.max(...projects.map((p: ManifestProject) => p.title.length), 5);
  const maxSlug = Math.max(...projects.map((p: ManifestProject) => p.slug.length), 4);

  // Header
  console.log(
    `    ${pc.dim('  ')}${pc.bold('TITLE'.padEnd(maxTitle + 2))}${pc.bold('SLUG'.padEnd(maxSlug + 2))}${pc.bold('TIER'.padEnd(10))}${pc.bold('CATEGORY'.padEnd(16))}${pc.bold('STATUS'.padEnd(10))}${pc.bold('ORIGIN')}`
  );
  divider(maxTitle + maxSlug + 50);

  for (const project of projects) {
    const vis = visIcon(project._source.gitVisibility);
    const title = project.title.padEnd(maxTitle + 2);
    const slug = pc.dim(project.slug.padEnd(maxSlug + 2));
    const tier = tierColor(project.tier.padEnd(10));
    const cat = categoryColor(project.category.padEnd(16));
    const status = statusColor(project.status.padEnd(10));
    const origin = originColor(project._source.origin);
    console.log(`    ${vis} ${title}${slug}${tier}${cat}${status}${origin}`);
  }

  blank();
  console.log(`  ${pc.bold(String(projects.length))} projects total`);
  blank();
}
