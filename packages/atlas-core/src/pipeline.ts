import type { AtlasWorkspaceConfig, AtlasManifest, ManifestProject } from '@atlas/schema';
import { loadProjectContent } from '@atlas/content';
import { discoverRepos, type DiscoveredRepo } from './discover.js';
import { extractExplicitConfig, type ExtractionResult } from './extract.js';
import { inferProjectMetadata } from './infer.js';
import { mergeProjectConfig, type MergedProject } from './merge.js';
import { validateProjects, type ValidationResult } from './validate.js';

export interface ScanResult {
  manifest: AtlasManifest;
  validation: ValidationResult;
  discovered: DiscoveredRepo[];
  stats: {
    discovered: number;
    explicit: number;
    inferred: number;
    hybrid: number;
    skipped: number;
    errored: number;
  };
}

function toManifestProject(merged: MergedProject): ManifestProject {
  const { config, origin, repo } = merged;

  return {
    ...config,
    slug: merged.slug,
    _source: {
      repoPath: repo.path,
      configPath: repo.hasAtlasConfig ? `${repo.path}/.atlas/project.yaml` : undefined,
      origin,
      lastScanned: new Date().toISOString(),
      gitRemote: repo.gitRemote,
      gitBranch: repo.gitBranch,
      gitLastCommit: repo.gitLastCommitHash,
      gitLastCommitDate: repo.gitLastCommitDate,
      gitVisibility: repo.gitVisibility,
      gitIsFork: repo.gitIsFork,
      gitIsOwned: repo.gitIsOwned,
      gitOwner: repo.gitOwner,
    },
    content: {
      docs: [],
    },
  };
}

export async function scan(config: AtlasWorkspaceConfig): Promise<ScanResult> {
  // Stage 1: Discover
  const discovered = await discoverRepos(config);

  // Stage 2 + 3: Extract + Infer
  const merged: MergedProject[] = [];
  const extractionErrors: Array<{ repo: string; errors: ExtractionResult['errors'] }> = [];

  for (const repo of discovered) {
    const extraction = extractExplicitConfig(repo);

    if (extraction.errors.length > 0) {
      extractionErrors.push({ repo: repo.path, errors: extraction.errors });
    }

    const inference = inferProjectMetadata(repo);
    const project = mergeProjectConfig(extraction, inference, config.defaults);
    merged.push(project);
  }

  // Stage 4: Validate
  const validation = validateProjects(merged);

  // Stage 5: Load content from .atlas/docs/
  const projectsWithContent = validation.valid
    .sort((a, b) => a.config.order - b.config.order)
    .map(merged => {
      const project = toManifestProject(merged);
      try {
        const content = loadProjectContent(merged.repo.path);
        project.content = {
          body: content.body ?? undefined,
          bodyRaw: content.bodyRaw ?? undefined,
          docs: content.docs.map(d => ({
            slug: d.slug,
            title: d.title,
            filePath: d.filePath,
            bodyRaw: d.bodyRaw,
          })),
        };
      } catch {
        // Content loading failures are warnings, not errors
      }
      return project;
    });

  // Stage 6: Build manifest
  const projects = projectsWithContent;

  const stats = {
    total: discovered.length,
    discovered: discovered.length,
    explicit: merged.filter(m => m.origin === 'explicit').length,
    inferred: merged.filter(m => m.origin === 'inferred').length,
    hybrid: merged.filter(m => m.origin === 'hybrid').length,
    skipped: discovered.length - validation.valid.length,
    errored: validation.invalid.length,
  };

  const manifest: AtlasManifest = {
    version: 1,
    schemaVersion: 2,
    generatedAt: new Date().toISOString(),
    stats,
    projects,
  };

  return { manifest, validation, discovered, stats };
}
