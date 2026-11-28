import type { RouteHashConfig } from './use-route-hash'
import type { RouteStateConfig } from './use-route-states'

type Exact<T, TShape> = T & Record<Exclude<keyof T, keyof TShape>, never>

/**
 * Returns the options it is given with their types intact, so a definition can be shared by
 * several components. An option a route state does not have is a type error. A getter is passed
 * on as it is.
 *
 * @category Route State
 */
export function routeStateOptions<const T extends RouteStateConfig>(
  options: Exact<T, RouteStateConfig>,
): T
export function routeStateOptions<const T extends RouteStateConfig>(
  options: () => Exact<T, RouteStateConfig>,
): () => T

export function routeStateOptions(options: unknown) {
  return options
}

/**
 * Returns the options it is given with their types intact, as {@link routeStateOptions} does for
 * a route state.
 *
 * @category Route Hash
 */
export function routeHashOptions<const T extends RouteHashConfig>(
  options: Exact<T, RouteHashConfig>,
): T
export function routeHashOptions<const T extends RouteHashConfig>(
  options: () => Exact<T, RouteHashConfig>,
): () => T

export function routeHashOptions(options: unknown) {
  return options
}
