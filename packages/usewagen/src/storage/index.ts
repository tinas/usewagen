/**
 * State kept in `localStorage`, `sessionStorage` or a storage of your own.
 *
 * @module usewagen/storage
 */

export type { StateMode } from '../types'

export type {
  ErrorHandler,
  KeyListener,
  StorageAdapter,
  StorageConfig,
  StorageInstance,
  StorageListener,
  StorageOptions,
  Unsubscribe,
} from './create-storage'
export { createStorage } from './create-storage'

export type { StorageSource, StorageState, StorageStateOptions } from './define-storage-state'
export { defineStorageState } from './define-storage-state'

export { createLocalStorage, createMemoryStorage, createSessionStorage } from './presets'

export type {
  UseLocalStorageOptions,
  UseSessionStorageOptions,
  UseStorageOptions,
} from './use-storage'
export { useLocalStorage, useSessionStorage, useStorage } from './use-storage'
