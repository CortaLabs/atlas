import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { AtlasProjectConfigSchema, type PartialProjectConfig } from '@atlas/schema';
import type { DiscoveredRepo } from './discover.js';

export interface ExtractionResult {
  repo: DiscoveredRepo;
  explicit: PartialProjectConfig | null;
  errors: Array<{ field: string; message: string }>;
}

export function extractExplicitConfig(repo: DiscoveredRepo): ExtractionResult {
  if (!repo.hasAtlasConfig) {
    return { repo, explicit: null, errors: [] };
  }

  const configPath = join(repo.path, '.atlas', 'project.yaml');
  const errors: ExtractionResult['errors'] = [];

  try {
    const raw = readFileSync(configPath, 'utf-8');
    const parsed = parseYaml(raw);

    if (typeof parsed !== 'object' || parsed === null) {
      return {
        repo,
        explicit: null,
        errors: [{ field: '_root', message: 'project.yaml must be a YAML object' }],
      };
    }

    // Validate with partial schema — we don't require all fields since inference fills gaps
    const result = AtlasProjectConfigSchema.partial().safeParse(parsed);

    if (result.success) {
      return { repo, explicit: result.data, errors: [] };
    }

    for (const issue of result.error.issues) {
      errors.push({
        field: issue.path.join('.'),
        message: issue.message,
      });
    }

    // Return what we can, even if validation failed on some fields
    return { repo, explicit: parsed as PartialProjectConfig, errors };
  } catch (err) {
    return {
      repo,
      explicit: null,
      errors: [{ field: '_file', message: `Failed to read ${configPath}: ${err}` }],
    };
  }
}
