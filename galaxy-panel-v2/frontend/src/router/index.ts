import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  linkActiveClass: 'active',
  linkExactActiveClass: 'active',
  routes: [
    // ===== ROTAS DE AUTENTICAÇÃO =====
    {
      path: '/admin/login',
      name: 'AdminLogin',
      component: () => import('@/views/auth/AdminLogin.vue'),
      meta: { title: 'Login Administrador', layout: 'auth' }
    },
    {
      path: '/reseller/login',
      name: 'ResellerLogin',
      component: () => import('@/views/auth/ResellerLogin.vue'),
      meta: { title: 'Login Revendedor', layout: 'auth' }
    },
    {
      path: '/forgot-password',
      name: 'ForgotPassword',
      component: () => import('@/views/auth/ForgotPassword.vue'),
      meta: { title: 'Esqueceu a Senha', layout: 'auth' }
    },

    // ===== ROTAS DE ADMIN =====

    {
      path: '/admin',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { requiresAuth: true, userType: 'admin' },
      children: [
        {
          path: '',
          redirect: '/admin/dashboard'
        },
        {
          path: 'dashboard',
          name: 'AdminDashboard',
          component: () => import('@/views/admin/Dashboard.vue'),
          meta: { title: 'Dashboard', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'servers',
          name: 'AdminServers',
          component: () => import('@/views/admin/ServersList.vue'),
          meta: { title: 'Lista de Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'servers/create',
          name: 'AdminServersCreate',
          component: () => import('@/views/admin/ServersCreate.vue'),
          meta: { title: 'Criar Servidor', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'servers/plans',
          name: 'AdminServersPlans',
          component: () => import('@/views/admin/ServersPlans.vue'),
          meta: { title: 'Planos de Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'manage/cms',
          name: 'AdminManageCMS',
          component: () => import('@/views/admin/ManageCMS.vue'),
          meta: { title: 'Gestão de CMS', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'manage/db',
          name: 'AdminManageDB',
          component: () => import('@/views/admin/ManageDB.vue'),
          meta: { title: 'Gestão de Banco', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'resellers',
          name: 'AdminResellers',
          component: () => import('@/views/admin/ResellersList.vue'),
          meta: { title: 'Lista de Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'resellers/plans',
          name: 'AdminResellersPlans',
          component: () => import('@/views/admin/ResellersPlans.vue'),
          meta: { title: 'Planos de Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'activity/admin',
          name: 'AdminActivityAdmin',
          component: () => import('@/views/admin/ActivityAdmin.vue'),
          meta: { title: 'Logs de Admin', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'activity/resellers',
          name: 'AdminActivityResellers',
          component: () => import('@/views/admin/ActivityResellers.vue'),
          meta: { title: 'Logs de Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'activity/servers',
          name: 'AdminActivityServers',
          component: () => import('@/views/admin/ActivityServers.vue'),
          meta: { title: 'Logs de Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'messages/servers',
          name: 'AdminMessagesServers',
          component: () => import('@/views/admin/MessagesServers.vue'),
          meta: { title: 'Mensagens para Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'messages/resellers',
          name: 'AdminMessagesResellers',
          component: () => import('@/views/admin/MessagesResellers.vue'),
          meta: { title: 'Mensagens para Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'api',
          name: 'AdminAPI',
          component: () => import('@/views/admin/API.vue'),
          meta: { title: 'API & Documentação', requiresAuth: true, userType: 'admin' }
        }
      ]
    },

    // ===== ROTAS DE REVENDEDOR =====
    {
      path: '/reseller',
      component: () => import('@/layouts/ResellerLayout.vue'),
      meta: { requiresAuth: true, userType: 'reseller' },
      children: [
        {
          path: '',
          redirect: () => {
            const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
            const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
            if (token && userStr) {
              try {
                const user = JSON.parse(userStr)
                if (user.type === 'reseller') {
                  return '/reseller/dashboard'
                }
              } catch (error) {
                // Erro ao parsear, redirecionar para login
              }
            }
            return '/admin/login'
          }
        },
        {
          path: 'index',
          redirect: () => {
            const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
            const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')
            if (token && userStr) {
              try {
                const user = JSON.parse(userStr)
                if (user.type === 'reseller') {
                  return '/reseller/dashboard'
                }
              } catch (error) {
                // Erro ao parsear, redirecionar para login
              }
            }
            return '/admin/login'
          }
        },
        {
          path: 'dashboard',
          name: 'ResellerDashboard',
          component: () => import('@/views/resellers/Dashboard.vue'),
          meta: { title: 'Dashboard Revendedor', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'change-password',
          name: 'ResellerChangePassword',
          component: () => import('@/views/resellers/ChangePassword.vue'),
          meta: { title: 'Alterar Senha', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'servers',
          name: 'ResellerServers',
          component: () => import('@/views/resellers/ServersList.vue'),
          meta: { title: 'Meus Servidores', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'servers/create',
          name: 'ResellerServersCreate',
          component: () => import('@/views/resellers/ServersCreate.vue'),
          meta: { title: 'Criar Servidor', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'api',
          name: 'ResellerAPI',
          component: () => import('@/views/resellers/API.vue'),
          meta: { title: 'API & Documentação', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'messages/servers',
          name: 'ResellerMessagesServers',
          component: () => import('@/views/resellers/MessagesServers.vue'),
          meta: { title: 'Mensagens para Servidores', requiresAuth: true, userType: 'reseller' }
        }
      ]
    },

    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('@/views/NotFound.vue'),
      meta: { title: 'Página Não Encontrada', layout: 'auth' }
    }
  ]
})

// Função auxiliar para limpar dados de autenticação
const clearAuthData = () => {
  localStorage.removeItem('auth_token')
  localStorage.removeItem('refresh_token')
  localStorage.removeItem('user')
  sessionStorage.removeItem('auth_token')
  sessionStorage.removeItem('refresh_token')
  sessionStorage.removeItem('user')
}

// Guard de autenticação
router.beforeEach((to, from, next) => {
  document.title = `${to.meta?.title || 'GalaxyPanel'} - GalaxyPanel`

  // Verificar se o usuário está autenticado (localStorage ou sessionStorage)
  const token = localStorage.getItem('auth_token') || sessionStorage.getItem('auth_token')
  const userStr = localStorage.getItem('user') || sessionStorage.getItem('user')

  // Páginas públicas - permitir acesso sem autenticação
  const publicPages = ['/admin/login', '/reseller/login', '/forgot-password', '/']
  const loginPages = ['/admin/login', '/reseller/login', '/forgot-password']

  if (publicPages.includes(to.path)) {
    // Se está indo para uma página de login e já está autenticado, redirecionar para dashboard apropriado
    if (loginPages.includes(to.path) && token && userStr) {
      try {
        const user = JSON.parse(userStr)
        if (user.type === 'admin') {
          next('/admin/dashboard')
        } else if (user.type === 'reseller') {
          next('/reseller/dashboard')
        }
        return
      } catch (error) {
        // Erro ao parsear usuário, continuar normalmente
      }
    }
    next()
    return
  }

  // Verificar se o usuário está autenticado
  if (!token || !userStr) {
    // Redirecionar baseado na rota que o usuário tentou acessar
    if (to.path.startsWith('/admin')) {
      next('/admin/login')
    } else if (to.path.startsWith('/reseller')) {
      next('/reseller/login')
    } else {
      // Rota não reconhecida, redirecionar para login admin
      next('/admin/login')
    }
    return
  }

  // Verificar tipo de usuário e permissões
  try {
    const user = JSON.parse(userStr)

    // Verificar se o usuário tem acesso à rota solicitada
    if (to.meta?.userType && to.meta.userType !== user.type) {
      // Usuário não tem acesso à rota, redirecionar para seu dashboard
      if (user.type === 'admin') {
        next('/admin/dashboard')
      } else if (user.type === 'reseller') {
        next('/reseller/dashboard')
      }
      return
    }

    // Permitir navegação imediatamente se houver token
    // Verificação de token será feita em background (não bloqueia navegação)
    next()
    
    // Verificar token em background (não bloqueia navegação)
    ;(async () => {
      try {
        const axios = (await import('axios')).default
        const response = await axios.get('/api/auth/verify', {
          baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
          headers: {
            Authorization: `Bearer ${token}`
          },
          timeout: 1000 // Timeout de 1 segundo
        })

        if (!response.data.success) {
          // Token inválido, limpar dados e redirecionar
          clearAuthData()
          const currentPath = router.currentRoute.value.path
          if (currentPath.startsWith('/admin')) {
            router.replace('/admin/login')
          } else if (currentPath.startsWith('/reseller')) {
            router.replace('/reseller/login')
          } else {
            router.replace('/admin/login')
          }
        }
      } catch (apiError) {
        // Se a API não estiver disponível, permitir acesso se o token existir
        // Isso permite desenvolvimento sem backend
        console.warn('API não disponível, permitindo acesso com token local:', apiError)
      }
    })()
  } catch (error) {
    // Erro ao parsear usuário ou token inválido
    clearAuthData()
    next('/admin/login')
  }
})

export default router
