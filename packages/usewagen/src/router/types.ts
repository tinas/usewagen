import type { StateMode } from '../types'
import type { ParserInput } from '../parser/types'
import type { ResolvedParser } from '../parser/resolve'

/**
 * Which part of the route a state reads, the query string or the dynamic segments of the
 * matched route.
 *
 * @category Route State
 */
export type RouteStateSource = 'params' | 'query'

/**
 * Whether a write pushes a new history entry or replaces the current one.
 *
 * @category Route State
 */
export type HistoryMode = 'push' | 'replace'

/**
 * The options of {@link useRouteState}. The defaults of `source`, `history`, `clearOnDefault` and
 * `mode` come from the router options of the instance.
 *
 * @category Route State
 */
export interface RouteStateOptions {
  /** Names the state, and the param unless `urlKey` is given. */
  key: string
  /** Turns the param into a value and determines the type of the ref. @defaultValue `parseAsString` */
  parser?: ParserInput
  /**
   * What the ref reads without a value or a default, and what removes the param when written. A
   * key set to `undefined` means `undefined`, and a key left out takes the one of the instance.
   *
   * @defaultValue the `missing` of the instance
   */
  missing?: unknown
  /** The name of the param in the URL. @defaultValue the value of `key` */
  urlKey?: string
  /** Which part of the route the state reads. @defaultValue `'query'` */
  source?: RouteStateSource
  /**
   * How a write navigates. Writes made in the same tick become one navigation, which is pushed
   * when any of them asks for `'push'`.
   *
   * @defaultValue `'replace'`
   */
  history?: HistoryMode
  /** Removes the param instead of writing a value equal to the parser default. @defaultValue `true` */
  clearOnDefault?: boolean
  /**
   * With `'optimistic'`, a write reads back at once and the URL takes over when the navigation
   * lands, so a navigation a guard cancels returns the ref to what the URL holds. With
   * `'source'`, every read goes to the current route.
   *
   * @defaultValue `'optimistic'`
   */
  mode?: StateMode
}

/** @internal */
export type ResolvedRouteStateOptions = Omit<Required<RouteStateOptions>, 'parser'> & {
  parser: ResolvedParser<any>
}
