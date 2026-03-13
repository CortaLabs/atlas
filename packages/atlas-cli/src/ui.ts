import pc from 'picocolors';

// ─── Icons ───────────────────────────────────────────────────────────

export const icons = {
  public: pc.green('○'),
  private: pc.red('●'),
  unknown: pc.yellow('?'),
  check: pc.green('✓'),
  cross: pc.red('✗'),
  warn: pc.yellow('!'),
  arrow: pc.dim('→'),
  dot: pc.dim('·'),
  bar: pc.dim('│'),
} as const;

// ─── Colors ──────────────────────────────────────────────────────────

export function tierColor(tier: string): string {
  return tier === 'flagship' ? pc.magenta(tier) : pc.cyan(tier);
}

export function categoryColor(cat: string): string {
  const colors: Record<string, (s: string) => string> = {
    infrastructure: pc.blue,
    product: pc.green,
    research: pc.yellow,
    tool: pc.cyan,
  };
  return (colors[cat] || pc.white)(cat);
}

export function statusColor(status: string): string {
  const colors: Record<string, (s: string) => string> = {
    active: pc.green,
    shipped: pc.blue,
    research: pc.yellow,
    archived: pc.dim,
    private: pc.red,
  };
  return (colors[status] || pc.white)(status);
}

export function originColor(origin: string): string {
  const colors: Record<string, (s: string) => string> = {
    explicit: pc.green,
    inferred: pc.yellow,
    hybrid: pc.cyan,
  };
  return (colors[origin] || pc.white)(origin);
}

export function visIcon(visibility: string): string {
  if (visibility === 'public') return icons.public;
  if (visibility === 'private') return icons.private;
  return icons.unknown;
}

// ─── Layout ──────────────────────────────────────────────────────────

export function header(text: string): void {
  console.log('');
  console.log(`  ${pc.bold(text)}`);
  console.log('');
}

export function subheader(text: string): void {
  console.log(`  ${pc.dim(text)}`);
}

export function divider(width = 60): void {
  console.log(`  ${pc.dim('─'.repeat(width))}`);
}

export function stat(label: string, value: string | number, color?: (s: string) => string): void {
  const val = String(value);
  console.log(`    ${pc.dim(label.padEnd(16))}${color ? color(val) : val}`);
}

export function row(cols: string[], widths: number[]): void {
  const formatted = cols.map((col, i) => col.padEnd(widths[i] || 0)).join('');
  console.log(`    ${formatted}`);
}

export function blank(): void {
  console.log('');
}

export { pc };
