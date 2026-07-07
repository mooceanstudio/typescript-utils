/**
 * A `Result<T, E>` is a discriminated union representing either a successful
 * value (`Ok`) or a failure (`Err`). It is a lightweight, dependency-free
 * alternative to throwing exceptions that keeps error handling explicit and
 * fully type-checked.
 *
 * @example
 * ```ts
 * function parseAge(input: string): Result<number, string> {
 *   const n = Number(input);
 *   if (!Number.isInteger(n) || n < 0) return err('not a valid age');
 *   return ok(n);
 * }
 *
 * const r = parseAge('42');
 * if (isOk(r)) console.log(r.value); // 42
 * ```
 */

/** The success branch of a {@link Result}. */
export interface Ok<T> {
  readonly ok: true;
  readonly value: T;
}

/** The failure branch of a {@link Result}. */
export interface Err<E> {
  readonly ok: false;
  readonly error: E;
}

/** A value that is either an {@link Ok} or an {@link Err}. */
export type Result<T, E> = Ok<T> | Err<E>;

/** Construct a successful {@link Result}. */
export function ok<T>(value: T): Ok<T> {
  return { ok: true, value };
}

/** Construct a failed {@link Result}. */
export function err<E>(error: E): Err<E> {
  return { ok: false, error };
}

/** Type guard narrowing a {@link Result} to its {@link Ok} branch. */
export function isOk<T, E>(result: Result<T, E>): result is Ok<T> {
  return result.ok;
}

/** Type guard narrowing a {@link Result} to its {@link Err} branch. */
export function isErr<T, E>(result: Result<T, E>): result is Err<E> {
  return !result.ok;
}

/**
 * Transform the success value while leaving an error untouched.
 */
export function map<T, E, U>(
  result: Result<T, E>,
  fn: (value: T) => U,
): Result<U, E> {
  return result.ok ? ok(fn(result.value)) : result;
}

/**
 * Transform the error while leaving a success value untouched.
 */
export function mapErr<T, E, F>(
  result: Result<T, E>,
  fn: (error: E) => F,
): Result<T, F> {
  return result.ok ? result : err(fn(result.error));
}

/**
 * Chain a fallible computation. The function is only invoked on success and
 * may itself produce an error, enabling railway-oriented pipelines.
 */
export function andThen<T, E, U, F>(
  result: Result<T, E>,
  fn: (value: T) => Result<U, E | F>,
): Result<U, E | F> {
  return result.ok ? fn(result.value) : result;
}

/**
 * Return the success value or a fallback if the result is an error.
 */
export function unwrapOr<T, E>(result: Result<T, E>, fallback: T): T {
  return result.ok ? result.value : fallback;
}

/**
 * Return the success value or compute a fallback from the error.
 */
export function unwrapOrElse<T, E>(
  result: Result<T, E>,
  fn: (error: E) => T,
): T {
  return result.ok ? result.value : fn(result.error);
}

/**
 * Collapse a {@link Result} into a single value by handling both branches.
 */
export function match<T, E, U>(
  result: Result<T, E>,
  handlers: { ok: (value: T) => U; err: (error: E) => U },
): U {
  return result.ok ? handlers.ok(result.value) : handlers.err(result.error);
}

/**
 * Run a throwing function and capture the outcome as a {@link Result}.
 * The thrown value (typed as `unknown`) is passed through `onError` so callers
 * decide how to normalise it.
 *
 * @example
 * ```ts
 * const parsed = fromThrowable(
 *   () => JSON.parse(raw) as unknown,
 *   (e) => (e instanceof Error ? e.message : 'parse failed'),
 * );
 * ```
 */
export function fromThrowable<T, E>(
  fn: () => T,
  onError: (error: unknown) => E,
): Result<T, E> {
  try {
    return ok(fn());
  } catch (error: unknown) {
    return err(onError(error));
  }
}

/**
 * Async counterpart of {@link fromThrowable}. Awaits the promise and captures
 * rejection as an {@link Err}.
 */
export async function fromPromise<T, E>(
  promise: Promise<T>,
  onError: (error: unknown) => E,
): Promise<Result<T, E>> {
  try {
    return ok(await promise);
  } catch (error: unknown) {
    return err(onError(error));
  }
}

/**
 * Combine an array of results into a single result. Returns the first error
 * encountered, or an `Ok` holding every value in order.
 *
 * @example
 * ```ts
 * all([ok(1), ok(2), ok(3)]);      // ok([1, 2, 3])
 * all([ok(1), err('bad'), ok(3)]); // err('bad')
 * ```
 */
export function all<T, E>(results: ReadonlyArray<Result<T, E>>): Result<T[], E> {
  const values: T[] = [];
  for (const result of results) {
    if (!result.ok) return result;
    values.push(result.value);
  }
  return ok(values);
}
