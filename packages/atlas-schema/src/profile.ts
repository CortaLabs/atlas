import { z } from 'zod';

export const ProfileHighlightSchema = z.object({
  title: z.string(),
  description: z.string(),
});

export const ProfileHeroSchema = z.object({
  headline: z.string(),
  subline: z.string(),
});

export const AtlasProfileSchema = z.object({
  name: z.string(),
  handle: z.string().optional(),
  role: z.string(),
  org: z.string().optional(),
  bio: z.string(),
  philosophy: z.string().optional(),
  specialties: z.array(z.string()).default([]),
  highlights: z.array(ProfileHighlightSchema).default([]),
  links: z.object({
    github: z.string().optional(),
    linkedin: z.string().optional(),
    twitter: z.string().optional(),
    site: z.string().optional(),
  }).default({}),
  hero: ProfileHeroSchema.optional(),
});

export type AtlasProfile = z.infer<typeof AtlasProfileSchema>;
export type ProfileHighlight = z.infer<typeof ProfileHighlightSchema>;
export type ProfileHero = z.infer<typeof ProfileHeroSchema>;
