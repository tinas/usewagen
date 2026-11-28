/**
 * The instance, the parsers and the types that every entry shares.
 *
 * @module usewagen
 */

export * from './parser'

export type { Missing, Register, StateMode } from './types'

export type {
  ResolvedWagenRouterOptions,
  Wagen,
  WagenConfig,
  WagenParsers,
  WagenRouterOptions,
  WagenStorage,
  WagenStorageOptions,
} from './wagen'
export { createWagen, defineWagenConfig, getActiveWagen, useWagen } from './wagen'
