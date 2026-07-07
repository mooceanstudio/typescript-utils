/**
 * A tiny, dependency-free schema validator with full static type inference.
 *
 * Schemas are composable: `object`, `array`, and `optional` combine smaller
 * schemas into larger ones, and the inferred TypeScript type of the validated
 * value is recovered with {@link Infer}.
 *
 * @example
 * ```ts
 * const User = object({
 *   id: number(),
 *   name: string({ minLength: 1 }),
 *   tags: array(string()),
 *   nickname: optional(string()),
 * });
 *
 * type User = Infer<typeof User>;
 * // { id: number; name: string; tags: string[]; nickname?: string }
 *
 * const parsed = User.validate(payload);
 * if (parsed.ok) use(parsed.value);
 * else console.error(parsed.error);
 * ```
 */
import type { Result } from '../result/result.js';
import { err, ok } from '../result/result.js';

/** A single validation failure, annotated with the path where it occurred. */
export interface ValidationIssue {
  /** Dotted/indexed path to the offending value, e.g. `user.tags[2]`. */
  readonly path: string;
  /** Human-readable description of what went wrong. */
  readonly message: string;
}

/** The outcome of validating a value against a schema. */
export type ValidationResult<T> = Result<T, ValidationIssue[]>;

/**
 * A schema that can validate an `unknown` input and, on success, narrow it to
 * type `T`.
 */
export interface Schema<T> {
  readonly validate: (input: unknown) => ValidationResult<T>;
}

/** Recover the validated TypeScript type produced by a {@link Schema}. */
export type Infer<S> = S extends Schema<infer T> ? T : never;

function issue(path: string, message: string): ValidationIssue {
  return { path, message };
}

function joinPath(base: string, segment: string): string {
  return base === '' ? segment : `${base}.${segment}`;
}

/**
 * Internal validator shape used by the combinators. It threads the current
 * `path` through so nested errors can report where they happened.
 */
interface InternalSchema<T> extends Schema<T> {
  readonly run: (input: unknown, path: string) => ValidationResult<T>;
}

function define<T>(
  run: (input: unknown, path: string) => ValidationResult<T>,
): InternalSchema<T> {
  return {
    run,
    validate: (input: unknown) => run(input, ''),
  };
}

/** Options accepted by {@link string}. */
export interface StringOptions {
  readonly minLength?: number;
  readonly maxLength?: number;
  readonly pattern?: RegExp;
}

/** Schema for `string` values with optional length and pattern constraints. */
export function string(options: StringOptions = {}): Schema<string> {
  return define<string>((input, path) => {
    if (typeof input !== 'string') {
      return err([issue(path, `expected string, received ${typeName(input)}`)]);
    }
    if (options.minLength !== undefined && input.length < options.minLength) {
      return err([
        issue(path, `expected length >= ${options.minLength}, got ${input.length}`),
      ]);
    }
    if (options.maxLength !== undefined && input.length > options.maxLength) {
      return err([
        issue(path, `expected length <= ${options.maxLength}, got ${input.length}`),
      ]);
    }
    if (options.pattern !== undefined && !options.pattern.test(input)) {
      return err([issue(path, `does not match pattern ${String(options.pattern)}`)]);
    }
    return ok(input);
  });
}

/** Options accepted by {@link number}. */
export interface NumberOptions {
  readonly min?: number;
  readonly max?: number;
  readonly integer?: boolean;
}

/** Schema for finite `number` values with optional range/integer constraints. */
export function number(options: NumberOptions = {}): Schema<number> {
  return define<number>((input, path) => {
    if (typeof input !== 'number' || Number.isNaN(input) || !Number.isFinite(input)) {
      return err([issue(path, `expected finite number, received ${typeName(input)}`)]);
    }
    if (options.integer === true && !Number.isInteger(input)) {
      return err([issue(path, `expected integer, got ${input}`)]);
    }
    if (options.min !== undefined && input < options.min) {
      return err([issue(path, `expected >= ${options.min}, got ${input}`)]);
    }
    if (options.max !== undefined && input > options.max) {
      return err([issue(path, `expected <= ${options.max}, got ${input}`)]);
    }
    return ok(input);
  });
}

/** Schema for `boolean` values. */
export function boolean(): Schema<boolean> {
  return define<boolean>((input, path) =>
    typeof input === 'boolean'
      ? ok(input)
      : err([issue(path, `expected boolean, received ${typeName(input)}`)]),
  );
}

/**
 * Schema for a fixed set of literal values (a union). The literal type is
 * preserved, so `literal('a', 'b')` produces `Schema<'a' | 'b'>`.
 */
