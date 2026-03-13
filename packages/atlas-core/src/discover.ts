import fg from 'fast-glob';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { resolve, dirname, basename, join } from 'node:path';
import { homedir } from 'node:os';
import type { AtlasWorkspaceConfig } from '@atlas/schema';

const execFileAsync = promisify(execFile);

export type GitVisibility = 'public' | 'private' | 'unknown';

export interface GitMeta {
  visibility: GitVisibility;
  isFork: boolean;
  isOwned: boolean;
  owner: string | undefined;
}

// Cache the authenticated GitHub user/orgs to avoid repeated calls
let _ghUser: string | undefined;
let _ghOrgs: Set<string> | undefined;

async function getGitHubIdentity(): Promise<{ user: string; orgs: Set<string> } | null> {
  if (_ghUser !== undefined) {
    return _ghUser ? { user: _ghUser, orgs: _ghOrgs! } : null;
  }

  try {
    const { stdout: userOut } = await execFileAsync('gh', ['api', 'user', '-q', '.login'], { timeout: 10000 });
    _ghUser = userOut.trim();

    try {
      const { stdout: orgsOut } = await execFileAsync('gh', ['api', 'user/orgs', '-q', '.[].login'], { timeout: 10000 });
      _ghOrgs = new Set(orgsOut.trim().split('\n').filter(Boolean).map(o => o.toLowerCase()));
    } catch {
      _ghOrgs = new Set();
    }

    return { user: _ghUser, orgs: _ghOrgs };
  } catch {
    _ghUser = '';
    _ghOrgs = new Set();
    return null;
  }
}

export interface DiscoveredRepo {
  path: string;
  name: string;
  hasGit: boolean;
  hasAtlasConfig: boolean;
  hasAtlasDocs: boolean;
  hasAtlasAssets: boolean;
  packageManifest: 'package.json' | 'pyproject.toml' | 'Cargo.toml' | 'go.mod' | null;
  hasReadme: boolean;
  readmePath: string | null;
  gitRemote: string | undefined;
  gitBranch: string | undefined;
  gitLastCommitHash: string | undefined;
  gitLastCommitDate: string | undefined;
  gitVisibility: GitVisibility;
  gitIsFork: boolean;
  gitIsOwned: boolean;
  gitOwner: string | undefined;
}

function expandHome(p: string): string {
  if (p.startsWith('~/')) return join(homedir(), p.slice(2));
  return p;
}

async function gitExec(repoPath: string, args: string[]): Promise<string | undefined> {
  try {
    const { stdout } = await execFileAsync('git', ['-C', repoPath, ...args], {
      timeout: 5000,
    });
    return stdout.trim() || undefined;
  } catch {
    return undefined;
  }
}

async function detectGitMeta(remote: string | undefined): Promise<GitMeta> {
  const fallback: GitMeta = { visibility: 'unknown', isFork: false, isOwned: true, owner: undefined };
  if (!remote) return fallback;

  // Extract owner/repo from GitHub URLs
  const ghMatch = remote.match(/github\.com[:/]([^/]+\/[^/.]+)/);
  if (!ghMatch) return fallback;

  const ownerRepo = ghMatch[1].replace(/\.git$/, '');
  const owner = ownerRepo.split('/')[0];

  // Get the authenticated user + their orgs
  const identity = await getGitHubIdentity();

  try {
    // Use gh CLI — gets visibility, fork status, and owner in one call
    const { stdout } = await execFileAsync('gh', [
      'repo', 'view', ownerRepo,
      '--json', 'visibility,isFork,owner',
      '-q', '[.visibility, .isFork, .owner.login] | @tsv',
    ], { timeout: 10000 });

    const parts = stdout.trim().split('\t');
    const vis = (parts[0] || '').toLowerCase();
    const isFork = parts[1] === 'true';
    const resolvedOwner = parts[2] || owner;

    const isOwned = identity
      ? resolvedOwner.toLowerCase() === identity.user.toLowerCase() || identity.orgs.has(resolvedOwner.toLowerCase())
      : true;

    return {
      visibility: vis === 'public' ? 'public' : vis === 'private' || vis === 'internal' ? 'private' : 'unknown',
      isFork,
      isOwned,
      owner: resolvedOwner,
    };
  } catch {
    const isOwned = identity
      ? owner.toLowerCase() === identity.user.toLowerCase() || identity.orgs.has(owner.toLowerCase())
      : true;

    try {
      const httpsUrl = `https://github.com/${ownerRepo}.git`;
      await execFileAsync('git', ['ls-remote', '--exit-code', '--heads', httpsUrl], {
        timeout: 10000,
      });
      return { visibility: 'public', isFork: false, isOwned, owner };
    } catch {
      return { visibility: 'private', isFork: false, isOwned, owner };
    }
  }
}

function findReadme(repoPath: string): string | null {
  const candidates = ['README.md', 'readme.md', 'README', 'README.rst', 'README.txt'];
  for (const name of candidates) {
    const full = join(repoPath, name);
    if (existsSync(full)) return full;
  }
  return null;
}

