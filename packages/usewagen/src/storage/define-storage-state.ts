import type { Missing, StateMode } from '../types'
import type { InferInputValue, InferInputWritable, ParserInput, WithParser } from '../parser/types'
import type { StorageInstance, Unsubscribe } from './create-storage'

import { resolveMissing } from '../options'
import { resolveParser } from '../parser/resolve'
import { parseValue, serializeValue } from '../parser/utils'
import { getActiveWagen } from '../wagen'

/**
 * Where a storage state lives, as the local or the session instance of the app, or an instance of
 * its own.
 *
 * @category Storage State
 */
export type StorageSource = StorageInstance | 'local' | 'session'

/**
 * The options of {@link defineStorageState} and {@link useStorage}. The defaults of `storage` and
 * `mode`, and the prefix in front of `key`, come from the storage options of the instance.
 *
 * @category Storage State
 */
export interface StorageStateOptions {
  /** The entry to read and write, without the prefix. */
  key: string
  /** Where the value lives. @defaultValue the default storage of the instance, `'local'` unless configured */
  storage?: StorageSource
  /** Turns the stored string into a value and determines the type of the ref. @defaultValue `parseAsString` */
  parser?: ParserInput
  /**
   * What the state reads without a value or a default, and what removes the entry when written. A
   * key set to `undefined` means `undefined`, and a key left out takes the one of the instance.
   *
   * @defaultValue the `missing` of the instance
   */
  missing?: unknown
  /** Removes the entry instead of writing a value equal to the parser default. @defaultValue `true` */
  clearOnDefault?: boolean
  /**
   * With `'optimistic'`, the state reads back what was written even when the browser refused to
   * store it, until the entry changes to something else. With `'source'`, every read goes to the
   * storage.
   *
   * @defaultValue `'optimistic'`
   */
  mode?: StateMode
}

/**
 * A value in a storage without a ref, for code that runs outside a component.
 *
 * @category Storage State
 */
export interface StorageState<T = string | Missing, W = T | Missing | undefined> {
  /** The key, without the prefix. */
  readonly key: string
  /** The instance the state reads from. */
  readonly storage: StorageInstance
  /** Reads the value through the parser. */
  get: () => T
  /** Writes the value. `null`, `undefined` and the missing value remove the entry. */
  set: (value: W) => void
  /** Removes the entry, whatever the parser and `clearOnDefault` say. */
  remove: () => void
  /** Calls the listener on every change of the entry, and returns the function that stops it. */
  subscribe: (listener: () => void) => Unsubscribe
}

interface ResolvedTarget {
  instance: StorageInstance
  optimistic: boolean
  missing: unknown
}

/**
 * Defines a value in a storage without a ref, for code that runs outside a component.
 * {@link useStorage} turns it into a ref.
 *
 * @category Storage State
 */
export function defineStorageState<
  P extends ParserInput | undefined = undefined,
  const M = Missing,
>(
  options: WithParser<StorageStateOptions, P, M>,
): StorageState<InferInputValue<P, M>, InferInputWritable<P, M>>

export function defineStorageState(options: StorageStateOptions): StorageState<any, any> {
  const { key } = options
  const clearOnDefault = options.clearOnDefault ?? true

  const parser = resolveParser(options.parser)

  let cache: { seen: string | null; raw: string | null } | null = null

  function resolved(): ResolvedTarget {
    const wagen = getActiveWagen()
    const source = options.storage
    const instance =
      source === undefined
        ? wagen.storage.default
        : typeof source === 'string'
          ? wagen.storage[source]
          : source

    return {
      instance,
      optimistic: (options.mode ?? wagen.storage.mode) === 'optimistic',
      missing: resolveMissing(options, wagen.missing),
    }
  }

  function write(target: ResolvedTarget, serialized: string | null): void {
    const { instance, optimistic } = target

    if (optimistic) cache = { seen: instance.getItem(key), raw: serialized }

    if (serialized === null) instance.removeItem(key)
    else instance.setItem(key, serialized)

    if (optimistic) cache = { seen: instance.getItem(key), raw: serialized }
  }

  return {
    key,
    get storage() {
      return resolved().instance
    },
    get: () => {
      const { instance, optimistic, missing } = resolved()
      const current = instance.getItem(key)
      const state = { parser, missing }

      if (!optimistic) {
        cache = null
        return parseValue(state, current)
      }

      if (cache && cache.seen === current) return parseValue(state, cache.raw)

      cache = { seen: current, raw: current }
      return parseValue(state, current)
    },
    set: next => {
      const target = resolved()
      write(target, serializeValue({ parser, clearOnDefault, missing: target.missing }, next))
    },
    remove: () => write(resolved(), null),
    subscribe: listener => resolved().instance.subscribe(key, listener),
  }
}
