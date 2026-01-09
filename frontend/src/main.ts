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

// Interceptor para adicionar token automaticamente e prefixo correto
axios.interceptors.request.use((config) => {
  // Adicionar token automaticamente
  const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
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
        
        // Limpar dados de autenticação
        localStorage.removeItem('auth_token')
        localStorage.removeItem('admin_token')
        localStorage.removeItem('admin_user')
        sessionStorage.removeItem('auth_token')
        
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