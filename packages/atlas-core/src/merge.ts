import type { AtlasProjectConfig, PartialProjectConfig, AtlasWorkspaceConfig } from '@atlas/schema';
import type { DiscoveredRepo } from './discover.js';
import type { ExtractionResult } from './extract.js';
import type { InferenceResult } from './infer.js';
import { basename } from 'node:path';

export interface MergedProject {
  slug: string;
  config: AtlasProjectConfig;
  origin: 'explicit' | 'inferred' | 'hybrid';
  repo: DiscoveredRepo;
}

/**
 * Field-level merge: explicit > inferred > workspace defaults.
 * Returns a fully resolved project config.
 */
export function mergeProjectConfig(
  extraction: ExtractionResult,
  inference: InferenceResult,
  defaults: AtlasWorkspaceConfig['defaults'],
): MergedProject {
  const repo = extraction.repo;
  const explicit = extraction.explicit ?? {};
  const inferred = inference.inferred;

  // Determine origin
  const hasExplicit = extraction.explicit !== null;
  const hasInferred = Object.keys(inferred).length > 0;
  const origin: MergedProject['origin'] =
    hasExplicit && hasInferred ? 'hybrid' :
    hasExplicit ? 'explicit' :
    'inferred';

  // Resolve slug
  const slug = explicit.slug ?? inferred.slug ?? basename(repo.path).toLowerCase().replace(/_/g, '-');

  // Merge each field: explicit wins, then inferred, then defaults
  const config: AtlasProjectConfig = {
    slug,
    title: explicit.title ?? inferred.title ?? slug,
    tagline: explicit.tagline ?? inferred.tagline ?? '',
    description: explicit.description ?? inferred.description ?? '',
    tier: explicit.tier ?? inferred.tier ?? defaults.tier ?? 'lab',
    category: explicit.category ?? inferred.category ?? defaults.category ?? 'tool',
    status: explicit.status ?? inferred.status ?? defaults.status ?? 'active',
    featured: explicit.featured ?? inferred.featured ?? false,
    order: explicit.order ?? inferred.order ?? 0,
    color: explicit.color ?? inferred.color,
    heroImage: explicit.heroImage ?? inferred.heroImage,
    techStack: explicit.techStack ?? inferred.techStack ?? [],
    metrics: explicit.metrics ?? inferred.metrics ?? [],
    links: {
      ...inferred.links,
      ...explicit.links,
    },
    tags: explicit.tags ?? inferred.tags ?? [],
    collection: explicit.collection ?? inferred.collection ?? 'projects',
    private: explicit.private ?? inferred.private ?? false,
    exclude: explicit.exclude ?? inferred.exclude ?? [],
    custom: explicit.custom ?? inferred.custom,
  };

  return { slug, config, origin, repo };
}
