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
axios.defaults.baseURL = apiUrl
axios.defaults.headers.common['Content-Type'] = 'application/json'

// Função para obter o token correto baseado na rota atual
const getCurrentToken = () => {
  const currentPath = window.location.pathname

  if (currentPath.startsWith('/admin')) {
    return localStorage.getItem('admin_auth_token') || sessionStorage.getItem('admin_auth_token')
  } else if (currentPath.startsWith('/reseller')) {
    return localStorage.getItem('reseller_auth_token') || sessionStorage.getItem('reseller_auth_token')
  } else {
    // Cliente
    return localStorage.getItem('client_auth_token') || sessionStorage.getItem('client_auth_token')
  }
}

// Função para obter o usuário correto baseado na rota atual
const getCurrentUser = () => {
  const currentPath = window.location.pathname

  if (currentPath.startsWith('/admin')) {
    const userStr = localStorage.getItem('admin_user') || sessionStorage.getItem('admin_user')
    return userStr ? JSON.parse(userStr) : null
  } else if (currentPath.startsWith('/reseller')) {
    const userStr = localStorage.getItem('reseller_user') || sessionStorage.getItem('reseller_user')
    return userStr ? JSON.parse(userStr) : null
  } else {
    // Cliente
    const userStr = localStorage.getItem('client_user') || sessionStorage.getItem('client_user')
    return userStr ? JSON.parse(userStr) : null
  }
}

// Interceptor para adicionar token automaticamente e prefixo correto
axios.interceptors.request.use((config) => {
  // Adicionar token automaticamente baseado na rota atual
  const token = getCurrentToken()
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }

  // Não modificar URLs de autenticação
  if (config.url && (
    config.url.startsWith('http') ||
    config.url.startsWith('/auth/') ||
    config.url === '/admin/login' ||
    config.url === '/reseller/login' ||
    config.url === '/login'
  )) {
    return config
  }

  // Adicionar prefixo correto baseado na rota atual
  const currentPath = window.location.pathname
  let prefix = ''

  if (currentPath.startsWith('/admin') && !config.url?.startsWith('/admin')) {
    prefix = '/admin'
  } else if (currentPath.startsWith('/reseller') && !config.url?.startsWith('/resellers')) {
    prefix = '/resellers'
  }
  // Para rotas do cliente, não adicionar prefixo (elas ficam na raiz)

  // Adicionar prefixo se necessário
  if (prefix && config.url && !config.url.startsWith(prefix)) {
    config.url = prefix + (config.url.startsWith('/') ? config.url : '/' + config.url)
  }

  return config
})

// Função para limpar dados de autenticação baseado na rota atual
const clearCurrentAuthData = () => {
  const currentPath = window.location.pathname

  if (currentPath.startsWith('/admin')) {
    localStorage.removeItem('admin_auth_token')
    localStorage.removeItem('admin_user')
    sessionStorage.removeItem('admin_auth_token')
    sessionStorage.removeItem('admin_user')
  } else if (currentPath.startsWith('/reseller')) {
    localStorage.removeItem('reseller_auth_token')
    localStorage.removeItem('reseller_user')
    sessionStorage.removeItem('reseller_auth_token')
    sessionStorage.removeItem('reseller_user')
  } else {
    // Cliente
    localStorage.removeItem('client_auth_token')
    localStorage.removeItem('client_user')
    sessionStorage.removeItem('client_auth_token')
    sessionStorage.removeItem('client_user')
  }
}

// Interceptor de resposta para tratar erros de autenticação
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    // Verificar se é erro 403 com token inválido ou expirado
    if (error.response?.status === 403) {
      const responseData = error.response?.data
      if (responseData?.success === false &&
          (responseData?.message?.includes('Token inválido') ||
           responseData?.message?.includes('Token expirado') ||
           responseData?.message?.toLowerCase().includes('token inválido') ||
           responseData?.message?.toLowerCase().includes('token expirado'))) {

        console.log('🔒 AXIOS: Token inválido ou expirado, redirecionando para login')

        // Limpar apenas os dados da sessão atual
        clearCurrentAuthData()

        // Determinar rota de login baseado na URL atual
        const currentPath = window.location.pathname
        let loginRoute = '/login'

        if (currentPath.startsWith('/admin')) {
          loginRoute = '/admin/login'
        } else if (currentPath.startsWith('/reseller')) {
          loginRoute = '/reseller/login'
        }

        // Redirecionar para login
        window.location.href = loginRoute
      }
    }

    return Promise.reject(error)
  }
)

const app = createApp(App)
app.use(router)
app.mount('#app')