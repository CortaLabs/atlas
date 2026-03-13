import { readFileSync, existsSync, copyFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { homedir } from 'node:os';
import { parse as parseYaml } from 'yaml';
import { AtlasWorkspaceConfigSchema, type AtlasWorkspaceConfig } from '@atlas/schema';

const CONFIG_FILENAMES = ['atlas.config.yaml', 'atlas.config.yml'];
const EXAMPLE_CONFIG = 'atlas.config.example.yaml';

export function findConfigFile(cwd: string): string | null {
  // 1. Check current directory
  for (const name of CONFIG_FILENAMES) {
    const full = resolve(cwd, name);
    if (existsSync(full)) return full;
  }

  // 2. Check ATLAS_HOME (set by installer)
  const atlasHome = process.env.ATLAS_HOME || resolve(homedir(), '.atlas-engine');
  if (atlasHome !== cwd) {
    for (const name of CONFIG_FILENAMES) {
      const full = resolve(atlasHome, name);
      if (existsSync(full)) return full;
    }
  }

  // 3. Check for example config to auto-create from
  const examplePath = resolve(cwd, EXAMPLE_CONFIG);
  if (existsSync(examplePath)) {
    const targetPath = resolve(cwd, 'atlas.config.yaml');
    copyFileSync(examplePath, targetPath);
    console.log(`  Created atlas.config.yaml from example — edit it to point at your projects.\n`);
    return targetPath;
  }

  return null;
}

export function loadConfig(cwd: string): AtlasWorkspaceConfig {
  const configPath = findConfigFile(cwd);

  if (!configPath) {
    throw new Error(
      `No atlas.config.yaml found in ${cwd}. Run "atlas init" to create one.`
    );
  }

  const raw = readFileSync(configPath, 'utf-8');
  const parsed = parseYaml(raw);

  return AtlasWorkspaceConfigSchema.parse(parsed);
}
