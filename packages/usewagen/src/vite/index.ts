/**
 * The Vite plugin that registers every parser in a folder by name.
 *
 * @module usewagen/vite
 */

import type { Plugin } from 'vite'
import type { ParserEntry } from './scan'

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { basename, dirname, isAbsolute, relative, resolve, sep } from 'node:path'
import { generateDeclaration, generateModule } from './generate'
import { isParserFile, scanParsers } from './scan'

/**
 * The id of the virtual module the plugin serves. It exports `parsers`, every parser the scan
 * found, keyed by the name it was exported under.
 *
 * @category Vite Plugin
 */
export const PARSERS_ID = 'virtual:usewagen/parsers'
/** @internal */
export const RESOLVED_PARSERS_ID = `\0${PARSERS_ID}`

/**
 * The options of {@link usewagen}.
 *
 * @category Vite Plugin
 */
export interface WagenPluginOptions {
  /** The folders to scan, resolved from the Vite root and walked recursively. @defaultValue `'src/parsers'` */
  dirs?: string | string[]
  /**
   * Where the declaration that teaches TypeScript the parser names is written, or `false` to
   * declare them yourself.
   *
   * @defaultValue `'usewagen.d.ts'`
   */
  dts?: string | false
}

function contains(dir: string, path: string): boolean {
  const target = relative(dir, path)
  return !isAbsolute(target) && !target.startsWith(`..${sep}`)
}

/**
 * Scans folders for parsers, serves them from {@link PARSERS_ID} and writes the declaration that
 * teaches TypeScript their names. A file counts when it ends in `.js`, `.mjs`, `.ts` or `.mts` and
 * is not a declaration, and an export counts when it is a `const` whose name begins with
 * `parseAs`. A name a built-in parser has is skipped, and when two files export the same name,
 * the one read last wins. Both warn.
 *
 * @category Vite Plugin
 */
export function usewagen(options: WagenPluginOptions = {}): Plugin {
  const { dirs: rawDirs = 'src/parsers', dts = 'usewagen.d.ts' } = options

  let dirs: string[] = []
  let dtsPath = ''
  let entries: ParserEntry[] | null = null

  function scan(): ParserEntry[] {
    entries ??= scanParsers(dirs)
    return entries
  }

  function writeDeclaration(): void {
    if (dts === false) return

    const content = generateDeclaration(scan(), dtsPath)
    const dir = dirname(dtsPath)
    if (!existsSync(dir)) mkdirSync(dir, { recursive: true })

    const existing = existsSync(dtsPath) ? readFileSync(dtsPath, 'utf-8') : ''
    if (existing !== content) writeFileSync(dtsPath, content, 'utf-8')
  }

  function isScanned(path: string): boolean {
    return dirs.some(dir => contains(dir, path)) && isParserFile(basename(path))
  }

  return {
    name: 'usewagen',

    configResolved(config) {
      const list = Array.isArray(rawDirs) ? rawDirs : [rawDirs]
      dirs = list.map(dir => resolve(config.root, dir))
      if (dts !== false) dtsPath = resolve(config.root, dts)

      entries = null
      writeDeclaration()
    },

    resolveId(id) {
      if (id === PARSERS_ID) return RESOLVED_PARSERS_ID
    },

    load(id) {
      if (id !== RESOLVED_PARSERS_ID) return

      const found = scan()
      for (const dir of dirs) this.addWatchFile(dir)
      for (const { file } of found) this.addWatchFile(file)

      return generateModule(found)
    },

    configureServer(server) {
      for (const dir of dirs) server.watcher.add(dir)

      server.watcher.on('all', (event, path) => {
        if (event !== 'add' && event !== 'unlink' && event !== 'change') return
        if (!isScanned(path)) return

        entries = null
        writeDeclaration()

        const mod = server.moduleGraph.getModuleById(RESOLVED_PARSERS_ID)
        if (!mod) return

        server.moduleGraph.invalidateModule(mod)
        server.ws.send({ type: 'full-reload' })
      })
    },
  }
}

export default usewagen
