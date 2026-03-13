import { resolve } from 'node:path';
import { existsSync } from 'node:fs';
import { execSync, spawn } from 'node:child_process';
import { scan } from '@atlas/core';
import type { AtlasWorkspaceConfig, ManifestProject } from '@atlas/schema';
import { writeManifest } from '../output.js';
import { header, blank, icons, pc } from '../ui.js';

export interface SiteOptions {
  cwd: string;
  dev?: boolean;
  port?: number;
  output?: string;
}

export async function siteCommand(config: AtlasWorkspaceConfig, opts: SiteOptions) {
  const themePath = resolveThemePath();

  header('Atlas Site');

  // Step 1: Rebuild manifest with content
  console.log(`  ${pc.dim('Scanning projects and loading content...')}`);
  const result = await scan(config);
  const manifestPath = writeManifest(result.manifest, config, opts.cwd);
  console.log(`  ${icons.check} Manifest ready — ${result.manifest.projects.length} projects`);

  const flagships = result.manifest.projects.filter((p: ManifestProject) => p.tier === 'flagship').length;
  const labs = result.manifest.projects.filter((p: ManifestProject) => p.tier === 'lab').length;
  const withContent = result.manifest.projects.filter((p: ManifestProject) => p.content?.body).length;
  console.log(`  ${pc.dim(`  ${flagships} flagship, ${labs} lab, ${withContent} with content`)}`);

  blank();

  if (opts.dev) {
    // Dev mode — start Astro dev server
    const port = opts.port ?? 4321;
    console.log(`  ${icons.check} Starting dev server on port ${port}...`);
    blank();

    const child = spawn('pnpm exec', ['astro', 'dev', '--port', String(port)], {
      cwd: themePath,
      stdio: 'inherit',
      env: {
        ...process.env,
        ATLAS_MANIFEST: resolve(opts.cwd, manifestPath),
      },
    });

    child.on('error', (err) => {
      console.error(`  ${icons.cross} Failed to start dev server: ${err.message}`);
      process.exit(1);
    });

    // Keep process running
    process.on('SIGINT', () => {
      child.kill('SIGINT');
      process.exit(0);
    });
  } else {
    // Build mode — static site generation
    const outputDir = opts.output
      ? resolve(opts.cwd, opts.output)
      : resolve(opts.cwd, '.atlas-output', 'site');

    console.log(`  ${pc.dim('Building static site...')}`);

    try {
      execSync(`pnpm exec astro build --outDir "${outputDir}"`, {
        cwd: themePath,
        stdio: 'pipe',
        env: {
          ...process.env,
          ATLAS_MANIFEST: resolve(opts.cwd, manifestPath),
        },
      });

      blank();
      console.log(`  ${icons.check} ${pc.green('Site built successfully')}`);
      console.log(`  ${pc.dim(`  Output: ${outputDir}`)}`);
      blank();
      console.log(`  ${pc.dim('Preview with:')} atlas site --dev`);
      console.log(`  ${pc.dim('Deploy from:')} ${outputDir}`);
      blank();
    } catch (err: unknown) {
      const error = err as { stderr?: Buffer };
      console.error(`  ${icons.cross} Build failed`);
      if (error.stderr) {
        console.error(error.stderr.toString());
      }
      process.exit(1);
    }
  }
}

function resolveThemePath(): string {
  // Look for the built-in theme relative to the CLI package
  const candidates = [
    resolve(import.meta.dirname, '..', '..', 'atlas-theme'),
    resolve(import.meta.dirname, '..', '..', '..', 'packages', 'atlas-theme'),
    resolve(import.meta.dirname, '..', '..', '..', '..', 'packages', 'atlas-theme'),
  ];

  for (const p of candidates) {
    if (existsSync(resolve(p, 'package.json'))) return p;
  }

  throw new Error(
    'Atlas theme not found. Make sure @atlas/theme is installed.'
  );
}
