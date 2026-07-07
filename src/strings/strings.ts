/**
 * String helpers: slugs, truncation, case conversion, and safe interpolation.
 */

/** Options accepted by {@link slugify}. */
export interface SlugifyOptions {
  /** Character inserted between words. Defaults to `'-'`. */
  readonly separator?: string;
  /** Lowercase the output. Defaults to `true`. */
  readonly lowercase?: boolean;
}

/**
 * Convert an arbitrary string into a URL-friendly slug. Diacritics are
 * stripped, non-alphanumeric runs collapse to the separator, and leading or
 * trailing separators are removed.
 *
 * @example
 * ```ts
 * slugify('  Héllo, World! ');           // 'hello-world'
 * slugify('Foo_Bar Baz', { separator: '_' }); // 'foo_bar_baz'
 * ```
 */
export function slugify(input: string, options: SlugifyOptions = {}): string {
  const separator = options.separator ?? '-';
  const lowercase = options.lowercase ?? true;
  const normalized = input
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-zA-Z0-9]+/g, separator);
  const trimmed = trimChar(normalized, separator);
  return lowercase ? trimmed.toLowerCase() : trimmed;
}

function trimChar(value: string, ch: string): string {
  if (ch === '') return value;
  let start = 0;
  let end = value.length;
  while (start < end && value.startsWith(ch, start)) start += ch.length;
  while (end > start && value.endsWith(ch, end)) end -= ch.length;
  return value.slice(start, end);
}

/** Options accepted by {@link truncate}. */
export interface TruncateOptions {
  /** Suffix appended when truncation occurs. Defaults to `'…'`. */
  readonly ellipsis?: string;
}

/**
 * Truncate a string to at most `maxLength` characters (including the ellipsis).
 * If the string already fits, it is returned unchanged.
 *
 * @throws {RangeError} if `maxLength` is negative or not an integer.
 * @example
 * ```ts
 * truncate('The quick brown fox', 9);            // 'The quic…'
 * truncate('hello', 10);                          // 'hello'
 * truncate('hello world', 8, { ellipsis: '...' }); // 'hello...'
 * ```
 */
export function truncate(
  input: string,
  maxLength: number,
  options: TruncateOptions = {},
): string {
  if (!Number.isInteger(maxLength) || maxLength < 0) {
    throw new RangeError(`maxLength must be a non-negative integer, got ${maxLength}`);
  }
  if (input.length <= maxLength) return input;
  const ellipsis = options.ellipsis ?? '…';
  if (ellipsis.length >= maxLength) return ellipsis.slice(0, maxLength);
  return input.slice(0, maxLength - ellipsis.length) + ellipsis;
}

/** Uppercase the first character of a string. */
export function capitalize(input: string): string {
  return input.length === 0 ? input : input.charAt(0).toUpperCase() + input.slice(1);
}

/** Split a string into its constituent words, handling camelCase and delimiters. */
function words(input: string): string[] {
  return (
    input
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .split(/[^a-zA-Z0-9]+/)
      .filter((word) => word.length > 0)
  );
}

/**
 * Convert a string to `camelCase`.
 *
 * @example `camelCase('foo-bar baz') // 'fooBarBaz'`
 */
export function camelCase(input: string): string {
  const parts = words(input);
  return parts
    .map((word, index) =>
      index === 0
        ? word.toLowerCase()
        : capitalize(word.toLowerCase()),
    )
    .join('');
}

/**
 * Convert a string to `kebab-case`.
 *
 * @example `kebabCase('fooBar Baz') // 'foo-bar-baz'`
 */
export function kebabCase(input: string): string {
  return words(input)
    .map((word) => word.toLowerCase())
    .join('-');
}

/**
 * Convert a string to `snake_case`.
 *
 * @example `snakeCase('fooBar Baz') // 'foo_bar_baz'`
 */
export function snakeCase(input: string): string {
  return words(input)
    .map((word) => word.toLowerCase())
    .join('_');
}

/** Options accepted by {@link template}. */
export interface TemplateOptions {
  /** Value substituted for a missing key. Defaults to throwing. */
  readonly fallback?: string;
}

/**
 * Interpolate `{{ key }}` placeholders in a template using the provided values.
 * Whitespace inside the braces is ignored. Values are coerced to strings.
 *
 * By default an unknown key throws; supply `fallback` to substitute instead.
 *
 * @throws {Error} if a placeholder key is absent and no `fallback` is given.
 * @example
 * ```ts
 * template('Hi {{ name }}, you have {{ count }} messages', {
 *   name: 'Sam',
 *   count: 3,
 * });
 * // 'Hi Sam, you have 3 messages'
 * ```
 */
export function template(
  input: string,
  values: Record<string, string | number | boolean>,
  options: TemplateOptions = {},
): string {
  return input.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (_match, rawKey: string) => {
    const key = rawKey;
    if (Object.prototype.hasOwnProperty.call(values, key)) {
      return String(values[key]);
    }
    if (options.fallback !== undefined) return options.fallback;
    throw new Error(`missing template value for "${key}"`);
  });
}
