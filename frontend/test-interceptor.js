// Script para testar o interceptor do axios
const axios = require('axios');

// Simular a configuração do axios como no main.ts
const apiUrl = process.env.VITE_API_URL || 'http://localhost:3000'
axios.defaults.baseURL = apiUrl

// Simular o interceptor
axios.interceptors.request.use((config) => {
  console.log('📤 REQUEST:', config.method?.toUpperCase(), config.url, 'to', config.baseURL)

  // Simular token (não temos na verdade)
  const token = null // Simular sem token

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

  // Simular rota atual como /admin/login
  const currentPath = '/admin/login' // Simular que estamos na página de login
  let prefix = ''

  if (currentPath.startsWith('/admin') && !config.url?.startsWith('/admin')) {
    prefix = '/admin'
  } else if (currentPath.startsWith('/reseller') && !config.url?.startsWith('/resellers')) {
    prefix = '/resellers'
  }

  // Adicionar prefixo se necessário
  if (prefix && config.url && !config.url.startsWith(prefix)) {
    config.url = prefix + (config.url.startsWith('/') ? config.url : '/' + config.url)
  }

  return config
})

// Testes
async function testInterceptor() {
  console.log('🧪 Testando interceptor...\n')

  // Teste 1: Login admin (deve manter /admin/login)
  console.log('Teste 1: Login admin')
  const config1 = { method: 'POST', url: '/admin/login' }
  const result1 = await axios.interceptors.request.handlers[0].fulfilled(config1)
  console.log('Resultado:', result1.url, '\n')

  // Teste 2: Dashboard admin (deve adicionar /admin)
  console.log('Teste 2: Dashboard admin')
  const config2 = { method: 'GET', url: '/dashboard' }
  const result2 = await axios.interceptors.request.handlers[0].fulfilled(config2)
  console.log('Resultado:', result2.url, '\n')

  // Teste 3: API call (deve adicionar /admin)
  console.log('Teste 3: API call')
  const config3 = { method: 'GET', url: '/stats' }
  const result3 = await axios.interceptors.request.handlers[0].fulfilled(config3)
  console.log('Resultado:', result3.url, '\n')

  console.log('✅ Testes concluídos')
}

testInterceptor().catch(console.error)
