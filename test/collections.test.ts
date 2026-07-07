import { describe, expect, it } from 'vitest';
import {
  chunk,
  deepMerge,
  groupBy,
  keyBy,
  omit,
  partition,
  pick,
  uniq,
  uniqBy,
} from '../src/collections/collections.js';

describe('groupBy', () => {
  it('groups by a derived key', () => {
    expect(groupBy([6.1, 4.2, 6.3], Math.floor)).toEqual({
      6: [6.1, 6.3],
      4: [4.2],
    });
  });

  it('passes the index to the key function', () => {
    const result = groupBy(['a', 'b', 'c', 'd'], (_item, i) => (i % 2 === 0 ? 'even' : 'odd'));
    expect(result).toEqual({ even: ['a', 'c'], odd: ['b', 'd'] });
  });
});

describe('chunk', () => {
  it('splits into fixed-size chunks with a remainder', () => {
    expect(chunk([1, 2, 3, 4, 5], 2)).toEqual([[1, 2], [3, 4], [5]]);
  });

  it('returns an empty array for empty input', () => {
    expect(chunk([], 3)).toEqual([]);
  });

  it('rejects non-positive or non-integer sizes', () => {
    expect(() => chunk([1], 0)).toThrow(RangeError);
    expect(() => chunk([1], -1)).toThrow(RangeError);
    expect(() => chunk([1], 1.5)).toThrow(RangeError);
  });
});

describe('uniq / uniqBy', () => {
  it('removes primitive duplicates preserving order', () => {
    expect(uniq([3, 1, 3, 2, 1])).toEqual([3, 1, 2]);
  });

  it('removes duplicates by key, keeping first occurrence', () => {
    const input = [
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
      { id: 1, name: 'c' },
    ];
    expect(uniqBy(input, (u) => u.id)).toEqual([
      { id: 1, name: 'a' },
      { id: 2, name: 'b' },
    ]);
  });
});

describe('keyBy', () => {
  it('indexes items by key, last write wins', () => {
    const items = [
      { id: 'x', v: 1 },
      { id: 'y', v: 2 },
      { id: 'x', v: 3 },
    ];
    expect(keyBy(items, (i) => i.id)).toEqual({
      x: { id: 'x', v: 3 },
      y: { id: 'y', v: 2 },
    });
  });
});

describe('partition', () => {
  it('splits into matching and rest', () => {
    const [evens, odds] = partition([1, 2, 3, 4], (n) => n % 2 === 0);
    expect(evens).toEqual([2, 4]);
    expect(odds).toEqual([1, 3]);
  });
});

describe('pick / omit', () => {
  const source = { a: 1, b: 2, c: 3 };

  it('picks only the requested keys', () => {
    expect(pick(source, ['a', 'c'])).toEqual({ a: 1, c: 3 });
  });

  it('ignores keys not present on the source', () => {
    expect(pick({ a: 1 } as { a: number; b?: number }, ['a', 'b'])).toEqual({ a: 1 });
  });

  it('omits the requested keys', () => {
    expect(omit(source, ['b'])).toEqual({ a: 1, c: 3 });
  });

  it('does not mutate the source', () => {
    pick(source, ['a']);
    omit(source, ['a']);
    expect(source).toEqual({ a: 1, b: 2, c: 3 });
  });
});

describe('deepMerge', () => {
  it('recursively merges nested plain objects', () => {
    const merged = deepMerge(
      { a: 1, nested: { x: 1, y: 2 } },
      { nested: { y: 3, z: 4 } },
    );
    expect(merged).toEqual({ a: 1, nested: { x: 1, y: 3, z: 4 } });
  });

  it('replaces arrays rather than merging them', () => {
    expect(deepMerge({ list: [1, 2] }, { list: [3] })).toEqual({ list: [3] });
  });

  it('does not mutate either input', () => {
    const target = { nested: { x: 1 } };
    const source = { nested: { y: 2 } };
    deepMerge(target, source);
    expect(target).toEqual({ nested: { x: 1 } });
    expect(source).toEqual({ nested: { y: 2 } });
  });

  it('overwrites a primitive target with a source object', () => {
    expect(deepMerge({ a: 1 }, { a: { deep: true } })).toEqual({ a: { deep: true } });
  });

  it('overwrites an object target with a source primitive', () => {
    expect(deepMerge({ a: { deep: true } }, { a: 5 })).toEqual({ a: 5 });
  });
});
