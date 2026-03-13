export { discoverRepos, type DiscoveredRepo, type GitVisibility, type GitMeta } from './discover.js';
export { extractExplicitConfig, type ExtractionResult } from './extract.js';
export { inferProjectMetadata, type InferenceResult, type Confidence } from './infer.js';
export { mergeProjectConfig, type MergedProject } from './merge.js';
export { validateProjects, type ValidationResult } from './validate.js';
export { scan, type ScanResult } from './pipeline.js';