export function literal<const T extends readonly (string | number | boolean)[]>(
  ...values: T
): Schema<T[number]> {
  const allowed = new Set<string | number | boolean>(values);
  return define<T[number]>((input, path) =>
    (typeof input === 'string' ||
      typeof input === 'number' ||
      typeof input === 'boolean') &&
    allowed.has(input)
      ? ok(input as T[number])
      : err([
          issue(
            path,
            `expected one of ${values.map((v) => JSON.stringify(v)).join(', ')}`,
          ),
        ]),
  );
}

/** Schema for arrays whose every element satisfies `element`. */
export function array<T>(element: Schema<T>): Schema<T[]> {
  const inner = element as InternalSchema<T>;
  return define<T[]>((input, path) => {
    if (!Array.isArray(input)) {
      return err([issue(path, `expected array, received ${typeName(input)}`)]);
    }
    const values: T[] = [];
    const issues: ValidationIssue[] = [];
    input.forEach((item: unknown, index) => {
      const result = inner.run(item, `${path}[${index}]`);
      if (result.ok) values.push(result.value);
      else issues.push(...result.error);
    });
    return issues.length > 0 ? err(issues) : ok(values);
  });
}

/** Marks a schema as optional inside an {@link object} definition. */
export interface OptionalSchema<T> extends Schema<T | undefined> {
  readonly __optional: true;
}

/**
 * Wrap a schema so a missing or `undefined` property is accepted. Only
 * meaningful as a value in an {@link object} shape.
 */
export function optional<T>(inner: Schema<T>): OptionalSchema<T> {
  const wrapped = inner as InternalSchema<T>;
  const schema = define<T | undefined>((input, path) =>
    input === undefined ? ok(undefined) : wrapped.run(input, path),
  );
  return { ...schema, __optional: true };
}

/** The property map accepted by {@link object}. */
export type ObjectShape = Record<string, Schema<unknown>>;

type OptionalKeys<S extends ObjectShape> = {
  [K in keyof S]: S[K] extends OptionalSchema<unknown> ? K : never;
}[keyof S];

type RequiredKeys<S extends ObjectShape> = Exclude<keyof S, OptionalKeys<S>>;

/**
 * Flatten an intersection of object types into a single, readable shape. The
 * trailing `& {}` is the canonical no-op that forces the compiler to eagerly
 * resolve the mapped type instead of displaying an intersection.
 */
// eslint-disable-next-line @typescript-eslint/ban-types
type Simplify<T> = { [K in keyof T]: T[K] } & {};

/**
 * Inferred object type: keys wrapped in {@link optional} become optional
 * properties, all others are required.
 */
export type InferObject<S extends ObjectShape> = Simplify<
  {
    [K in RequiredKeys<S>]: Infer<S[K]>;
  } & {
    [K in OptionalKeys<S>]?: Exclude<Infer<S[K]>, undefined>;
  }
>;

/**
 * Schema for a plain object with a fixed shape. Unknown extra keys are ignored.
 *
 * @example
 * ```ts
 * const Point = object({ x: number(), y: number() });
 * ```
 */
export function object<S extends ObjectShape>(
  shape: S,
): Schema<InferObject<S>> {
  const entries = Object.entries(shape) as [string, InternalSchema<unknown>][];
  return define<InferObject<S>>((input, path) => {
    if (input === null || typeof input !== 'object' || Array.isArray(input)) {
      return err([issue(path, `expected object, received ${typeName(input)}`)]);
    }
    const record = input as Record<string, unknown>;
    const output: Record<string, unknown> = {};
    const issues: ValidationIssue[] = [];
    for (const [key, schema] of entries) {
      const childPath = joinPath(path, key);
      const value = record[key];
      const result = schema.run(value, childPath);
      if (result.ok) {
        // Omit optional properties that resolved to `undefined` so the output
        // matches `exactOptionalPropertyTypes` semantics.
        if (!(value === undefined && result.value === undefined)) {
          output[key] = result.value;
        }
      } else {
        issues.push(...result.error);
      }
    }
    return issues.length > 0 ? err(issues) : ok(output as InferObject<S>);
  });
}

/**
 * A schema that accepts either of two schemas, trying `left` first. On failure
 * of both, the issues from the second attempt are reported.
 */
export function union<A, B>(left: Schema<A>, right: Schema<B>): Schema<A | B> {
  const l = left as InternalSchema<A>;
  const r = right as InternalSchema<B>;
  return define<A | B>((input, path) => {
    const first = l.run(input, path);
    if (first.ok) return first;
    return r.run(input, path);
  });
}

function typeName(value: unknown): string {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  return typeof value;
}
