# typescript-utils

[![TypeScript](https://img.shields.io/badge/TypeScript-5.5-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Node](https://img.shields.io/badge/Node-%3E%3D18-339933?logo=node.js&logoColor=white)](https://nodejs.org/)
[![Tests](https://img.shields.io/badge/tests-68%20passing-brightgreen)](#testing)
[![Coverage](https://img.shields.io/badge/coverage-99%25-brightgreen)](#testing)
[![Strict](https://img.shields.io/badge/tsconfig-strict-blue)](#type-safety)
[![License](https://img.shields.io/badge/license-MIT-black)](#license)

A small, **zero-dependency** utility library for TypeScript. It bundles the
helpers you reach for on every project — a `Result`/`Either` type, functional
array and object utilities, a fully-typed schema validator, and string and date
tools — behind precise generic signatures with **no `any` leakage**.

Everything ships as native ES modules with generated `.d.ts` declarations and
per-module subpath exports, so you only pull in what you use.

```ts
import { ok, err, groupBy, deepMerge } from '@mooceanstudio/typescript-utils';
import { object, string, number, type Infer } from '@mooceanstudio/typescript-utils/validation';
```

---

## Features

- **Result / Either** — `ok`, `err`, `map`, `mapErr`, `andThen`, `match`,
  `unwrapOr`, `fromThrowable`, `fromPromise`, `all`. Explicit, exception-free
  error handling with exhaustive narrowing.
- **Collections** — `groupBy`, `chunk`, `uniq`, `uniqBy`, `keyBy`, `partition`,
  `pick`, `omit`, and a safe recursive `deepMerge`. All pure; inputs are never
  mutated.
- **Validation** — a composable schema builder (`object`, `array`, `string`,
  `number`, `boolean`, `literal`, `union`, `optional`) with **static type
  inference** via `Infer<typeof Schema>` and path-annotated error reporting.
- **Strings** — `slugify`, `truncate`, `template` (safe `{{ mustache }}`
  interpolation), plus `camelCase`, `kebabCase`, `snakeCase`, and `capitalize`.
- **Dates** — `addDuration`, `diff`, `startOfDay`, `endOfDay`, `isSameDay`,
  `isBefore`, `isAfter`, `clampDate`, `formatISODate`, `parseISODate`, and a
  human-friendly `relativeTime`.

## Type safety

The library is compiled with the strictest sensible `tsconfig`, including
`noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noImplicitOverride`,
and `useUnknownInCatchVariables`. ESLint additionally forbids `any`,
non-null assertions, and untyped module boundaries — so the types you see are
the types you get.

```ts
import { object, string, number, array, optional, type Infer } from
  '@mooceanstudio/typescript-utils/validation';

const User = object({
  id: number({ integer: true }),
  name: string({ minLength: 1 }),
  tags: array(string()),
  nickname: optional(string()),
});

type User = Infer<typeof User>;
// { id: number; name: string; tags: string[]; nickname?: string }

const parsed = User.validate(payload);
if (parsed.ok) {
  parsed.value; // fully typed as User
} else {
  parsed.error; // [{ path: 'id', message: '...' }, ...]
}
```

## Tech stack

| Concern      | Choice                                  |
| ------------ | --------------------------------------- |
| Language     | TypeScript 5.5 (strict, ESM output)     |
| Build        | `tsc` → `dist/` with `.d.ts` + subpaths |
| Testing      | Vitest + V8 coverage                    |
| Linting      | ESLint + `@typescript-eslint` (typed)   |
| Runtime deps | none                                    |

## Installation

```bash
npm install @mooceanstudio/typescript-utils
```

Requires Node.js **18 or newer**. The package is ESM-only.

## Usage

Import from the root for everything, or from a subpath to keep imports tidy:

```ts
// Root
import { ok, slugify, addDuration } from '@mooceanstudio/typescript-utils';

// Per-module subpaths
import { groupBy } from '@mooceanstudio/typescript-utils/collections';
import { object, string } from '@mooceanstudio/typescript-utils/validation';
import { relativeTime } from '@mooceanstudio/typescript-utils/dates';
```

### Result — railway-oriented error handling

```ts
import { ok, err, andThen, match, type Result } from
  '@mooceanstudio/typescript-utils';

function parseAge(input: string): Result<number, string> {
  const n = Number(input);
  return Number.isInteger(n) && n >= 0 ? ok(n) : err('invalid age');
}

const message = match(
  andThen(parseAge('40'), (age) => (age >= 18 ? ok(age) : err('too young'))),
  { ok: (age) => `Welcome, ${age}`, err: (reason) => `Rejected: ${reason}` },
);
```

### Collections

```ts
import { groupBy, chunk, uniqBy, deepMerge } from
  '@mooceanstudio/typescript-utils/collections';

groupBy([6.1, 4.2, 6.3], Math.floor);      // { 6: [6.1, 6.3], 4: [4.2] }
chunk([1, 2, 3, 4, 5], 2);                  // [[1, 2], [3, 4], [5]]
uniqBy([{ id: 1 }, { id: 1 }], (u) => u.id); // [{ id: 1 }]
deepMerge({ a: { x: 1 } }, { a: { y: 2 } }); // { a: { x: 1, y: 2 } }
```

### Strings & dates

```ts
import { slugify, truncate, template } from
  '@mooceanstudio/typescript-utils/strings';
import { relativeTime, addDuration } from
  '@mooceanstudio/typescript-utils/dates';

slugify('  Héllo, World! ');                       // 'hello-world'
truncate('The quick brown fox', 9);                // 'The quic…'
template('Hi {{ name }}', { name: 'Sam' });        // 'Hi Sam'
relativeTime(addDuration(new Date(), -3, 'hour')); // '3 hours ago'
```

## Scripts

| Script                  | What it does                                  |
| ----------------------- | --------------------------------------------- |
| `npm run build`         | Compile `src/` to `dist/` with declarations   |
| `npm run typecheck`     | Type-check the whole project (no emit)        |
| `npm run lint`          | Lint `src/` and `test/` with ESLint           |
| `npm test`              | Run the Vitest suite once                     |
| `npm run test:watch`    | Run Vitest in watch mode                      |
| `npm run test:coverage` | Run tests and print a coverage report         |
| `npm run clean`         | Remove `dist/` and `coverage/`                |

## Testing

```bash
npm install
npm run typecheck   # strict type-checking passes
npm run lint        # ESLint passes with no warnings
npm test            # 68 tests across 5 modules, all green
npm run test:coverage
npm run build       # emits dist/
```

The suite covers success and failure paths, edge cases (empty inputs, invalid
sizes, boundary lengths), immutability guarantees, and — via Vitest's
`expectTypeOf` — the correctness of the inferred types. Coverage sits at
~99% of lines with enforced thresholds in `vitest.config.ts`.

## Project structure

```
typescript-utils/
├── src/
│   ├── result/         # Result/Either type and combinators
│   ├── collections/    # array & object helpers
│   ├── validation/     # composable schema validator
│   ├── strings/        # slugify, truncate, template, case helpers
│   ├── dates/          # duration math, comparisons, formatting
│   └── index.ts        # root barrel re-exporting every module
├── test/               # Vitest suites (one per module)
├── dist/               # build output (generated, git-ignored)
├── tsconfig.json       # strict config for typecheck + tests
├── tsconfig.build.json # emit config (src → dist)
├── vitest.config.ts    # test + coverage configuration
├── .eslintrc.cjs       # typed ESLint ruleset
├── package.json        # exports map, types, scripts
├── LICENSE
└── README.md
```

## License

Released under the [MIT License](LICENSE). Copyright (c) 2026 mooceanstudio.
