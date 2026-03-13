import { AtlasProjectConfigSchema } from '@atlas/schema';
import type { MergedProject } from './merge.js';

// ZodError comes through @atlas/schema's zod dependency
interface ZodIssue { path: (string | number)[]; message: string; }
interface ZodError { issues: ZodIssue[]; }

export interface ValidationResult {
  valid: MergedProject[];
  invalid: Array<{ project: MergedProject; errors: ZodError }>;
}

export function validateProjects(projects: MergedProject[]): ValidationResult {
  const valid: MergedProject[] = [];
  const invalid: ValidationResult['invalid'] = [];

  for (const project of projects) {
    // Skip private projects
    if (project.config.private) continue;

    const result = AtlasProjectConfigSchema.safeParse(project.config);

    if (result.success) {
      // Replace config with the parsed (defaults-applied) version
      project.config = result.data;
      valid.push(project);
    } else {
      invalid.push({ project, errors: result.error });
    }
  }

  return { valid, invalid };
}
