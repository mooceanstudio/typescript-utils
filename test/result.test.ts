import { describe, expect, it } from 'vitest';
import {
  all,
  andThen,
  err,
  fromPromise,
  fromThrowable,
  isErr,
  isOk,
  map,
  mapErr,
  match,
  ok,
  unwrapOr,
  unwrapOrElse,
  type Result,
} from '../src/result/result.js';

function parseAge(input: string): Result<number, string> {
  const n = Number(input);
  if (!Number.isInteger(n) || n < 0) return err('invalid age');
  return ok(n);
}

describe('result', () => {
  it('constructs and narrows ok/err', () => {
    const good = ok(1);
    const bad = err('boom');
    expect(isOk(good)).toBe(true);
    expect(isErr(good)).toBe(false);
    expect(isOk(bad)).toBe(false);
    expect(isErr(bad)).toBe(true);
    if (isOk(good)) expect(good.value).toBe(1);
    if (isErr(bad)) expect(bad.error).toBe('boom');
  });

  it('maps over the success branch only', () => {
    expect(map(ok(2), (x) => x * 3)).toEqual(ok(6));
    expect(map(err<string>('e'), (x: number) => x * 3)).toEqual(err('e'));
  });

  it('maps over the error branch only', () => {
    expect(mapErr(err('e'), (e) => `${e}!`)).toEqual(err('e!'));
    expect(mapErr(ok(2), (e: string) => `${e}!`)).toEqual(ok(2));
  });

  it('chains with andThen', () => {
    const parsed = andThen(parseAge('40'), (n) =>
      n >= 18 ? ok(n) : err('too young'),
    );
    expect(parsed).toEqual(ok(40));
    expect(andThen(parseAge('x'), (n) => ok(n))).toEqual(err('invalid age'));
    expect(andThen(parseAge('5'), (n) => (n >= 18 ? ok(n) : err('too young')))).toEqual(
      err('too young'),
    );
  });

  it('unwraps with fallbacks', () => {
    expect(unwrapOr(ok(3), 0)).toBe(3);
    expect(unwrapOr(err('e'), 0)).toBe(0);
    expect(unwrapOrElse(ok(3), () => 0)).toBe(3);
    expect(unwrapOrElse(err('boom'), (e) => e.length)).toBe(4);
  });

  it('matches both branches', () => {
    const render = (r: Result<number, string>): string =>
      match(r, { ok: (v) => `ok:${v}`, err: (e) => `err:${e}` });
    expect(render(ok(9))).toBe('ok:9');
    expect(render(err('nope'))).toBe('err:nope');
  });

  it('captures thrown errors with fromThrowable', () => {
    const good = fromThrowable(
      () => JSON.parse('{"a":1}') as unknown,
      () => 'bad json',
    );
    expect(good).toEqual(ok({ a: 1 }));
    const bad = fromThrowable(
      () => JSON.parse('{oops') as unknown,
      (e) => (e instanceof Error ? 'bad json' : 'unknown'),
    );
    expect(bad).toEqual(err('bad json'));
  });

  it('captures rejected promises with fromPromise', async () => {
    const good = await fromPromise(Promise.resolve(5), () => 'e');
    expect(good).toEqual(ok(5));
    const bad = await fromPromise(Promise.reject(new Error('x')), (e) =>
      e instanceof Error ? e.message : 'unknown',
    );
    expect(bad).toEqual(err('x'));
  });

  it('combines many results with all', () => {
    expect(all([ok(1), ok(2), ok(3)])).toEqual(ok([1, 2, 3]));
    expect(all([ok(1), err('bad'), ok(3)])).toEqual(err('bad'));
    expect(all([])).toEqual(ok([]));
  });
});
