import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { AtlasManifestSchema, type AtlasManifest, type ManifestProject, type AtlasProfile } from '@atlas/schema';

const MANIFEST_PATHS = [
  '../../.atlas-output/atlas.manifest.json',
  '../../../.atlas-output/atlas.manifest.json',
];

function findManifest(): string {
  // Check env var first (set by atlas site command)
  const envPath = process.env.ATLAS_MANIFEST;
  if (envPath && existsSync(envPath)) return envPath;

  for (const rel of MANIFEST_PATHS) {
    const abs = resolve(import.meta.dirname, rel);
    if (existsSync(abs)) return abs;
  }
  throw new Error(
    'atlas.manifest.json not found. Run "atlas scan" first to generate it.'
  );
}

let _cached: AtlasManifest | null = null;

export function getManifest(): AtlasManifest {
  if (_cached) return _cached;
  const raw = readFileSync(findManifest(), 'utf-8');
  _cached = AtlasManifestSchema.parse(JSON.parse(raw));
  return _cached;
}

export function getProfile(): AtlasProfile | undefined {
  return getManifest().profile;
}

export function getFlagships(): ManifestProject[] {
  return getManifest().projects.filter(p => p.tier === 'flagship');
}

export function getLabProjects(): ManifestProject[] {
  return getManifest().projects.filter(p => p.tier === 'lab');
}

export function getFeatured(): ManifestProject[] {
  return getManifest().projects.filter(p => p.featured);
}

export function getProjectBySlug(slug: string): ManifestProject | undefined {
  return getManifest().projects.find(p => p.slug === slug);
}

export function getAllProjects(): ManifestProject[] {
  return getManifest().projects;
}
