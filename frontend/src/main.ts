import { createApp } from 'vue'
import { createRouter, createWebHistory } from 'vue-router'
import axios from 'axios'
import App from './App.vue'
import router from './router'

// Importar estilos
import './style.css'
import './tailwind.css'

// Importar Font Awesome
import '@fortawesome/fontawesome-free/css/all.css'

// Configurar Axios globalmente
axios.defaults.baseURL = import.meta.env.VITE_API_URL || 'http://localhost:5173' // CORRIGIDO: porta do backend
axios.defaults.headers.common['Content-Type'] = 'application/json'

// Interceptor para adicionar token automaticamente
axios.interceptors.request.use((config) => {
  const token = localStorage.getItem('auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

console.log('🚀 GalaxyServers Main.ts loaded!')
console.log('🔗 API Base URL:', axios.defaults.baseURL)

const app = createApp(App)
console.log('🌟 App created:', app)

app.use(router)
console.log('🛸 Router configured')

app.mount('#app')
console.log('✨ GalaxyServers App mounted successfully!')
