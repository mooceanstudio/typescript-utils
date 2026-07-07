import { describe, expect, expectTypeOf, it } from 'vitest';
import {
  array,
  boolean,
  literal,
  number,
  object,
  optional,
  string,
  union,
  type Infer,
} from '../src/validation/schema.js';

describe('primitive schemas', () => {
  it('validates strings with constraints', () => {
    expect(string().validate('hi')).toEqual({ ok: true, value: 'hi' });
    expect(string({ minLength: 2 }).validate('a').ok).toBe(false);
    expect(string({ maxLength: 2 }).validate('abc').ok).toBe(false);
    expect(string({ pattern: /^\d+$/ }).validate('12a').ok).toBe(false);
    expect(string().validate(42).ok).toBe(false);
  });

  it('validates numbers with constraints', () => {
    expect(number().validate(3.14)).toEqual({ ok: true, value: 3.14 });
    expect(number({ integer: true }).validate(3.14).ok).toBe(false);
    expect(number({ min: 0 }).validate(-1).ok).toBe(false);
    expect(number({ max: 10 }).validate(11).ok).toBe(false);
    expect(number().validate(Number.NaN).ok).toBe(false);
    expect(number().validate(Infinity).ok).toBe(false);
    expect(number().validate('3').ok).toBe(false);
  });

  it('validates booleans', () => {
    expect(boolean().validate(true)).toEqual({ ok: true, value: true });
    expect(boolean().validate('true').ok).toBe(false);
  });

  it('validates literals as a union', () => {
    const role = literal('admin', 'user');
    expect(role.validate('admin')).toEqual({ ok: true, value: 'admin' });
    expect(role.validate('guest').ok).toBe(false);
    expectTypeOf<Infer<typeof role>>().toEqualTypeOf<'admin' | 'user'>();
  });
});

describe('array schema', () => {
  it('validates every element and aggregates issues with paths', () => {
    const schema = array(number());
    expect(schema.validate([1, 2, 3])).toEqual({ ok: true, value: [1, 2, 3] });
    const bad = schema.validate([1, 'x', 3]);
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.error[0]?.path).toBe('[1]');
    }
  });

  it('rejects non-arrays', () => {
    expect(array(number()).validate('nope').ok).toBe(false);
  });
});

describe('object schema', () => {
  const User = object({
    id: number({ integer: true }),
    name: string({ minLength: 1 }),
    tags: array(string()),
    nickname: optional(string()),
  });

  it('infers the correct static type', () => {
    type User = Infer<typeof User>;
    expectTypeOf<User>().toEqualTypeOf<{
      id: number;
      name: string;
      tags: string[];
      nickname?: string;
    }>();
  });

  it('validates a well-formed object', () => {
    const input = { id: 1, name: 'Sam', tags: ['a', 'b'] };
    const result = User.validate(input);
    expect(result).toEqual({ ok: true, value: input });
  });

  it('accepts a present optional field', () => {
    const result = User.validate({ id: 1, name: 'Sam', tags: [], nickname: 'S' });
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value.nickname).toBe('S');
  });

  it('rejects an invalid optional field', () => {
    const result = User.validate({ id: 1, name: 'Sam', tags: [], nickname: 5 });
    expect(result.ok).toBe(false);
  });

  it('aggregates nested issues with dotted paths', () => {
    const result = User.validate({ id: 1.5, name: '', tags: [1] });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      const paths = result.error.map((e) => e.path).sort();
      expect(paths).toEqual(['id', 'name', 'tags[0]']);
    }
  });

  it('rejects non-object inputs', () => {
    expect(User.validate(null).ok).toBe(false);
    expect(User.validate([]).ok).toBe(false);
    expect(User.validate('x').ok).toBe(false);
  });
});

describe('union schema', () => {
  const idSchema = union(string(), number());
  it('accepts either branch', () => {
    expect(idSchema.validate('abc').ok).toBe(true);
    expect(idSchema.validate(123).ok).toBe(true);
    expect(idSchema.validate(true).ok).toBe(false);
  });
});
