import { readFileSync } from 'node:fs';
import { join, basename } from 'node:path';
import { parse as parseYaml } from 'yaml';
import type { PartialProjectConfig } from '@atlas/schema';
import type { DiscoveredRepo } from './discover.js';

export type Confidence = 'high' | 'medium' | 'low';

export interface InferenceResult {
  inferred: PartialProjectConfig;
  confidence: Record<string, Confidence>;
}

function titleCase(str: string): string {
  return str
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

function inferSlug(repo: DiscoveredRepo): string {
  return basename(repo.path).toLowerCase().replace(/_/g, '-');
}

function readJson(path: string): Record<string, unknown> | null {
  try {
    return JSON.parse(readFileSync(path, 'utf-8'));
  } catch {
    return null;
  }
}

function readToml(path: string): Record<string, unknown> | null {
  try {
    // Simple TOML parsing for pyproject.toml — extract [project] section
    const content = readFileSync(path, 'utf-8');
    const lines = content.split('\n');
    const result: Record<string, string> = {};
    let inProject = false;

    for (const line of lines) {
      if (line.trim() === '[project]') { inProject = true; continue; }
      if (line.trim().startsWith('[') && inProject) break;
      if (inProject) {
        const match = line.match(/^(\w+)\s*=\s*"(.+)"/);
        if (match) result[match[1]] = match[2];
      }
    }

    return result;
  } catch {
    return null;
  }
}

function extractReadmeDescription(readmePath: string): string | null {
  try {
    const content = readFileSync(readmePath, 'utf-8');
    const lines = content.split('\n');

    // Skip title (first # heading) and blank lines, grab first paragraph
    let pastTitle = false;
    const paragraphLines: string[] = [];

    for (const line of lines) {
      if (!pastTitle) {
        if (line.startsWith('#')) { pastTitle = true; continue; }
        if (line.trim() === '') continue;
        pastTitle = true;
      }

      if (pastTitle) {
        if (line.trim() === '' && paragraphLines.length > 0) break;
        if (line.startsWith('#')) break;
        if (line.trim() !== '') paragraphLines.push(line.trim());
      }
    }

    const desc = paragraphLines.join(' ').slice(0, 200);
    return desc || null;
  } catch {
    return null;
  }
}

function inferTechStack(repo: DiscoveredRepo): string[] {
  const stack: string[] = [];

  if (repo.packageManifest === 'package.json') {
    const pkg = readJson(join(repo.path, 'package.json'));
    if (pkg) {
      const allDeps = {
        ...(pkg.dependencies as Record<string, string> || {}),
        ...(pkg.devDependencies as Record<string, string> || {}),
      };

      // Check for TypeScript
      if (allDeps.typescript || allDeps['@types/node']) stack.push('TypeScript');
      else stack.push('JavaScript');

      // Frameworks
      if (allDeps.react) stack.push('React');
      if (allDeps.vue) stack.push('Vue');
      if (allDeps.svelte) stack.push('Svelte');
      if (allDeps.astro) stack.push('Astro');
      if (allDeps.next) stack.push('Next.js');
      if (allDeps.express) stack.push('Express');
      if (allDeps.fastify) stack.push('Fastify');
      if (allDeps.tailwindcss) stack.push('Tailwind CSS');
    }
  }

  if (repo.packageManifest === 'pyproject.toml') {
    stack.push('Python');
    const toml = readToml(join(repo.path, 'pyproject.toml'));
    // Could expand to detect FastAPI, Django, etc. from dependencies
  }

  if (repo.packageManifest === 'Cargo.toml') stack.push('Rust');
  if (repo.packageManifest === 'go.mod') stack.push('Go');

  return stack;
}

export function inferProjectMetadata(repo: DiscoveredRepo): InferenceResult {
  const confidence: Record<string, Confidence> = {};
  const inferred: PartialProjectConfig = {};

  // Slug — always high confidence from dir name
  inferred.slug = inferSlug(repo);
  confidence.slug = 'high';

  // Title — from package manifest or dir name
  let title: string | undefined;

  if (repo.packageManifest === 'package.json') {
    const pkg = readJson(join(repo.path, 'package.json'));
    if (pkg?.name && typeof pkg.name === 'string') {
      // Strip scope (@foo/bar -> bar)
      title = titleCase(pkg.name.replace(/^@[^/]+\//, ''));
      confidence.title = 'high';
    }
  }

  if (!title && repo.packageManifest === 'pyproject.toml') {
    const toml = readToml(join(repo.path, 'pyproject.toml'));
    if (toml?.name && typeof toml.name === 'string') {
      title = titleCase(toml.name);
      confidence.title = 'high';
    }
  }

  if (!title) {
    title = titleCase(repo.name);
    confidence.title = 'medium';
  }

  inferred.title = title;

  // Description — from package manifest or README
  let description: string | undefined;

  if (repo.packageManifest === 'package.json') {
    const pkg = readJson(join(repo.path, 'package.json'));
    if (pkg?.description && typeof pkg.description === 'string') {
      description = pkg.description;
      confidence.description = 'high';
    }
  }

  if (!description && repo.readmePath) {
    description = extractReadmeDescription(repo.readmePath) ?? undefined;
    if (description) confidence.description = 'medium';
  }

  if (description) {
    inferred.description = description;
    // Use description as tagline too if nothing better
    inferred.tagline = description.length > 80 ? description.slice(0, 77) + '...' : description;
    confidence.tagline = confidence.description === 'high' ? 'medium' : 'low';
  }

  // Tech stack
  const techStack = inferTechStack(repo);
  if (techStack.length > 0) {
    inferred.techStack = techStack;
    confidence.techStack = 'high';
  }

  return { inferred, confidence };
}
