import type { Theme } from 'vitepress'

import TwoslashFloatingVue from '@shikijs/vitepress-twoslash/client'
import DefaultTheme from 'vitepress/theme'
import { h } from 'vue'

import '@shikijs/vitepress-twoslash/style.css'
import 'virtual:group-icons.css'
import './style.css'

import CopyPage from '../components/CopyPage.vue'
import RouteDemo from '../components/RouteDemo.vue'
import StorageDemo from '../components/StorageDemo.vue'

export default {
  extends: DefaultTheme,
  Layout: () =>
    h(DefaultTheme.Layout, null, {
      'doc-before': () => h(CopyPage),
    }),
  enhanceApp({ app }) {
    app.use(TwoslashFloatingVue)
    app.component('RouteDemo', RouteDemo)
    app.component('StorageDemo', StorageDemo)
  },
} satisfies Theme
