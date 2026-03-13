import { z } from 'zod';

export const MetricSchema = z.object({
  label: z.string(),
  value: z.string(),
});

export const LinksSchema = z.object({
  live: z.string().optional(),
  github: z.string().optional(),
  docs: z.string().optional(),
  demo: z.string().optional(),
});

export const AtlasProjectConfigSchema = z.object({
  // Identity
  slug: z.string().regex(/^[a-z0-9-]+$/).optional(),
  title: z.string(),
  tagline: z.string(),
  description: z.string(),

  // Classification
  tier: z.enum(['flagship', 'lab']),
  category: z.enum(['infrastructure', 'product', 'research', 'tool']),
  status: z.enum(['active', 'shipped', 'research', 'archived', 'private']),

  // Display
  featured: z.boolean().default(false),
  order: z.number().default(0),
  color: z.string().optional(),
  heroImage: z.string().optional(),

  // Data
  techStack: z.array(z.string()).default([]),
  metrics: z.array(MetricSchema).default([]),
  links: LinksSchema.default({}),
  tags: z.array(z.string()).default([]),

  // Collections
  collection: z.string().default('projects'),

  // Privacy
  private: z.boolean().default(false),
  exclude: z.array(z.string()).default([]),

  // Extension — arbitrary user data
  custom: z.record(z.unknown()).optional(),
});

/** Partial version for inference merging — all fields optional */
export const PartialProjectConfigSchema = AtlasProjectConfigSchema.partial();

export type AtlasProjectConfig = z.infer<typeof AtlasProjectConfigSchema>;
export type PartialProjectConfig = z.infer<typeof PartialProjectConfigSchema>;
export type Metric = z.infer<typeof MetricSchema>;
export type Links = z.infer<typeof LinksSchema>;
