/**
 * State kept in the URL, through `vue-router`.
 *
 * @module usewagen/router
 */

export type { StateMode } from '../types'

export { routeHashOptions, routeStateOptions } from './options'

export type {
  HistoryMode,
  ResolvedRouteStateOptions,
  RouteStateOptions,
  RouteStateSource,
} from './types'

export type { RouteHashConfig, RouteHashOptions, UseRouteHashOptions } from './use-route-hash'
export { useRouteHash } from './use-route-hash'

export type { UseRouteStateOptions } from './use-route-state'
export { useRouteState } from './use-route-state'

export type {
  BatchOptions,
  RouteStateConfig,
  UseRouteStatesApi,
  UseRouteStatesReturn,
} from './use-route-states'
export { useRouteStates } from './use-route-states'