function detectPackageManifest(repoPath: string): DiscoveredRepo['packageManifest'] {
  const manifests: Array<[string, DiscoveredRepo['packageManifest']]> = [
    ['package.json', 'package.json'],
    ['pyproject.toml', 'pyproject.toml'],
    ['Cargo.toml', 'Cargo.toml'],
    ['go.mod', 'go.mod'],
  ];
  for (const [file, type] of manifests) {
    if (existsSync(join(repoPath, file))) return type;
  }
  return null;
}

// ─── Discovery modes ─────────────────────────────────────────────────

/** Find all git repos under roots */
async function discoverGitRepos(roots: string[], ignorePatterns: string[], depth: number): Promise<string[]> {
  const paths: string[] = [];

  for (const root of roots) {
    if (!existsSync(root)) continue;

    const gitDirs = await fg('**/.git', {
      cwd: root,
      onlyDirectories: true,
      ignore: ignorePatterns,
      followSymbolicLinks: false,
      deep: depth,
      suppressErrors: true,
    });

    for (const gitDir of gitDirs) {
      paths.push(resolve(root, dirname(gitDir)));
    }
  }

  return paths;
}

/** Find project directories by looking for marker files */
async function discoverDirectories(roots: string[], ignorePatterns: string[], depth: number, markers: string[]): Promise<string[]> {
  const paths: string[] = [];

  for (const root of roots) {
    if (!existsSync(root)) continue;

    // Build glob patterns from markers
    const markerPatterns = markers.map(m => `**/${m}`);

    const found = await fg(markerPatterns, {
      cwd: root,
      ignore: ignorePatterns,
      followSymbolicLinks: false,
      deep: depth,
      suppressErrors: true,
    });

    for (const match of found) {
      // Resolve to parent directory (the project dir, not the marker file/dir)
      const dir = resolve(root, dirname(match));
      // Don't add the root itself
      if (dir !== root) {
        paths.push(dir);
      }
    }
  }

  return paths;
}

// ─── Main discovery function ─────────────────────────────────────────

export async function discoverRepos(config: AtlasWorkspaceConfig): Promise<DiscoveredRepo[]> {
  const roots = config.roots.map(expandHome).map(r => resolve(r));
  const ignorePatterns = config.scan.ignore;
  const mode = config.scan.mode;
  const depth = config.scan.depth;
  const markers = config.scan.projectMarkers;

  let projectPaths: string[] = [];

  // Git discovery always goes deep (10 levels) since .git can be nested
  // Directory discovery uses the configured depth
  if (mode === 'git') {
    projectPaths = await discoverGitRepos(roots, ignorePatterns, 10);
  } else if (mode === 'directory') {
    projectPaths = await discoverDirectories(roots, ignorePatterns, depth, markers);
  } else {
    // "auto" mode — find both git repos and marker-based directories
    const [gitPaths, dirPaths] = await Promise.all([
      discoverGitRepos(roots, ignorePatterns, 10),
      discoverDirectories(roots, ignorePatterns, depth, markers),
    ]);
    projectPaths = [...gitPaths, ...dirPaths];
  }

  // Deduplicate
  const uniquePaths = [...new Set(projectPaths)];

  const repos: DiscoveredRepo[] = [];

  for (const repoPath of uniquePaths) {
    const atlasDir = join(repoPath, '.atlas');
    const hasAtlasConfig = existsSync(join(atlasDir, 'project.yaml'));
    const hasAtlasDocs = existsSync(join(atlasDir, 'docs'));
    const hasAtlasAssets = existsSync(join(atlasDir, 'assets'));
    const hasGit = existsSync(join(repoPath, '.git'));

    // If requireExplicitOptIn, skip repos without .atlas/project.yaml
    if (config.privacy.requireExplicitOptIn && !hasAtlasConfig) continue;

    const readmePath = findReadme(repoPath);

    // Git metadata — only if the project has git
    let gitRemote: string | undefined;
    let gitBranch: string | undefined;
    let gitLastCommitHash: string | undefined;
    let gitLastCommitDate: string | undefined;
    let gitMeta: GitMeta = { visibility: 'unknown', isFork: false, isOwned: true, owner: undefined };

    if (hasGit) {
      const [remote, branch, log] = await Promise.all([
        gitExec(repoPath, ['remote', 'get-url', 'origin']),
        gitExec(repoPath, ['branch', '--show-current']),
        gitExec(repoPath, ['log', '-1', '--format=%H,%aI']),
      ]);

      gitRemote = remote;
      gitBranch = branch;
      const parts = log?.split(',') ?? [undefined, undefined];
      gitLastCommitHash = parts[0];
      gitLastCommitDate = parts[1];

      gitMeta = await detectGitMeta(gitRemote);
    }

    repos.push({
      path: repoPath,
      name: basename(repoPath),
      hasGit,
      hasAtlasConfig,
      hasAtlasDocs,
      hasAtlasAssets,
      packageManifest: detectPackageManifest(repoPath),
      hasReadme: readmePath !== null,
      readmePath,
      gitRemote,
      gitBranch,
      gitLastCommitHash,
      gitLastCommitDate,
      gitVisibility: gitMeta.visibility,
      gitIsFork: gitMeta.isFork,
      gitIsOwned: gitMeta.isOwned,
      gitOwner: gitMeta.owner,
    });
  }

  return repos;
}
