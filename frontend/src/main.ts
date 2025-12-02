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
const apiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000'
console.log('🌐 MAIN: Configurando API URL:', apiUrl)
axios.defaults.baseURL = apiUrl
axios.defaults.headers.common['Content-Type'] = 'application/json'

// Interceptor para adicionar token automaticamente
axios.interceptors.request.use((config) => {
  console.log('📤 REQUEST:', config.method?.toUpperCase(), config.url, 'to', config.baseURL)
  const token = localStorage.getItem('auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Interceptor para logar respostas
axios.interceptors.response.use(
  (response) => {
    console.log('📥 RESPONSE:', response.status, response.config.method?.toUpperCase(), response.config.url)
    return response
  },
  (error) => {
    console.error('❌ REQUEST ERROR:', error.response?.status, error.config?.method?.toUpperCase(), error.config?.url, error.message)
    return Promise.reject(error)
  }
)

console.log('🚀 GalaxyServers Main.ts loaded!')
console.log('🔗 API Base URL:', axios.defaults.baseURL)

const app = createApp(App)
console.log('🌟 App created:', app)

app.use(router)
console.log('🛸 Router configured')

app.mount('#app')
console.log('✨ GalaxyServers App mounted successfully!')
