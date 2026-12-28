// A synthetic application page that puts the dashboard parts side by side: navigation, breadcrumbs, heading,
// tiles, cards, and tabs. react-ui draws the same content in its own dashboard fixture.
import './site.css'
import './dashboard.css'

import { createApp } from 'vue'

import DashboardPage from './DashboardPage.vue'

document.documentElement.classList.toggle('dark', matchMedia('(prefers-color-scheme: dark)').matches)
createApp(DashboardPage).mount('#app')
