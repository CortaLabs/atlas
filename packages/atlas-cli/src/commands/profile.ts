import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse as parseYaml } from 'yaml';
import { AtlasProfileSchema } from '@atlas/schema';
import { header, stat, blank, icons, pc } from '../ui.js';

export async function profileCommand(cwd: string) {
  const profilePath = resolve(cwd, '.atlas', 'profile.yaml');

  if (!existsSync(profilePath)) {
    console.log('');
    console.log(`  ${icons.cross} ${pc.yellow('No profile found')}`);
    console.log(`  ${pc.dim('Run /atlas-profile to create .atlas/profile.yaml')}`);
    blank();
    return;
  }

  const raw = readFileSync(profilePath, 'utf-8');
  const parsed = parseYaml(raw);
  const result = AtlasProfileSchema.safeParse(parsed);

  if (!result.success) {
    console.log('');
    console.log(`  ${icons.cross} ${pc.red('Invalid profile')}`);
    blank();
    for (const issue of result.error.issues) {
      console.log(`    ${pc.dim('─')} ${issue.path.join('.')}: ${pc.yellow(issue.message)}`);
    }
    blank();
    return;
  }

  const profile = result.data;

  header('Profile');

  stat('Name', profile.name, pc.bold);
  stat('Role', profile.role);
  if (profile.org) stat('Org', profile.org);
  blank();

  console.log(`  ${pc.bold('Bio')}`);
  console.log(`    ${pc.dim(profile.bio)}`);
  blank();

  if (profile.specialties.length > 0) {
    console.log(`  ${pc.bold('Specialties')}`);
    for (const s of profile.specialties) {
      console.log(`    ${icons.dot} ${s}`);
    }
    blank();
  }

  if (profile.hero) {
    console.log(`  ${pc.bold('Hero')}`);
    console.log(`    ${pc.bold(profile.hero.headline)}`);
    console.log(`    ${pc.dim(profile.hero.subline)}`);
    blank();
  }

  if (profile.highlights.length > 0) {
    console.log(`  ${pc.bold('Highlights')}`);
    for (const h of profile.highlights) {
      console.log(`    ${icons.check} ${pc.bold(h.title)}`);
      console.log(`      ${pc.dim(h.description)}`);
    }
    blank();
  }

  const links = Object.entries(profile.links).filter(([, v]) => v);
  if (links.length > 0) {
    console.log(`  ${pc.bold('Links')}`);
    for (const [key, url] of links) {
      console.log(`    ${pc.dim(key.padEnd(12))}${url}`);
    }
    blank();
  }

  console.log(`  ${icons.check} ${pc.green('Profile valid')}`);
  blank();
}
