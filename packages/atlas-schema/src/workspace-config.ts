import { z } from 'zod';

export const AtlasWorkspaceConfigSchema = z.object({
  version: z.literal(1),

  roots: z.array(z.string()).min(1),

  output: z.object({
    dir: z.string().default('.atlas-output'),
    manifest: z.string().default('atlas.manifest.json'),
  }).default({}),

  defaults: z.object({
    tier: z.enum(['flagship', 'lab']).default('lab'),
    status: z.enum(['active', 'shipped', 'research', 'archived', 'private']).default('active'),
    category: z.enum(['infrastructure', 'product', 'research', 'tool']).default('tool'),
  }).default({}),

  collections: z.array(z.object({
    id: z.string(),
    label: z.string(),
  })).default([
    { id: 'projects', label: 'Projects' },
    { id: 'lab', label: 'Lab' },
    { id: 'archive', label: 'Archive' },
  ]),

  scan: z.object({
    // Discovery mode:
    //   "git"       — only find directories with .git (original behavior)
    //   "directory"  — treat every top-level dir in roots as a project
    //   "auto"      — find git repos AND non-git project directories
    mode: z.enum(['git', 'directory', 'auto']).default('auto'),
    // How deep to search for projects (1 = immediate children only)
    depth: z.number().min(1).max(10).default(3),
    // File markers that identify a directory as a project
    // If any of these exist in a directory, it's treated as a project
    projectMarkers: z.array(z.string()).default([
      '.git',
      '.atlas',
      'package.json',
      'pyproject.toml',
      'Cargo.toml',
      'go.mod',
      'Makefile',
      'CMakeLists.txt',
      'pom.xml',
      'build.gradle',
      // Creative / non-code markers
      '.project',
      'project.json',
    ]),
    ignore: z.array(z.string()).default([
      '**/node_modules/**',
      '**/.venv/**',
      '**/dist/**',
      '**/build/**',
      '**/.next/**',
      '**/target/**',
      '**/vendor/**',
      '**/coverage/**',
      '**/__pycache__/**',
      '**/.turbo/**',
    ]),
  }).default({}),

  privacy: z.object({
    excludePatterns: z.array(z.string()).default([
      '.env*', '*.pem', '*.key', 'credentials*', 'secrets*',
    ]),
    requireExplicitOptIn: z.boolean().default(false),
  }).default({}),

  ai: z.object({
    enabled: z.boolean().default(false),
    provider: z.string().optional(),
  }).default({}),
});

export type AtlasWorkspaceConfig = z.infer<typeof AtlasWorkspaceConfigSchema>;
