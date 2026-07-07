/**
 * `@mooceanstudio/typescript-utils`
 *
 * A typed, dependency-free utility library. Import everything from the root or
 * cherry-pick a single module via its subpath export:
 *
 * ```ts
 * import { ok, groupBy, slugify } from '@mooceanstudio/typescript-utils';
 * import { object, string } from '@mooceanstudio/typescript-utils/validation';
 * ```
 */
export * from './result/index.js';
export * from './collections/index.js';
export * from './validation/index.js';
export * from './strings/index.js';
export * from './dates/index.js';
