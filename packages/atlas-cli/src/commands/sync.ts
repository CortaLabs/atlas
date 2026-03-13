import { scan } from '@atlas/core';
import type { AtlasWorkspaceConfig, ManifestProject } from '@atlas/schema';
import { writeManifest } from '../output.js';
import { header, stat, blank, icons, pc } from '../ui.js';

export interface SyncOptions {
  cwd: string;
}

export async function syncCommand(config: AtlasWorkspaceConfig, opts: SyncOptions) {
  const startTime = Date.now();

  header('Atlas Sync');

  // Stage 1: Re-scan all roots, pick up any .atlas/ changes
  console.log(`  ${pc.dim('Scanning project roots...')}`);
  const result = await scan(config);
  const { manifest, stats } = result;
  ok(`Discovered ${stats.discovered} projects`);

  // Stage 2: Write manifest + per-project JSONs
  const manifestPath = writeManifest(manifest, config, opts.cwd);
  ok(`Manifest written — ${manifest.projects.length} projects exported`);

  // Stage 3: Summary
  const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  blank();
  stat('Explicit', stats.explicit, pc.green);
  stat('Inferred', stats.inferred, pc.yellow);
  stat('Hybrid', stats.hybrid, pc.cyan);
  stat('Flagship', manifest.projects.filter((p: ManifestProject) => p.tier === 'flagship').length, pc.magenta);
  stat('Lab', manifest.projects.filter((p: ManifestProject) => p.tier === 'lab').length, pc.cyan);
  stat('Time', `${elapsed}s`, pc.dim);
  blank();

  if (result.validation.invalid.length > 0) {
    console.log(`  ${icons.warn} ${pc.yellow(`${result.validation.invalid.length} project(s) with validation errors`)}`);
  }

  console.log(`  ${icons.check} ${pc.green('Sync complete')} ${pc.dim(manifestPath)}`);
  blank();

  return result;
}

function ok(msg: string) {
  console.log(`  ${icons.check} ${msg}`);
}
