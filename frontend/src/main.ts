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

// Interceptor para adicionar token automaticamente e prefixo correto
axios.interceptors.request.use((config) => {
  console.log('📤 REQUEST:', config.method?.toUpperCase(), config.url, 'to', config.baseURL)

  // Adicionar token automaticamente
  const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Adicionar prefixo correto baseado na rota atual
  const currentPath = window.location.pathname
  let prefix = ''

  if (currentPath.startsWith('/admin')) {
    prefix = '/admin'
  } else if (currentPath.startsWith('/reseller')) {
    prefix = '/resellers' // Backend usa /resellers
  } else if (currentPath.startsWith('/dashboard') || currentPath === '/' || currentPath.match(/^\/(emulator|reinstall|logs|users|badges|manage)/)) {
    prefix = '' // Cliente usa rotas na raiz
  }

  // Adicionar prefixo se não estiver presente e não for uma rota absoluta
  if (prefix && config.url && !config.url.startsWith('http') && !config.url.startsWith(prefix)) {
    // Remover barra inicial se existir no prefixo para evitar double slash
    const cleanPrefix = prefix.startsWith('/') ? prefix : '/' + prefix
    config.url = cleanPrefix + (config.url.startsWith('/') ? config.url : '/' + config.url)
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
