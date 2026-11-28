import type { DefaultTheme } from 'vitepress'

import { transformerTwoslash } from '@shikijs/vitepress-twoslash'
import { existsSync, readFileSync } from 'node:fs'
import { fileURLToPath, URL } from 'node:url'
import ts from 'typescript'
import { defineConfig } from 'vitepress'
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons'

import { isModule, markdownPagesPlugin, writeMarkdownPages } from './page-markdown'

const DESCRIPTION = 'Reactive state for URL and storage in Vue.'

const SITE_URL = 'https://usewagen.dev'

const OG_IMAGE = `${SITE_URL}/og-image.png`

const REPOSITORY = 'https://github.com/tinas/usewagen'

const PACKAGE_SOURCES = {
  'usewagen/router': packageSource('router/index.ts'),
  'usewagen/storage': packageSource('storage/index.ts'),
  'usewagen/vite': packageSource('vite/index.ts'),
  'usewagen': packageSource('index.ts'),
}

const API_SIDEBAR_FILE = new URL('../api/typedoc-sidebar.json', import.meta.url)

export default defineConfig({
  title: 'usewagen',
  description: DESCRIPTION,

  cleanUrls: true,

  themeConfig: {
    logo: '/favicon.svg',

    nav: [
      { text: 'Guide', link: '/guide/', activeMatch: '/guide/' },
      { text: 'API', link: '/api/', activeMatch: '/api/' },
      { text: 'Examples', link: '/examples/', activeMatch: '/examples/' },
    ],

    sidebar: {
      '/guide/': [
        {
          text: 'Guide',
          items: [
            { text: 'Introduction', link: '/guide/' },
            { text: 'Getting Started', link: '/guide/getting-started' },
            { text: 'How It Works', link: '/guide/how-it-works' },
          ],
        },
        {
          text: 'Composables',
          items: [
            { text: 'Route State', link: '/guide/route-state' },
            { text: 'Storage State', link: '/guide/storage-state' },
          ],
        },
        {
          text: 'Concepts',
          items: [
            { text: 'Parsers', link: '/guide/parsers' },
            { text: 'Reactive Options', link: '/guide/reactive-options' },
          ],
        },
        {
          text: 'Advanced',
          items: [
            { text: 'Configuration', link: '/guide/configuration' },
            { text: 'Storage Instances', link: '/guide/storage-instances' },
            { text: 'Vite Plugin', link: '/guide/vite-plugin' },
          ],
        },
      ],

      '/api/': [
        {
          text: 'API Reference',
          items: [{ text: 'Overview', link: '/api/' }, ...apiSidebar()],
        },
      ],

      '/examples/': [
        {
          text: 'Examples',
          items: [
            { text: 'Pagination', link: '/examples/' },
            { text: 'Filters', link: '/examples/filters' },
            { text: 'Tabs', link: '/examples/tabs' },
            { text: 'Date range', link: '/examples/date-range' },
            { text: 'Preferences', link: '/examples/preferences' },
            { text: 'Form draft', link: '/examples/form-draft' },
          ],
        },
      ],
    },

    editLink: {
      pattern: `${REPOSITORY}/edit/main/docs/:path`,
      text: 'Edit this page on GitHub',
    },

    socialLinks: [{ icon: 'github', link: REPOSITORY }],

    search: { provider: 'local' },

    outline: { level: [2, 3] },

    footer: {
      message: 'Released under the MIT License.',
      copyright: 'Copyright © 2026-present Ahmet Tinastepe',
    },
  },

  buildEnd: siteConfig => writeMarkdownPages(siteConfig, SITE_URL),

  transformPageData(pageData) {
    if (pageData.relativePath.startsWith('api/')) {
      pageData.frontmatter.editLink = false
    }
  },

  head: [
    ['link', { rel: 'icon', href: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }],
    ['meta', { name: 'author', content: 'Ahmet Tinastepe' }],
    ['meta', { property: 'og:type', content: 'website' }],
    ['meta', { property: 'og:url', content: SITE_URL }],
    ['meta', { property: 'og:title', content: 'usewagen' }],
    ['meta', { property: 'og:description', content: DESCRIPTION }],
    ['meta', { property: 'og:image', content: OG_IMAGE }],
    ['meta', { property: 'og:image:width', content: '1200' }],
    ['meta', { property: 'og:image:height', content: '630' }],
    ['meta', { property: 'og:image:alt', content: 'usewagen: reactive state for URL and storage' }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:image', content: OG_IMAGE }],
    ['meta', { name: 'twitter:creator', content: '@tinasdev' }],
  ],

  markdown: {
    theme: {
      light: 'github-light',
      dark: 'one-dark-pro',
    },
    codeTransformers: [
      transformerTwoslash({
        twoslashOptions: {
          compilerOptions: {
            strict: true,
            moduleResolution: ts.ModuleResolutionKind.Bundler,
            paths: {
              vite: [fileURLToPath(new URL('../node_modules/vite', import.meta.url))],
              ...Object.fromEntries(
                Object.entries(PACKAGE_SOURCES).map(([name, source]) => [name, [source]]),
              ),
            },
          },
        },
      }),
    ],
    config(md) {
      md.use(groupIconMdPlugin)
    },
  },

  vite: {
    plugins: [groupIconVitePlugin(), markdownPagesPlugin(SITE_URL)],
    resolve: {
      dedupe: ['vue', 'vue-router'],
      alias: PACKAGE_SOURCES,
    },
  },
})

function packageSource(path: string): string {
  return fileURLToPath(new URL(`../../packages/usewagen/src/${path}`, import.meta.url))
}

function apiSidebar(): Array<DefaultTheme.SidebarItem> {
  if (!existsSync(API_SIDEBAR_FILE)) return []

  const modules: Array<DefaultTheme.SidebarItem> = JSON.parse(
    readFileSync(API_SIDEBAR_FILE, 'utf8'),
  )
  return modules.flatMap(module => [
    { ...module, items: module.items?.filter(item => !isModule(item)) },
    ...(module.items ?? [])
      .filter(isModule)
      .map(item => ({ ...item, text: `${module.text}/${item.text}` })),
  ])
}
