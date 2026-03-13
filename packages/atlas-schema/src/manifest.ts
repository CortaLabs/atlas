import { z } from 'zod';
import { MetricSchema, LinksSchema } from './project-config.js';

export const ManifestSourceSchema = z.object({
  repoPath: z.string(),
  configPath: z.string().optional(),
  origin: z.enum(['explicit', 'inferred', 'hybrid']),
  lastScanned: z.string().datetime(),
  gitRemote: z.string().optional(),
  gitBranch: z.string().optional(),
  gitLastCommit: z.string().optional(),
  gitLastCommitDate: z.string().optional(),
  gitVisibility: z.enum(['public', 'private', 'unknown']).default('unknown'),
  gitIsFork: z.boolean().default(false),
  gitIsOwned: z.boolean().default(true),
  gitOwner: z.string().optional(),
});

export const ManifestDocSchema = z.object({
  slug: z.string(),
  title: z.string(),
  filePath: z.string(),
  bodyRaw: z.string().optional(),
  html: z.string().optional(),
});

export const ManifestContentSchema = z.object({
  body: z.string().optional(),
  bodyRaw: z.string().optional(),
  docs: z.array(ManifestDocSchema).default([]),
});

export const ManifestProjectSchema = z.object({
  slug: z.string(),
  title: z.string(),
  tagline: z.string(),
  description: z.string(),
  tier: z.enum(['flagship', 'lab']),
  category: z.enum(['infrastructure', 'product', 'research', 'tool']),
  status: z.enum(['active', 'shipped', 'research', 'archived', 'private']),
  featured: z.boolean(),
  order: z.number(),
  color: z.string().optional(),
  heroImage: z.string().optional(),
  techStack: z.array(z.string()),
  metrics: z.array(MetricSchema),
  links: LinksSchema,
  tags: z.array(z.string()),
  collection: z.string(),
  custom: z.record(z.unknown()).optional(),

  _source: ManifestSourceSchema,
  content: ManifestContentSchema.default({}),
});

import { AtlasProfileSchema } from './profile.js';

export const AtlasManifestSchema = z.object({
  version: z.literal(1),
  schemaVersion: z.number().default(2),
  generatedAt: z.string().datetime(),
  profile: AtlasProfileSchema.optional(),
  stats: z.object({
    total: z.number(),
    explicit: z.number(),
    inferred: z.number(),
    hybrid: z.number(),
    skipped: z.number(),
  }),
  projects: z.array(ManifestProjectSchema),
});

export type ManifestSource = z.infer<typeof ManifestSourceSchema>;
export type ManifestDoc = z.infer<typeof ManifestDocSchema>;
export type ManifestContent = z.infer<typeof ManifestContentSchema>;
export type ManifestProject = z.infer<typeof ManifestProjectSchema>;
export type AtlasManifest = z.infer<typeof AtlasManifestSchema>;
