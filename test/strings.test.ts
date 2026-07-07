import { describe, expect, it } from 'vitest';
import {
  camelCase,
  capitalize,
  kebabCase,
  slugify,
  snakeCase,
  template,
  truncate,
} from '../src/strings/strings.js';

describe('slugify', () => {
  it('produces url-friendly slugs', () => {
    expect(slugify('  Héllo, World! ')).toBe('hello-world');
    expect(slugify('Foo & Bar')).toBe('foo-bar');
  });

  it('honours a custom separator and casing', () => {
    expect(slugify('Foo Bar Baz', { separator: '_' })).toBe('foo_bar_baz');
    expect(slugify('Foo Bar', { lowercase: false })).toBe('Foo-Bar');
  });

  it('handles empty and symbol-only input', () => {
    expect(slugify('')).toBe('');
    expect(slugify('!!!')).toBe('');
  });
});

describe('truncate', () => {
  it('shortens strings longer than the limit', () => {
    expect(truncate('The quick brown fox', 9)).toBe('The quic…');
  });

  it('leaves short strings untouched', () => {
    expect(truncate('hello', 10)).toBe('hello');
    expect(truncate('hello', 5)).toBe('hello');
  });

  it('supports a custom ellipsis', () => {
    expect(truncate('hello world', 8, { ellipsis: '...' })).toBe('hello...');
  });

  it('degrades gracefully when the ellipsis is longer than the limit', () => {
    expect(truncate('hello', 2, { ellipsis: '...' })).toBe('..');
  });

  it('rejects invalid limits', () => {
    expect(() => truncate('x', -1)).toThrow(RangeError);
    expect(() => truncate('x', 1.5)).toThrow(RangeError);
  });
});

describe('case helpers', () => {
  it('capitalizes', () => {
    expect(capitalize('hello')).toBe('Hello');
    expect(capitalize('')).toBe('');
  });

  it('camelCases mixed input', () => {
    expect(camelCase('foo-bar baz')).toBe('fooBarBaz');
    expect(camelCase('FooBar')).toBe('fooBar');
    expect(camelCase('HTTPServer')).toBe('httpServer');
  });

  it('kebabCases mixed input', () => {
    expect(kebabCase('fooBar Baz')).toBe('foo-bar-baz');
    expect(kebabCase('foo_bar')).toBe('foo-bar');
  });

  it('snakeCases mixed input', () => {
    expect(snakeCase('fooBar Baz')).toBe('foo_bar_baz');
  });
});

describe('template', () => {
  it('interpolates placeholders ignoring inner whitespace', () => {
    expect(
      template('Hi {{ name }}, you have {{count}} messages', {
        name: 'Sam',
        count: 3,
      }),
    ).toBe('Hi Sam, you have 3 messages');
  });

  it('throws on a missing key by default', () => {
    expect(() => template('{{ missing }}', {})).toThrow(/missing template value/);
  });

  it('substitutes a fallback when provided', () => {
    expect(template('{{ a }}-{{ b }}', { a: 'x' }, { fallback: '?' })).toBe('x-?');
  });

  it('coerces boolean and number values', () => {
    expect(template('{{ flag }}:{{ n }}', { flag: true, n: 0 })).toBe('true:0');
  });
});
