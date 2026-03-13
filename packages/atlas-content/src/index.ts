import { readFileSync, existsSync, readdirSync } from 'node:fs';
import { join, basename, extname } from 'node:path';
import matter from 'gray-matter';

export interface DocEntry {
  slug: string;
  title: string;
  filePath: string;
  bodyRaw: string;
  order: number;
}

export interface ProjectContent {
  body: string | null;
  bodyRaw: string | null;
  docs: DocEntry[];
}

/**
 * Load all content from a project's .atlas/docs/ directory.
 * Returns null body if no page.mdx exists — not an error.
 */
export function loadProjectContent(repoPath: string): ProjectContent {
  const docsDir = join(repoPath, '.atlas', 'docs');

  if (!existsSync(docsDir)) {
    return { body: null, bodyRaw: null, docs: [] };
  }

  const files = readdirSync(docsDir).filter(
    f => extname(f) === '.mdx' || extname(f) === '.md'
  );

  const docs: DocEntry[] = [];
  let body: string | null = null;
  let bodyRaw: string | null = null;

  for (const file of files) {
    const filePath = join(docsDir, file);
    const raw = readFileSync(filePath, 'utf-8');
    const { data: frontmatter, content } = matter(raw);

    const slug = basename(file, extname(file));
    const title = (frontmatter.title as string) || slugToTitle(slug);
    const order = typeof frontmatter.order === 'number' ? frontmatter.order : 999;

    if (slug === 'page') {
      body = content.trim();
      bodyRaw = raw;
    }

    docs.push({
      slug,
      title,
      filePath: `.atlas/docs/${file}`,
      bodyRaw: raw,
      order,
    });
  }

  // Sort by frontmatter order, then alphabetically
  docs.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug));

  return { body, bodyRaw, docs };
}

function slugToTitle(slug: string): string {
  return slug
    .replace(/[-_]/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}
