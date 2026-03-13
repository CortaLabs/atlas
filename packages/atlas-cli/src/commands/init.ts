import { writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { stringify as stringifyYaml } from 'yaml';

export function initWorkspace(cwd: string) {
  const configPath = resolve(cwd, 'atlas.config.yaml');

  if (existsSync(configPath)) {
    console.log(`  atlas.config.yaml already exists at ${configPath}`);
    return;
  }

  const config = {
    version: 1,
    roots: ['~/projects'],
    output: {
      dir: '.atlas-output',
      manifest: 'atlas.manifest.json',
    },
    defaults: {
      tier: 'lab',
      status: 'active',
      category: 'tool',
    },
    privacy: {
      requireExplicitOptIn: false,
    },
    ai: {
      enabled: false,
    },
  };

  writeFileSync(configPath, stringifyYaml(config), 'utf-8');
  console.log(`  Created ${configPath}`);
}

export function initRepo(repoPath: string) {
  const atlasDir = resolve(repoPath, '.atlas');
  const configPath = join(atlasDir, 'project.yaml');

  if (existsSync(configPath)) {
    console.log(`  .atlas/project.yaml already exists at ${configPath}`);
    return;
  }

  mkdirSync(atlasDir, { recursive: true });
  mkdirSync(join(atlasDir, 'docs'), { recursive: true });

  const config = {
    title: '',
    tagline: '',
    description: '',
    tier: 'lab',
    category: 'tool',
    status: 'active',
    featured: false,
    order: 0,
    techStack: [],
    metrics: [],
    links: {},
    tags: [],
  };

  writeFileSync(configPath, stringifyYaml(config), 'utf-8');
  console.log(`  Created ${configPath}`);
  console.log(`  Created ${join(atlasDir, 'docs')}/`);
  console.log(`  Edit .atlas/project.yaml to configure this project.`);
}
