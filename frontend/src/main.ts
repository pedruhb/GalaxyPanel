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
  console.log('📤 REQUEST INTERCEPTOR:')
  console.log('   Method:', config.method?.toUpperCase())
  console.log('   Original URL:', config.url)
  console.log('   Base URL:', config.baseURL)
  console.log('   Full URL:', config.baseURL + config.url)

  // Verificar tokens disponíveis
  const localToken = localStorage.getItem('auth_token')
  const sessionToken = sessionStorage.getItem('auth_token')
  console.log('   localStorage token exists:', !!localToken)
  console.log('   sessionStorage token exists:', !!sessionToken)

  // Adicionar token automaticamente
  const token = localToken || sessionToken
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
    console.log('   ✅ Token added to Authorization header')
  } else {
    console.log('   ❌ No token available')
  }

  // Não modificar URLs de autenticação ou que já estão completas
  if (config.url && (
    config.url.startsWith('http') || // URLs absolutas
    config.url.startsWith('/auth/') || // Rotas de auth
    config.url === '/admin/login' || // Login específico
    config.url === '/reseller/login' ||
    config.url === '/login'
  )) {
    return config // Não modificar
  }

  // Adicionar prefixo correto baseado na rota atual
  const currentPath = window.location.pathname
  let prefix = ''

  if (currentPath.startsWith('/admin') && !config.url?.startsWith('/admin')) {
    prefix = '/admin'
  } else if (currentPath.startsWith('/reseller') && !config.url?.startsWith('/resellers')) {
    prefix = '/resellers' // Backend usa /resellers
  }
  // Para cliente, não adicionar prefixo (rotas na raiz)

  // Adicionar prefixo se necessário
  if (prefix && config.url && !config.url.startsWith(prefix)) {
    config.url = prefix + (config.url.startsWith('/') ? config.url : '/' + config.url)
  }

  return config
})

// Interceptor para logar respostas
axios.interceptors.response.use(
  (response) => {
    console.log('📥 RESPONSE SUCCESS:')
    console.log('   Status:', response.status)
    console.log('   Method:', response.config.method?.toUpperCase())
    console.log('   URL:', response.config.url)
    console.log('   Response data:', JSON.stringify(response.data, null, 2))
    return response
  },
  (error) => {
    console.error('❌ RESPONSE ERROR:')
    console.error('   Status:', error.response?.status)
    console.error('   Method:', error.config?.method?.toUpperCase())
    console.error('   URL:', error.config?.url)
    console.error('   Error message:', error.message)
    if (error.response?.data) {
      console.error('   Response data:', JSON.stringify(error.response.data, null, 2))
    }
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
