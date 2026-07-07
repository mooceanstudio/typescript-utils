/**
 * Array and object helpers with precise generic signatures. Every function is
 * pure — inputs are never mutated and new collections are returned.
 */

/** Any plain-object shape used by the object helpers. */
export type PlainObject = Record<string, unknown>;

/**
 * Group the items of an array by a key derived from each element.
 *
 * @example
 * ```ts
 * groupBy([6.1, 4.2, 6.3], Math.floor);
 * // { '6': [6.1, 6.3], '4': [4.2] }
 * ```
 */
export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  keyFn: (item: T, index: number) => K,
): Record<K, T[]> {
  const result = {} as Record<K, T[]>;
  items.forEach((item, index) => {
    const key = keyFn(item, index);
    (result[key] ??= []).push(item);
  });
  return result;
}

/**
 * Split an array into consecutive chunks of at most `size` elements.
 *
 * @throws {RangeError} if `size` is not a positive integer.
 * @example
 * ```ts
 * chunk([1, 2, 3, 4, 5], 2); // [[1, 2], [3, 4], [5]]
 * ```
 */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  if (!Number.isInteger(size) || size <= 0) {
    throw new RangeError(`chunk size must be a positive integer, got ${size}`);
  }
  const result: T[][] = [];
  for (let i = 0; i < items.length; i += size) {
    result.push(items.slice(i, i + size));
  }
  return result;
}

/**
 * Return a new array with duplicates removed, comparing elements by the value
 * produced by `keyFn`. The first occurrence of each key is kept.
 *
 * @example
 * ```ts
 * uniqBy([{ id: 1 }, { id: 2 }, { id: 1 }], (u) => u.id);
 * // [{ id: 1 }, { id: 2 }]
 * ```
 */
export function uniqBy<T, K>(items: readonly T[], keyFn: (item: T) => K): T[] {
  const seen = new Set<K>();
  const result: T[] = [];
  for (const item of items) {
    const key = keyFn(item);
    if (!seen.has(key)) {
      seen.add(key);
      result.push(item);
    }
  }
  return result;
}

/**
 * Remove duplicate primitive values, preserving order.
 */
export function uniq<T>(items: readonly T[]): T[] {
  return [...new Set(items)];
}

/**
 * Build an object from an array by projecting each element to a `[key, value]`
 * pair. Later entries overwrite earlier ones on key collision.
 */
export function keyBy<T, K extends PropertyKey>(
  items: readonly T[],
  keyFn: (item: T) => K,
): Record<K, T> {
  const result = {} as Record<K, T>;
  for (const item of items) {
    result[keyFn(item)] = item;
  }
  return result;
}

/**
 * Partition an array into `[matching, rest]` based on a predicate.
 */
export function partition<T>(
  items: readonly T[],
  predicate: (item: T, index: number) => boolean,
): [T[], T[]] {
  const matching: T[] = [];
  const rest: T[] = [];
  items.forEach((item, index) => {
    (predicate(item, index) ? matching : rest).push(item);
  });
  return [matching, rest];
}

/**
 * Return a new object containing only the requested keys.
 */
export function pick<T extends PlainObject, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Pick<T, K> {
  const result = {} as Pick<T, K>;
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(source, key)) {
      result[key] = source[key];
    }
  }
  return result;
}

/**
 * Return a new object with the requested keys removed.
 */
export function omit<T extends PlainObject, K extends keyof T>(
  source: T,
  keys: readonly K[],
): Omit<T, K> {
  const exclude = new Set<PropertyKey>(keys);
  const result = {} as Record<PropertyKey, unknown>;
  for (const key of Object.keys(source)) {
    if (!exclude.has(key)) {
      result[key] = source[key];
    }
  }
  return result as Omit<T, K>;
}

function isPlainObject(value: unknown): value is PlainObject {
  if (value === null || typeof value !== 'object') return false;
  if (Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/**
 * Recursively merge two plain objects, returning a new object. Nested plain
 * objects are merged key-by-key; every other value (including arrays) from the
 * source replaces the corresponding target value. Neither input is mutated.
 *
 * @example
 * ```ts
 * deepMerge(
 *   { a: 1, nested: { x: 1, y: 2 } },
 *   { nested: { y: 3, z: 4 } },
 * );
 * // { a: 1, nested: { x: 1, y: 3, z: 4 } }
 * ```
 */
export function deepMerge<T extends PlainObject, S extends PlainObject>(
  target: T,
  source: S,
): T & S {
  const output: PlainObject = { ...target };
  for (const key of Object.keys(source)) {
    const sourceValue = source[key];
    const targetValue = output[key];
    if (isPlainObject(sourceValue) && isPlainObject(targetValue)) {
      output[key] = deepMerge(targetValue, sourceValue);
    } else {
      output[key] = sourceValue;
    }
  }
  return output as T & S;
}
