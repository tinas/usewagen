import type { App, InjectionKey } from 'vue'
import type { Missing, Register, StateMode } from './types'
import type { Parser } from './parser/parsers'
import type { HistoryMode, RouteStateSource } from './router/types'
import type { ErrorHandler, StorageInstance } from './storage/create-storage'

import { hasInjectionContext, inject, markRaw } from 'vue'
import { ErrorCodes, warnDev } from './messages'
import { resolveMissing } from './options'
import { createLocalStorage, createSessionStorage } from './storage/presets'

/**
 * The storage options of {@link createWagen}.
 *
 * @category Instance
 */
export interface WagenStorageOptions {
  /** Put in front of every key, and what `keys` and `clear` treat as their own. @defaultValue `''` */
  prefix?: string
  /** Whether a write in another tab updates the refs here. @defaultValue `true` for local, `false` for session */
  crossTab?: boolean
  /** Called when the browser refuses an operation. Without it, the failure passes silently. */
  onError?: ErrorHandler
  /** Replaces the local storage entirely. @defaultValue an instance over `localStorage` */
  local?: StorageInstance
  /** Replaces the session storage entirely. @defaultValue an instance over `sessionStorage` */
  session?: StorageInstance
  /** The storage a state uses when it names none. @defaultValue `'local'` */
  default?: 'local' | 'session'
  /** The mode of every storage state that does not set its own. @defaultValue `'optimistic'` */
  mode?: StateMode
}

/**
 * The router options of {@link createWagen}. Each is the default of every route state that does
 * not set its own.
 *
 * @category Instance
 */
export interface WagenRouterOptions {
  /** How a write navigates. @defaultValue `'replace'` */
  history?: HistoryMode
  /** Which part of the route a state reads. @defaultValue `'query'` */
  source?: RouteStateSource
  /** Removes a param equal to the parser default instead of writing it. @defaultValue `true` */
  clearOnDefault?: boolean
  /** How a state reads right after a write. @defaultValue `'optimistic'` */
  mode?: StateMode
}

/**
 * The parsers a state can name, as in `{ name: 'parseAsSlug' }`, keyed by name.
 *
 * @category Instance
 */
export type WagenParsers = Record<string, Parser<any>>

type MissingConfig = 'missing' extends keyof Register ? { missing: Missing } : { missing?: Missing }

/**
 * The options of {@link createWagen}. `missing` is what a state without a default reads when its
 * source holds nothing usable, and what removes the value when written. It defaults to `null`,
 * takes only the type {@link Register} names, and is required once `Register` names one.
 *
 * @category Instance
 */
export type WagenConfig = {
  /** The parsers a state can name. The built-in names are always available. @defaultValue `{}` */
  parsers?: WagenParsers
  /** Where storage state lives, and its defaults. */
  storage?: WagenStorageOptions
  /** The defaults of route state. */
  router?: WagenRouterOptions
} & MissingConfig

/**
 * The storage instances of {@link Wagen}, each created on first use unless one was given.
 *
 * @category Instance
 */
export interface WagenStorage {
  readonly local: StorageInstance
  readonly session: StorageInstance
  /** The local or the session instance, as the `default` option says. */
  readonly default: StorageInstance
  /** The mode of every storage state that does not set its own. */
  readonly mode: StateMode
}

/**
 * The router options of {@link createWagen}, each resolved to its default when not given.
 *
 * @category Instance
 */
export type ResolvedWagenRouterOptions = Required<WagenRouterOptions>

/**
 * The instance that holds the parsers, the storage instances and the defaults the composables
 * fall back to. It is a Vue plugin.
 *
 * @category Instance
 */
export interface Wagen {
  /** The parsers a state can name. */
  readonly parsers: WagenParsers
  /** The missing value of every state that does not set its own. */
  readonly missing: Missing
  readonly storage: WagenStorage
  /** The defaults of route state. */
  readonly router: ResolvedWagenRouterOptions
  /** Provides the instance to the app and makes it the active one. `app.use` calls it. */
  install: (app: App) => void
  /** Destroys the storage instances it created, and stops being the active instance. */
  destroy: () => void
}

const WAGEN_KEY = Symbol.for('usewagen') as InjectionKey<Wagen>

const ROUTER_DEFAULTS: ResolvedWagenRouterOptions = {
  history: 'replace',
  source: 'query',
  clearOnDefault: true,
  mode: 'optimistic',
}

let activeWagen: Wagen | null = null

function createStorage(options: WagenStorageOptions) {
  const { prefix, crossTab, onError } = options
  const created: StorageInstance[] = []

  function own(instance: StorageInstance): StorageInstance {
    created.push(instance)
    return instance
  }

  let local: StorageInstance | undefined
  let session: StorageInstance | undefined

  const storage: WagenStorage = {
    get local() {
      local ??= options.local ?? own(createLocalStorage({ prefix, crossTab, onError }))
      return local
    },
    get session() {
      session ??= options.session ?? own(createSessionStorage({ prefix, crossTab, onError }))
      return session
    },
    get default() {
      return options.default === 'session' ? storage.session : storage.local
    },
    mode: options.mode ?? 'optimistic',
  }

  function destroy() {
    for (const instance of created) instance.destroy()
    created.length = 0
  }

  return { storage, destroy }
}

/**
 * Returns the config it is given, so a config can live in a file of its own and keep its types.
 *
 * @category Instance
 */
export function defineWagenConfig(config: WagenConfig): WagenConfig {
  return config
}

/**
 * Creates the instance that holds the parsers, the storage instances and the defaults the
 * composables fall back to. Installing it with `app.use` is optional, since without one the first
 * composable creates an instance with the defaults.
 *
 * @category Instance
 */
export function createWagen(config: WagenConfig = {}): Wagen {
  const { storage, destroy } = createStorage(config.storage ?? {})

  const wagen: Wagen = markRaw({
    parsers: { ...config.parsers },
    missing: resolveMissing(config, null) as Missing,
    storage,
    router: { ...ROUTER_DEFAULTS, ...config.router },
    install(app) {
      app.provide(WAGEN_KEY, wagen)
      activeWagen = wagen
    },
    destroy() {
      destroy()
      if (activeWagen === wagen) activeWagen = null
    },
  })

  return wagen
}

export function setActiveWagen(wagen: Wagen | null): void {
  activeWagen = wagen
}

/**
 * Returns the instance provided to the current component, or the one installed last outside a
 * component. Creates one with the defaults when none is installed.
 *
 * @category Instance
 */
export function getActiveWagen(): Wagen {
  const injected = hasInjectionContext() ? inject(WAGEN_KEY, null) : null
  if (injected) return injected

  activeWagen ??= createWagen()
  return activeWagen
}

/**
 * Returns the active instance, as {@link getActiveWagen} does. Warns in development when called
 * outside `setup` or another injection context.
 *
 * @category Instance
 */
export function useWagen(): Wagen {
  if (!hasInjectionContext()) warnDev(ErrorCodes.NO_INJECTION_CONTEXT)

  return getActiveWagen()
}
