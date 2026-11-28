import type { ComputedRef, MaybeRef, MaybeRefOrGetter } from 'vue'

/**
 * How a state reads right after a write. `'optimistic'` reads the written value back at once,
 * and `'source'` reads the source every time.
 *
 * @category Types
 */
export type StateMode = 'optimistic' | 'source'

/**
 * The interface an app augments to change the types usewagen resolves. Its `missing` key is the
 * type of the missing value, and has to match the `missing` given to {@link createWagen}.
 *
 * @category Types
 */
export interface Register {}

type Registered<K extends string, TFallback> = K extends keyof Register ? Register[K] : TFallback

/**
 * The type of the missing value, which is what {@link Register} names, or `null`.
 *
 * @category Types
 */
export type Missing = Registered<'missing', null>

export type MaybeRefOrComputed<T> = MaybeRef<T> | ComputedRef<T>

export type ReactiveFields<T, TRaw extends keyof T = never> = {
  [K in keyof T]: K extends TRaw
    ? T[K]
    : K extends 'parser'
      ? MaybeRefOrComputed<T[K]>
      : MaybeRefOrGetter<T[K]>
}

export type ReactiveOptions<T, TRaw extends keyof T = never> = MaybeRefOrGetter<
  ReactiveFields<T, TRaw>
>
