import { ErrorCodes, warn } from '../messages'

/**
 * The options of {@link defineParser}.
 *
 * @category Defining Parsers
 */
export type ParserOptions<T> = {
  /**
   * Turns the string into a value, or returns `null` for a string it does not accept. That `null`
   * stays the answer of the parser, whatever the missing value of the app is.
   */
  parse: (raw: string) => T | null
  /** Turns a value into the string the source holds. @defaultValue `String` */
  serialize?: (value: T) => string
}

/**
 * A default, or a function that returns it. A function is called on every read.
 *
 * @category Defining Parsers
 */
export type DefaultValue<T> = T | (() => T)

/**
 * Turns the string a source holds into a value and back. It determines the type of the ref a
 * composable returns.
 *
 * @category Defining Parsers
 */
export type Parser<T> = {
  /** Returns the value, or `null` for a string the parser does not accept. */
  parse: (raw: string) => T | null
  /** Returns the string the source holds. */
  serialize: (value: T) => string
  /**
   * Returns a new parser with a default, so the ref never reads the missing value. The default
   * applies to a missing value and to a string the parser does not accept.
   */
  withDefault: (value: DefaultValue<T>) => ParserWithDefault<T>
}

/**
 * A parser that `withDefault` returned.
 *
 * @category Defining Parsers
 */
export type ParserWithDefault<T> = Parser<T> & {
  readonly defaultValue: DefaultValue<T>
}

/**
 * Calls `fn` with `input` and returns the result, or warns and returns `null` when it throws.
 *
 * @category Defining Parsers
 */
export function tryParse<I, R>(fn: (input: I) => R, input: I): R | null {
  try {
    return fn(input)
  } catch (error) {
    warn(ErrorCodes.PARSE_FAILED, input, error)
    return null
  }
}

/**
 * Creates a parser. A string `parse` does not accept reads as the default, or as the missing
 * value when there is no default.
 *
 * @category Defining Parsers
 */
export function defineParser<T>(options: ParserOptions<T>): Parser<T> {
  const parse = options.parse
  const serialize = options.serialize ?? (String as (value: T) => string)
  return {
    parse,
    serialize,
    withDefault(value) {
      const parser = defineParser<T>({ parse, serialize }) as ParserWithDefault<T>
      Object.defineProperty(parser, 'defaultValue', { value, enumerable: true })
      return parser
    },
  }
}

/**
 * Calls the value when it is a function, and returns it otherwise.
 *
 * @category Defining Parsers
 */
export function unwrapDefault<T>(value: DefaultValue<T>): T {
  return typeof value === 'function' ? (value as () => T)() : value
}

/**
 * Reads the string as it is.
 *
 * @category Parsers
 */
export const parseAsString = defineParser<string>({
  parse: v => v,
  serialize: String,
})

/**
 * Reads a whole number, as in `page=2`. A fraction is truncated when written.
 *
 * @category Parsers
 */
export const parseAsInteger = defineParser<number>({
  parse: v => {
    const n = Number.parseInt(v, 10)
    return Number.isNaN(n) ? null : n
  },
  serialize: v => Math.trunc(v).toString(),
})

/**
 * Reads a number, as in `ratio=1.5`.
 *
 * @category Parsers
 */
export const parseAsFloat = defineParser<number>({
  parse: v => {
    const n = Number.parseFloat(v)
    return Number.isNaN(n) ? null : n
  },
  serialize: v => v.toString(),
})

/**
 * Reads a number that counts from one as an index that counts from zero, so `page=1` reads as `0`.
 *
 * @category Parsers
 */
export const parseAsIndex = defineParser<number>({
  parse: v => {
    const n = Number.parseInt(v, 10)
    return Number.isNaN(n) ? null : n - 1
  },
  serialize: v => (Math.trunc(v) + 1).toString(),
})

/**
 * Reads `true` and `false`, and accepts no other string.
 *
 * @category Parsers
 */
export const parseAsBoolean = defineParser<boolean>({
  parse: v => (v === 'true' ? true : v === 'false' ? false : null),
  serialize: v => (v ? 'true' : 'false'),
})

/**
 * Accepts only the strings listed, and reads them as their union.
 *
 * @category Parsers
 */
export function parseAsStringLiteral<const T extends readonly string[]>(
  values: T,
): Parser<T[number]> {
  return defineParser<T[number]>({
    parse: v => (values.includes(v) ? (v as T[number]) : null),
    serialize: v => v.toString(),
  })
}

/**
 * Accepts only the numbers listed, and reads them as their union.
 *
 * @category Parsers
 */
export function parseAsNumberLiteral<const T extends readonly number[]>(
  values: T,
): Parser<T[number]> {
  return defineParser<T[number]>({
    parse: v => {
      const n = Number.parseFloat(v)
      return values.includes(n) ? (n as T[number]) : null
    },
    serialize: v => v.toString(),
  })
}

/**
 * Accepts only the strings listed, for a plain array such as the values of an enum.
 *
 * @category Parsers
 */
export function parseAsStringEnum<T extends string>(values: T[]): Parser<T> {
  return parseAsStringLiteral(values as readonly T[])
}

/**
 * Reads a date. A date without a time, as in `day=2026-08-30`, reads as midnight UTC, and only
 * the date is written back.
 *
 * @category Parsers
 */
export const parseAsDate: Parser<Date> & {
  /** Returns a parser that writes the full ISO string. */
  iso: () => Parser<Date>
  /** Returns a parser that writes the milliseconds since the epoch. */
  timestamp: () => Parser<Date>
} = Object.assign(
  defineParser<Date>({
    parse: v => {
      const d = new Date(v.includes('T') ? v : `${v}T00:00:00.000Z`)
      return Number.isNaN(d.getTime()) ? null : d
    },
    serialize: v => v.toISOString().slice(0, 10),
  }),
  {
    iso: () =>
      defineParser<Date>({
        parse: v => {
          const d = new Date(v)
          return Number.isNaN(d.getTime()) ? null : d
        },
        serialize: v => v.toISOString(),
      }),
    timestamp: () =>
      defineParser<Date>({
        parse: v => {
          const n = Number.parseInt(v, 10)
          if (Number.isNaN(n)) return null
          const d = new Date(n)
          return Number.isNaN(d.getTime()) ? null : d
        },
        serialize: v => v.getTime().toString(),
      }),
  },
)

/**
 * Splits the string on `separator` and reads each item with `itemParser`, dropping the items it
 * does not accept. A separator inside a value is percent encoded, and an empty string reads as an
 * empty array.
 *
 * @category Parsers
 */
export function parseAsArrayOf<T>(itemParser: Parser<T>, separator = ','): Parser<T[]> {
  const encodedSeparator = encodeURIComponent(separator)

  return defineParser<T[]>({
    parse: raw => {
      if (raw === '') return []
      return raw
        .split(separator)
        .map(item => tryParse(itemParser.parse, item.replaceAll(encodedSeparator, separator)))
        .filter(value => value !== null) as T[]
    },
    serialize: values =>
      values
        .map(value => itemParser.serialize(value).replaceAll(separator, encodedSeparator))
        .join(separator),
  })
}

/**
 * Reads JSON as the type the caller gives. Invalid JSON is not accepted.
 *
 * @category Parsers
 */
export function parseAsJson<T>(): Parser<T> {
  return defineParser<T>({
    parse: v => {
      try {
        return JSON.parse(v) as T
      } catch {
        return null
      }
    },
    serialize: v => JSON.stringify(v),
  })
}
