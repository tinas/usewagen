/**
 * Called with what a storage operation threw.
 *
 * @category Storage Instances
 */
export type ErrorHandler = (error: unknown) => void

/**
 * Stops the subscription that returned it.
 *
 * @category Storage Instances
 */
export type Unsubscribe = () => void

/**
 * Called when the key it is subscribed to changes.
 *
 * @category Storage Instances
 */
export type KeyListener = () => void

/**
 * Called on every change with the key that changed, without the prefix, or with `null` when
 * everything changed at once.
 *
 * @category Storage Instances
 */
export type StorageListener = (key: string | null) => void

/**
 * The store under a {@link StorageInstance}, which holds the strings. The keys it is given carry
 * the prefix.
 *
 * @category Storage Instances
 */
export interface StorageAdapter {
  /** Returns the raw string, or `null` when there is none. */
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
  /** Returns every key the store holds, prefixes included. */
  keys: () => string[]
  /**
   * Reports the changes made outside the adapter, with `null` when everything changed at once, and
   * returns the function that stops listening. It is called only when `crossTab` is on.
   */
  watch?: (onChange: (key: string | null) => void) => Unsubscribe
}

/**
 * The options every storage instance takes.
 *
 * @category Storage Instances
 */
export interface StorageConfig {
  /**
   * Added to every key before the adapter sees it. A key outside it belongs to something else, so
   * `keys` does not list it and `clear` does not remove it.
   *
   * @defaultValue `''`
   */
  prefix?: string
  /** Whether changes made outside the instance, as in another tab, notify its listeners. @defaultValue `false`, `true` for local storage */
  crossTab?: boolean
  /** Called with whatever the adapter throws. Without it, the failure passes silently. */
  onError?: ErrorHandler
}

/**
 * The options of {@link createStorage}.
 *
 * @category Storage Instances
 */
export type StorageOptions = StorageAdapter & StorageConfig

/**
 * Adds a prefix, subscriptions and error handling to an adapter. A write that changes nothing
 * notifies nobody.
 *
 * @category Storage Instances
 */
export interface StorageInstance {
  /** `'local'`, `'session'`, `'memory'`, or the name given to {@link createStorage}. */
  readonly name: string
  readonly prefix: string
  /** Returns the raw string under the key, without a parser. */
  getItem: (key: string) => string | null
  /** Writes a raw string and notifies the listeners of the key. */
  setItem: (key: string, value: string) => void
  /** Removes the entry and notifies the listeners of the key. */
  removeItem: (key: string) => void
  has: (key: string) => boolean
  /** Returns the keys of this instance, without the prefix. */
  keys: () => string[]
  /** Removes every key of this instance, except the ones in `except`. */
  clear: (options?: { except?: string[] }) => void
  /**
   * Calls the listener when the key changes, or on every change when given only a listener.
   * Returns the function that stops it.
   */
  subscribe: {
    (key: string, listener: KeyListener): Unsubscribe
    (listener: StorageListener): Unsubscribe
  }
  /** Stops listening to changes made outside the instance, and drops every subscription. */
  destroy: () => void
}

const ALL_KEYS = Symbol('all-keys')

/**
 * Creates an instance over an adapter of your own.
 *
 * @category Storage Instances
 */
export function createStorage(name: string, options: StorageOptions): StorageInstance {
  const { prefix = '', crossTab = false, onError } = options

  const fullKey = (key: string) => prefix + key
  const isOwn = (key: string) => key.startsWith(prefix)
  const listeners = new Map<string | symbol, Set<StorageListener>>()

  function notify(key: string | null): void {
    if (key === null) {
      for (const set of listeners.values()) {
        for (const listener of set) listener(null)
      }
      return
    }

    const own = key.slice(prefix.length)
    for (const listener of listeners.get(key) ?? []) listener(own)
    for (const listener of listeners.get(ALL_KEYS) ?? []) listener(own)
  }

  const stopSync = crossTab
    ? options.watch?.(key => {
        if (key === null || isOwn(key)) notify(key)
      })
    : undefined

  return {
    name,
    prefix,
    getItem(key) {
      try {
        return options.getItem(fullKey(key))
      } catch (error) {
        onError?.(error)
        return null
      }
    },
    setItem(key, value) {
      const target = fullKey(key)
      try {
        if (options.getItem(target) === value) return
        options.setItem(target, value)
        notify(target)
      } catch (error) {
        onError?.(error)
        notify(target)
      }
    },
    removeItem(key) {
      const target = fullKey(key)
      try {
        if (options.getItem(target) === null) return
        options.removeItem(target)
        notify(target)
      } catch (error) {
        onError?.(error)
        notify(target)
      }
    },
    has(key) {
      try {
        return options.getItem(fullKey(key)) !== null
      } catch (error) {
        onError?.(error)
        return false
      }
    },
    keys() {
      try {
        return options
          .keys()
          .filter(isOwn)
          .map(key => key.slice(prefix.length))
      } catch (error) {
        onError?.(error)
        return []
      }
    },
    clear(clearOptions) {
      try {
        const except = new Set((clearOptions?.except ?? []).map(fullKey))
        const targets = options.keys().filter(key => isOwn(key) && !except.has(key))
        if (targets.length === 0) return

        for (const target of targets) {
          options.removeItem(target)
          notify(target)
        }
      } catch (error) {
        onError?.(error)
      }
    },
    subscribe(key: string | StorageListener, listener?: KeyListener) {
      const target = typeof key === 'function' ? ALL_KEYS : fullKey(key)
      const handler = typeof key === 'function' ? key : (listener as KeyListener)

      let set = listeners.get(target)
      if (!set) {
        set = new Set()
        listeners.set(target, set)
      }
      set.add(handler)

      return () => {
        const current = listeners.get(target)
        if (!current) return
        current.delete(handler)
        if (current.size === 0) listeners.delete(target)
      }
    },
    destroy() {
      stopSync?.()
      listeners.clear()
    },
  }
}
