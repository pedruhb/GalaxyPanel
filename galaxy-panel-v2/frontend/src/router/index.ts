import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  linkActiveClass: 'active',
  linkExactActiveClass: 'active',
  routes: [
    // ===== ROTAS DE AUTENTICAÇÃO =====
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/auth/Login.vue'),
      meta: { title: 'Login Cliente', layout: 'auth' }
    },
    {
      path: '/reseller/login',
      name: 'ResellerLogin',
      component: () => import('@/views/auth/ResellerLogin.vue'),
      meta: { title: 'Login Revendedor', layout: 'auth' }
    },
    {
      path: '/admin/login',
      name: 'AdminLogin',
      component: () => import('@/views/auth/AdminLogin.vue'),
      meta: { title: 'Login Administrador', layout: 'auth' }
    },
    {
      path: '/forgot-password',
      name: 'ForgotPassword',
      component: () => import('@/views/auth/ForgotPassword.vue'),
      meta: { title: 'Esqueceu a Senha', layout: 'auth' }
    },

    // ===== ROTAS DE CLIENTE/USUÁRIO =====
    {
      path: '/',
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { requiresAuth: true, userType: 'user' },
      children: [
        {
          path: '',
          redirect: '/dashboard'
        },
        {
          path: '/dashboard',
          name: 'UserDashboard',
          component: () => import('@/views/user/Dashboard.vue'),
          meta: { title: 'Dashboard', requiresAuth: true, userType: 'user' }
        },
        {
          path: '/hotels',
          name: 'Hotels',
          meta: { title: 'Hotéis', requiresAuth: true, userType: 'user' },
          children: [
            {
              path: 'create',
              name: 'CreateHotel',
              component: () => import('@/views/user/CreateHotel.vue'),
              meta: { title: 'Criar Hotel', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'list',
              name: 'HotelList',
              component: () => import('@/views/user/HotelList.vue'),
              meta: { title: 'Lista de Hotéis', requiresAuth: true, userType: 'user' }
            }
          ]
        },
        {
          path: '/cms',
          name: 'CMS',
          meta: { title: 'CMS', requiresAuth: true, userType: 'user' },
          children: [
            {
              path: 'create',
              name: 'CreateCMS',
              component: () => import('@/views/user/CreateCMS.vue'),
              meta: { title: 'Adicionar CMS', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'list',
              name: 'CMSList',
              component: () => import('@/views/user/CMSList.vue'),
              meta: { title: 'Gerenciar CMS', requiresAuth: true, userType: 'user' }
            }
          ]
        },
        {
          path: '/moderation',
          name: 'Moderation',
          meta: { title: 'Moderação', requiresAuth: true, userType: 'user' },
          children: [
            {
              path: 'bans',
              name: 'ModerationBans',
              component: () => import('@/views/user/BansList.vue'),
              meta: { title: 'Lista de Bans', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'mutes',
              name: 'ModerationMutes',
              component: () => import('@/views/user/MutesList.vue'),
              meta: { title: 'Lista de Mutes', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'kicks',
              name: 'ModerationKicks',
              component: () => import('@/views/user/KicksList.vue'),
              meta: { title: 'Lista de Kicks', requiresAuth: true, userType: 'user' }
            }
          ]
        },
        {
          path: '/filters',
          name: 'Filters',
          component: () => import('@/views/user/FiltersList.vue'),
          meta: { title: 'Filtros de Palavras', requiresAuth: true, userType: 'user' }
        },
        {
          path: '/users',
          name: 'Users',
          meta: { title: 'Gerenciamento de Usuários', requiresAuth: true, userType: 'user' },
          children: [
            {
              path: 'list',
              name: 'UserList',
              component: () => import('@/views/user/UserList.vue'),
              meta: { title: 'Lista de Usuários', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'staff',
              name: 'StaffList',
              component: () => import('@/views/user/StaffList.vue'),
              meta: { title: 'Lista de Staff', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'rooms',
              name: 'RoomList',
              component: () => import('@/views/user/RoomList.vue'),
              meta: { title: 'Lista de Quartos', requiresAuth: true, userType: 'user' }
            }
          ]
        },
        {
          path: '/mobis',
          name: 'Mobis',
          component: () => import('@/views/user/MobisList.vue'),
          meta: { title: 'Gerenciamento de Mobis', requiresAuth: true, userType: 'user' }
        },
        {
          path: '/emulator',
          name: 'Emulator',
          meta: { title: 'Emulador', requiresAuth: true, userType: 'user' },
          children: [
            {
              path: 'manage',
              name: 'EmulatorManage',
              component: () => import('@/views/user/EmulatorManage.vue'),
              meta: { title: 'Gerenciar Emulador', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'plugins',
              name: 'EmulatorPlugins',
              component: () => import('@/views/user/EmulatorPlugins.vue'),
              meta: { title: 'Plugins do Emulador', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'settings',
              name: 'EmulatorSettings',
              component: () => import('@/views/user/EmulatorSettings.vue'),
              meta: { title: 'Configurações do Emulador', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'texts',
              name: 'EmulatorTexts',
              component: () => import('@/views/user/EmulatorTexts.vue'),
              meta: { title: 'Textos do Emulador', requiresAuth: true, userType: 'user' }
            }
          ]
        },
        {
          path: '/reinstall',
          name: 'Reinstall',
          meta: { title: 'Reinstalação', requiresAuth: true, userType: 'user' },
          children: [
            {
              path: 'cms',
              name: 'ReinstallCMS',
              component: () => import('@/views/user/ReinstallCMS.vue'),
              meta: { title: 'Reinstalar CMS', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'database',
              name: 'ReinstallDatabase',
              component: () => import('@/views/user/ReinstallDatabase.vue'),
              meta: { title: 'Reinstalar Banco', requiresAuth: true, userType: 'user' }
            },
            {
              path: 'emulator',
              name: 'ReinstallEmulator',
              component: () => import('@/views/user/ReinstallEmulator.vue'),
              meta: { title: 'Reinstalar Emulador', requiresAuth: true, userType: 'user' }
            }
          ]
        }
      ]
    },

    // ===== ROTAS DE ADMIN =====
    // ===== ROTAS DE LOGIN ADMIN =====
    {
      path: '/admin/login',
      name: 'AdminLogin',
      component: () => import('@/views/auth/AdminLogin.vue'),
      meta: { title: 'Login Administrador', layout: 'auth' }
    },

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
      component: () => import('@/layouts/AdminLayout.vue'),
      meta: { requiresAuth: true, userType: 'reseller' },
      children: [
        {
          path: '',
          redirect: '/reseller/dashboard'
        },
        {
          path: 'dashboard',
          name: 'ResellerDashboard',
          component: () => import('@/views/resellers/ResellerDashboard.vue'),
          meta: { title: 'Dashboard Revendedor', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'plans',
          name: 'ResellerPlans',
          component: () => import('@/views/resellers/ResellerPlans.vue'),
          meta: { title: 'Meus Planos', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'accounts',
          name: 'ResellerAccounts',
          component: () => import('@/views/resellers/ResellerAccounts.vue'),
          meta: { title: 'Minhas Contas', requiresAuth: true, userType: 'reseller' }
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
  const publicPages = ['/login', '/admin/login', '/reseller/login', '/forgot-password', '/']
  const loginPages = ['/login', '/admin/login', '/reseller/login', '/forgot-password']

  if (publicPages.includes(to.path)) {
    // Se está indo para uma página de login e já está autenticado, redirecionar para dashboard apropriado
    if (loginPages.includes(to.path) && token && userStr) {
      try {
        const user = JSON.parse(userStr)
        if (user.type === 'admin') {
          next('/admin/dashboard')
        } else if (user.type === 'reseller') {
          next('/reseller/dashboard')
        } else {
          next('/dashboard')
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
      next('/login')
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
      } else {
        next('/dashboard')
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
            router.replace('/login')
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
    next('/login')
  }
})

export default router
