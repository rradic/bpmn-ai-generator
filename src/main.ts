import './assets/main.css'

import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import ui from '@nuxt/ui/vue-plugin'
import App from './App.vue'

// Import pages
import PdfUploadPage from './pages/PdfUploadPage.vue'
import OptimizationPage from './pages/OptimizationPage.vue'

const app = createApp(App)

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'home',
      component: PdfUploadPage
    },
    {
      path: '/optimization',
      name: 'optimization',
      component: OptimizationPage
    }
  ]
})

app.use(router)
app.use(ui)

app.mount('#app')