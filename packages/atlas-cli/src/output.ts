import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join, dirname } from 'node:path';
import { homedir } from 'node:os';
import type { AtlasManifest, AtlasWorkspaceConfig } from '@atlas/schema';

function expandHome(p: string): string {
  if (p.startsWith('~/')) return join(homedir(), p.slice(2));
  return p;
}

export function writeManifest(
  manifest: AtlasManifest,
  config: AtlasWorkspaceConfig,
  cwd: string,
): string {
  const outputDir = resolve(cwd, expandHome(config.output.dir));
  const manifestPath = resolve(outputDir, config.output.manifest);
  const projectsDir = resolve(outputDir, 'projects');

  // Create output directories
  mkdirSync(outputDir, { recursive: true });
  mkdirSync(projectsDir, { recursive: true });

  // Write full manifest
  writeFileSync(manifestPath, JSON.stringify(manifest, null, 2), 'utf-8');

  // Write per-project JSONs
  for (const project of manifest.projects) {
    const projectDir = resolve(projectsDir, project.slug);
    mkdirSync(projectDir, { recursive: true });
    writeFileSync(
      resolve(projectDir, 'index.json'),
      JSON.stringify(project, null, 2),
      'utf-8',
    );
  }

  return manifestPath;
}
