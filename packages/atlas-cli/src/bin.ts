#!/usr/bin/env node
import { Command } from 'commander';
import { loadConfig } from './config.js';
import { scanCommand } from './commands/scan.js';
import { initWorkspace, initRepo } from './commands/init.js';
import { listCommand } from './commands/list.js';
import { statusCommand } from './commands/status.js';
import { generateCommand } from './commands/generate.js';
import { profileCommand } from './commands/profile.js';
import { syncCommand } from './commands/sync.js';
import { siteCommand } from './commands/site.js';

const program = new Command();

program
  .name('atlas')
  .description('Headless repo-to-portfolio publishing engine')
  .version('0.0.1');

program
  .command('init [path]')
  .description('Initialize workspace config or repo .atlas/ directory')
  .action((path?: string) => {
    if (path) {
      initRepo(path);
    } else {
      initWorkspace(process.cwd());
    }
  });

program
  .command('scan')
  .description('Discover repos and generate manifest')
  .option('--dry-run', 'Preview without writing files')
  .option('-v, --verbose', 'Show detailed output')
  .option('--roots <paths...>', 'Override configured roots')
  .action(async (opts) => {
    const cwd = process.cwd();
    const config = loadConfig(cwd);

    if (opts.roots) {
      config.roots = opts.roots;
    }

    await scanCommand(config, {
      dryRun: opts.dryRun,
      verbose: opts.verbose,
      cwd,
    });
  });

program
  .command('list')
  .description('List all discovered projects')
  .action(async () => {
    const config = loadConfig(process.cwd());
    await listCommand(config);
  });

program
  .command('validate')
  .description('Validate all .atlas/project.yaml files')
  .action(async () => {
    const config = loadConfig(process.cwd());
    const { scan } = await import('@atlas/core');
    const result = await scan(config);

    if (result.validation.invalid.length === 0) {
      console.log('\n  All projects valid.\n');
    } else {
      console.log(`\n  ${result.validation.invalid.length} project(s) with errors:\n`);
      for (const { project, errors } of result.validation.invalid) {
        console.log(`  ${project.repo.path}:`);
        for (const issue of errors.issues) {
          console.log(`    - ${issue.path.join('.')}: ${issue.message}`);
        }
      }
      console.log('');
      process.exit(1);
    }
  });

program
  .command('status')
  .description('Dashboard — scan coverage, cards, profile, and output status')
  .action(async () => {
    const cwd = process.cwd();
    const config = loadConfig(cwd);
    await statusCommand(config, cwd);
  });

program
  .command('generate')
  .description('Plan card generation — list repos needing .atlas/ cards')
  .option('--include-not-owned', 'Include repos not owned by you')
  .option('--json', 'Output raw JSON for agent consumption')
  .action(async (opts) => {
    const cwd = process.cwd();
    const config = loadConfig(cwd);
    await generateCommand(config, cwd, {
      includeNotOwned: opts.includeNotOwned,
      json: opts.json,
    });
  });

program
  .command('profile')
  .description('Show and validate your .atlas/profile.yaml')
  .action(async () => {
    await profileCommand(process.cwd());
  });

program
  .command('sync')
  .description('Re-scan all .atlas/ dirs and rebuild the manifest')
  .action(async () => {
    const cwd = process.cwd();
    const config = loadConfig(cwd);
    await syncCommand(config, { cwd });
  });

program
  .command('site')
  .description('Build or serve the portfolio site')
  .option('--dev', 'Start development server')
  .option('--port <number>', 'Dev server port', '4321')
  .option('--output <dir>', 'Custom output directory for build')
  .action(async (opts) => {
    const cwd = process.cwd();
    const config = loadConfig(cwd);
    await siteCommand(config, {
      cwd,
      dev: opts.dev,
      port: parseInt(opts.port, 10),
      output: opts.output,
    });
  });

program.parse();
