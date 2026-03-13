import { scan } from '@atlas/core';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import type { AtlasWorkspaceConfig, ManifestProject } from '@atlas/schema';
import { header, stat, blank, divider, icons, pc } from '../ui.js';

export async function statusCommand(config: AtlasWorkspaceConfig, cwd: string) {
  const result = await scan(config);
  const { stats, manifest } = result;

  header('Atlas Status');

  // ─── Scan coverage ─────────────────────────────────
  console.log(`  ${pc.bold('Scan')}`);
  stat('Repos discovered', stats.discovered);
  stat('With .atlas/', stats.explicit + stats.hybrid, pc.green);
  stat('Inferred only', stats.inferred, pc.yellow);
  stat('Not owned', manifest.projects.filter((p: ManifestProject) => !p._source.gitIsOwned).length, pc.dim);

  const coverage = stats.discovered > 0
    ? Math.round(((stats.explicit + stats.hybrid) / stats.discovered) * 100)
    : 0;
  stat('Card coverage', `${coverage}%`, coverage > 80 ? pc.green : coverage > 40 ? pc.yellow : pc.red);

  blank();

  // ─── Tier breakdown ────────────────────────────────
  console.log(`  ${pc.bold('Tiers')}`);
  const flagship = manifest.projects.filter((p: ManifestProject) => p.tier === 'flagship');
  const lab = manifest.projects.filter((p: ManifestProject) => p.tier === 'lab');
  stat('Flagship', flagship.length, pc.magenta);
  stat('Lab', lab.length, pc.cyan);
  stat('Featured', manifest.projects.filter((p: ManifestProject) => p.featured).length, pc.green);

  blank();

  // ─── Profile ───────────────────────────────────────
  const profilePath = resolve(cwd, '.atlas', 'profile.yaml');
  const hasProfile = existsSync(profilePath);
  console.log(`  ${pc.bold('Profile')}`);
  console.log(`    ${hasProfile ? icons.check : icons.cross} ${hasProfile ? pc.green('profile.yaml found') : pc.yellow('No profile — run /atlas-profile to create one')}`);

  blank();

  // ─── Output ────────────────────────────────────────
  const outputDir = resolve(cwd, config.output.dir);
  const manifestPath = resolve(outputDir, config.output.manifest);
  const hasManifest = existsSync(manifestPath);
  console.log(`  ${pc.bold('Output')}`);
  console.log(`    ${hasManifest ? icons.check : icons.cross} ${hasManifest ? pc.green(`Manifest at ${pc.dim(manifestPath)}`) : pc.yellow('No manifest — run atlas scan')}`);

  blank();

  // ─── Suggestions ───────────────────────────────────
  const suggestions: string[] = [];
  if (stats.inferred > 0) {
    suggestions.push(`Run ${pc.bold('/atlas-cards')} to generate cards for ${stats.inferred} inferred repos`);
  }
  if (!hasProfile) {
    suggestions.push(`Run ${pc.bold('/atlas-profile')} to create your profile`);
  }
  if (coverage < 50) {
    suggestions.push(`Run ${pc.bold('/atlas-bootstrap')} for the full setup flow`);
  }

  if (suggestions.length > 0) {
    console.log(`  ${pc.bold('Next steps')}`);
    for (const s of suggestions) {
      console.log(`    ${icons.arrow} ${s}`);
    }
    blank();
  }
}
