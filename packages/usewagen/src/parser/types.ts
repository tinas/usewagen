import type { Ref } from 'vue'
import type { Missing } from '../types'
import type { DefaultValue, Parser, ParserWithDefault } from './parsers'

/**
 * The parsers every app can use by name.
 *
 * @category Types
 */
export type BuiltinParsers = {
  parseAsString: Parser<string>
  parseAsInteger: Parser<number>
  parseAsFloat: Parser<number>
  parseAsIndex: Parser<number>
  parseAsBoolean: Parser<boolean>
  parseAsDate: Parser<Date>
}

/**
 * The interface the declaration of the Vite plugin augments with the names of the parsers it
 * found.
 *
 * @category Types
 */
export interface CustomParsers {}

/**
 * Every parser name usewagen knows, the built-in ones and those in {@link CustomParsers}.
 *
 * @category Types
 */
export type KnownParsers = BuiltinParsers & Omit<CustomParsers, keyof BuiltinParsers>

/**
 * The type of the values a parser reads.
 *
 * @category Types
 */
export type InferParserValue<P> = P extends Parser<infer T> ? T : never

type NamedParserRef = {
  [K in keyof KnownParsers]: {
    name: K
    defaultValue?: DefaultValue<InferParserValue<KnownParsers[K]>>
  }
}[keyof KnownParsers]

/**
 * A parser, or an object that names a registered one, as in `{ name: 'parseAsSlug' }`. A
 * `defaultValue` next to the name acts as `withDefault` does. An unregistered name warns once
 * and falls back to {@link parseAsString}.
 *
 * @category Types
 */
export type ParserInput = (Parser<any> & { name?: never }) | NamedParserRef

/**
 * The value of an option given as a value, a ref or a getter.
 *
 * @category Types
 */
export type UnwrapOption<T> = T extends Ref<infer U> ? U : T extends () => infer U ? U : T

/**
 * The options `T` with `parser` and `missing` typed by what a call passes.
 *
 * @category Types
 */
export type WithParser<T, P extends ParserInput | undefined, M = unknown> = Omit<
  T,
  'parser' | 'missing'
> & {
  parser?: P
  missing?: M
}

/**
 * The type a state reads, given its parser and its missing value.
 *
 * @category Types
 */
export type InferInputValue<P, M = Missing> = ResolveInputValue<UnwrapOption<P>, M>

type ResolveInputValue<P, M> = [P] extends [undefined]
  ? string | M
  : P extends ParserWithDefault<infer T>
    ? T
    : P extends Parser<infer T>
      ? T | M
      : P extends { name: infer K; defaultValue: any }
        ? K extends keyof KnownParsers
          ? InferParserValue<KnownParsers[K]>
          : string
        : P extends { name: infer K }
          ? K extends keyof KnownParsers
            ? InferParserValue<KnownParsers[K]> | M
            : string | M
          : string | M

type ResolveInputWritable<P, M> =
  ResolveInputValue<P, M> extends infer V ? V | M | null | undefined : never

/**
 * The type a state accepts, given its parser and its missing value. Besides what it reads, it
 * accepts the missing value, `null` and `undefined`, each of which removes the value.
 *
 * @category Types
 */
export type InferInputWritable<P, M = Missing> = ResolveInputWritable<UnwrapOption<P>, M>
