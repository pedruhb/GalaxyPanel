// Script de debug completo para testar login admin
const axios = require('axios');

// Configurar axios igual ao frontend
const apiUrl = process.env.VITE_API_URL || 'http://localhost:3000'
axios.defaults.baseURL = apiUrl
axios.defaults.headers.common['Content-Type'] = 'application/json'

// Interceptor igual ao do frontend
axios.interceptors.request.use((config) => {
  console.log('\n📤 FRONTEND REQUEST INTERCEPTOR:')
  console.log('   Method:', config.method?.toUpperCase())
  console.log('   Original URL:', config.url)
  console.log('   Base URL:', config.baseURL)
  console.log('   Full URL:', config.baseURL + config.url)

  // Simular que estamos na página /admin/login
  const currentPath = '/admin/login'
  console.log('   Current Path (simulado):', currentPath)

  // Verificar se deve modificar
  if (config.url && (
    config.url.startsWith('http') ||
    config.url.startsWith('/auth/') ||
    config.url === '/admin/login' ||
    config.url === '/reseller/login' ||
    config.url === '/login'
  )) {
    console.log('   ✅ URL exempted from modification')
    return config
  }

  console.log('   ❌ URL would be modified (but this is login, so should not happen)')
  return config
})

// Interceptor de resposta
axios.interceptors.response.use(
  (response) => {
    console.log('\n📥 FRONTEND RESPONSE SUCCESS:')
    console.log('   Status:', response.status)
    console.log('   Response data:', JSON.stringify(response.data, null, 2))
    return response
  },
  (error) => {
    console.log('\n❌ FRONTEND RESPONSE ERROR:')
    console.log('   Status:', error.response?.status)
    console.log('   Error message:', error.message)
    console.log('   Response data:', JSON.stringify(error.response?.data, null, 2))
    return Promise.reject(error)
  }
)

async function testLogin() {
  console.log('🚀 INICIANDO TESTE DE LOGIN ADMIN')
  console.log('=' .repeat(50))

  try {
    console.log('🎯 Fazendo requisição para /admin/login...')

    const response = await axios.post('/admin/login', {
      username: 'admin',
      password: 'admin123'
    })

    console.log('\n🎉 LOGIN BEM SUCEDIDO!')
    console.log('Token received:', !!response.data?.data?.tokens?.access_token)

  } catch (error) {
    console.log('\n💥 LOGIN FALHOU!')
    console.log('Erro capturado no frontend')
  }

  console.log('\n' + '=' .repeat(50))
  console.log('🏁 TESTE FINALIZADO')
}

testLogin().catch(console.error)
