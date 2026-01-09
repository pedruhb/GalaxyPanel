import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  linkActiveClass: 'active',
  linkExactActiveClass: 'active',
  routes: [
    // ===== ROTA RAIZ =====
    {
      path: '/',
      component: () => import('@/layouts/ClientLayout.vue'),
      meta: { requiresAuth: true, userType: 'client' },
      children: [
        {
          path: '',
          redirect: '/dashboard'
        },
        {
          path: 'dashboard',
          name: 'ClientDashboard',
          component: () => import('@/views/user/Dashboard.vue'),
          meta: { title: 'GalaxyPanel - Dashboard', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'emulator/manage',
          name: 'EmulatorManage',
          component: () => import('@/views/user/emulator/Manage.vue'),
          meta: { title: 'GalaxyPanel - Gerenciamento do Emulador', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'emulator/plugins',
          name: 'EmulatorPlugins',
          component: () => import('@/views/user/emulator/Plugins.vue'),
          meta: { title: 'GalaxyPanel - Gerenciamento de Plugins', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'emulator/settings',
          name: 'EmulatorSettings',
          component: () => import('@/views/user/emulator/Settings.vue'),
          meta: { title: 'GalaxyPanel - Configurações do Emulador', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'emulator/texts',
          name: 'EmulatorTexts',
          component: () => import('@/views/user/emulator/Texts.vue'),
          meta: { title: 'GalaxyPanel - Edição de Textos', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'reinstall/cms',
          name: 'ReinstallCMS',
          component: () => import('@/views/user/reinstall/CMS.vue'),
          meta: { title: 'GalaxyPanel - Reinstalar CMS', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'reinstall/database',
          name: 'ReinstallDatabase',
          component: () => import('@/views/user/reinstall/Database.vue'),
          meta: { title: 'GalaxyPanel - Reinstalar Banco de Dados', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'reinstall/emulator',
          name: 'ReinstallEmulator',
          component: () => import('@/views/user/reinstall/Emulator.vue'),
          meta: { title: 'GalaxyPanel - Reinstalar Emulador', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'logs/chats',
          name: 'LogsChats',
          component: () => import('@/views/user/logs/Chats.vue'),
          meta: { title: 'GalaxyPanel - Logs de Conversas', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'logs/console',
          name: 'LogsConsole',
          component: () => import('@/views/user/logs/Console.vue'),
          meta: { title: 'GalaxyPanel - Logs de Console', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'users',
          name: 'Users',
          component: () => import('@/views/user/Users.vue'),
          meta: { title: 'GalaxyPanel - Gestão de Usuários', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'badges',
          name: 'Badges',
          component: () => import('@/views/user/Badges.vue'),
          meta: { title: 'GalaxyPanel - Gestão de Emblemas', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'logs',
          name: 'Logs',
          component: () => import('@/views/user/Logs.vue'),
          meta: { title: 'GalaxyPanel - Logs de Atividade', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'manage/api',
          name: 'API',
          component: () => import('@/views/user/API.vue'),
          meta: { title: 'GalaxyPanel - API de Integração', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'manage/files',
          name: 'ManageFiles',
          component: () => import('@/views/user/manage/Files.vue'),
          meta: { title: 'GalaxyPanel - Gerenciador de Arquivos', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'manage/database',
          name: 'ManageDatabase',
          component: () => import('@/views/user/manage/Database.vue'),
          meta: { title: 'GalaxyPanel - Gestão de Banco de Dados', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'manage/domains',
          name: 'ManageDomains',
          component: () => import('@/views/user/manage/Domains.vue'),
          meta: { title: 'GalaxyPanel - Gestão de Domínios', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'manage/password',
          name: 'ManagePassword',
          component: () => import('@/views/user/manage/Password.vue'),
          meta: { title: 'GalaxyPanel - Alterar Senha', requiresAuth: true, userType: 'client' }
        },
        {
          path: 'manage/backups',
          name: 'ManageBackups',
          component: () => import('@/views/user/manage/Backups.vue'),
          meta: { title: 'GalaxyPanel - Gestão de Backups', requiresAuth: true, userType: 'client' }
        }
      ]
    },

    // ===== ROTAS DE AUTENTICAÇÃO =====
    {
      path: '/login',
      name: 'ClientLogin',
      component: () => import('@/views/auth/ClientLogin.vue'),
      meta: { title: 'GalaxyPanel - Login', layout: 'auth' }
    },
    {
      path: '/admin/login',
      name: 'AdminLogin',
      component: () => import('@/views/auth/AdminLogin.vue'),
      meta: { title: 'GalaxyPanel ADM - Login', layout: 'auth' }
    },
    {
      path: '/reseller/login',
      name: 'ResellerLogin',
      component: () => import('@/views/auth/ResellerLogin.vue'),
      meta: { title: 'GalaxyPanel REV - Login', layout: 'auth' }
    },
    {
      path: '/forgot-password',
      name: 'ForgotPassword',
      component: () => import('@/views/auth/ForgotPassword.vue'),
      meta: { title: 'GalaxyPanel - Esqueceu a Senha', layout: 'auth' }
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
          meta: { title: 'GalaxyPanel ADM - Dashboard', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'servers',
          name: 'AdminServers',
          component: () => import('@/views/admin/ServersList.vue'),
          meta: { title: 'GalaxyPanel ADM - Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'servers/create',
          name: 'AdminServersCreate',
          component: () => import('@/views/admin/ServersCreate.vue'),
          meta: { title: 'GalaxyPanel ADM - Criar Servidor', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'servers/plans',
          name: 'AdminServersPlans',
          component: () => import('@/views/admin/ServersPlans.vue'),
          meta: { title: 'GalaxyPanel ADM - Planos de Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'manage/cms',
          name: 'AdminManageCMS',
          component: () => import('@/views/admin/ManageCMS.vue'),
          meta: { title: 'GalaxyPanel ADM - Gestão de CMS', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'manage/db',
          name: 'AdminManageDB',
          component: () => import('@/views/admin/ManageDB.vue'),
          meta: { title: 'GalaxyPanel ADM - Gestão de Banco', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'resellers',
          name: 'AdminResellers',
          component: () => import('@/views/admin/ResellersList.vue'),
          meta: { title: 'GalaxyPanel ADM - Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'resellers/plans',
          name: 'AdminResellersPlans',
          component: () => import('@/views/admin/ResellersPlans.vue'),
          meta: { title: 'GalaxyPanel ADM - Planos de Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'activity/admin',
          name: 'AdminActivityAdmin',
          component: () => import('@/views/admin/ActivityAdmin.vue'),
          meta: { title: 'GalaxyPanel ADM - Logs de Admin', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'activity/resellers',
          name: 'AdminActivityResellers',
          component: () => import('@/views/admin/ActivityResellers.vue'),
          meta: { title: 'GalaxyPanel ADM - Logs de Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'activity/servers',
          name: 'AdminActivityServers',
          component: () => import('@/views/admin/ActivityServers.vue'),
          meta: { title: 'GalaxyPanel ADM - Logs de Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'messages/servers',
          name: 'AdminMessagesServers',
          component: () => import('@/views/admin/MessagesServers.vue'),
          meta: { title: 'GalaxyPanel ADM - Mensagens para Servidores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'messages/resellers',
          name: 'AdminMessagesResellers',
          component: () => import('@/views/admin/MessagesResellers.vue'),
          meta: { title: 'GalaxyPanel ADM - Mensagens para Revendedores', requiresAuth: true, userType: 'admin' }
        },
        {
          path: 'api',
          name: 'AdminAPI',
          component: () => import('@/views/admin/API.vue'),
          meta: { title: 'GalaxyPanel ADM - API & Documentação', requiresAuth: true, userType: 'admin' }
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
          redirect: '/reseller/login'
        },
        {
          path: 'dashboard',
          name: 'ResellerDashboard',
          component: () => import('@/views/resellers/Dashboard.vue'),
          meta: { title: 'GalaxyPanel REV - Dashboard', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'change-password',
          name: 'ResellerChangePassword',
          component: () => import('@/views/resellers/ChangePassword.vue'),
          meta: { title: 'GalaxyPanel REV - Alterar Senha', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'servers',
          name: 'ResellerServers',
          component: () => import('@/views/resellers/ServersList.vue'),
          meta: { title: 'GalaxyPanel REV - Servidores', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'servers/create',
          name: 'ResellerServersCreate',
          component: () => import('@/views/resellers/ServersCreate.vue'),
          meta: { title: 'GalaxyPanel REV - Criar Servidor', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'api',
          name: 'ResellerAPI',
          component: () => import('@/views/resellers/API.vue'),
          meta: { title: 'GalaxyPanel REV - API & Documentação', requiresAuth: true, userType: 'reseller' }
        },
        {
          path: 'messages/servers',
          name: 'ResellerMessagesServers',
          component: () => import('@/views/resellers/MessagesServers.vue'),
          meta: { title: 'GalaxyPanel REV - Mensagens para Servidores', requiresAuth: true, userType: 'reseller' }
        }
      ]
    },


    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('@/views/NotFound.vue'),
      meta: { title: 'GalaxyPanel - Página Não Encontrada', layout: 'auth' }
    }
  ]
})

// Função auxiliar para limpar dados de autenticação baseado na rota atual
const clearAuthData = (path?: string) => {
  const currentPath = path || window.location.pathname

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

// Função para obter token e usuário baseado na rota
const getAuthData = (path: string) => {
  if (path.startsWith('/admin')) {
    const token = localStorage.getItem('admin_auth_token') || sessionStorage.getItem('admin_auth_token')
    const userStr = localStorage.getItem('admin_user') || sessionStorage.getItem('admin_user')
    return { token, userStr }
  } else if (path.startsWith('/reseller')) {
    const token = localStorage.getItem('reseller_auth_token') || sessionStorage.getItem('reseller_auth_token')
    const userStr = localStorage.getItem('reseller_user') || sessionStorage.getItem('reseller_user')
    return { token, userStr }
  } else {
    // Cliente
    const token = localStorage.getItem('client_auth_token') || sessionStorage.getItem('client_auth_token')
    const userStr = localStorage.getItem('client_user') || sessionStorage.getItem('client_user')
    return { token, userStr }
  }
}

// Guard de autenticação
router.beforeEach((to, from, next) => {
  document.title = to.meta?.title as string || 'GalaxyPanel'

  // Scroll to top quando muda de rota (exceto se for anchor)
  if (to.path !== from.path && !to.hash) {
    window.scrollTo(0, 0)
  }

  // Verificar se o usuário está autenticado baseado na rota de destino
  const { token, userStr } = getAuthData(to.path)

  // Páginas públicas - permitir acesso sem autenticação
  const publicPages = ['/login', '/admin/login', '/reseller/login', '/forgot-password']
  const loginPages = ['/login', '/admin/login', '/reseller/login', '/forgot-password']

  if (publicPages.includes(to.path)) {
    // Se está indo para uma página de login, verificar se já está autenticado na área correspondente
    if (loginPages.includes(to.path)) {
      const { token: currentToken, userStr: currentUserStr } = getAuthData(to.path)

      if (currentToken && currentUserStr) {
        try {
          const user = JSON.parse(currentUserStr)
          const userSessionType = user.sessionType || 'client'

          // Se tentando acessar login de uma área onde já está logado, redirecionar para dashboard
          if (to.path === '/admin/login' && userSessionType === 'admin') {
            next('/admin/dashboard')
          } else if (to.path === '/reseller/login' && userSessionType === 'reseller') {
            next('/reseller/dashboard')
          } else if (to.path === '/login' && userSessionType === 'client') {
            next('/dashboard')
          } else {
            next() // Permitir acesso ao login se não estiver logado nesta área
          }
          return
        } catch (error) {
          // Erro ao parsear usuário, continuar normalmente
        }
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
      // Sistema cliente - redirecionar para login cliente
      next('/login')
    }
    return
  }

  // Verificar tipo de usuário e permissões
  try {
    const user = JSON.parse(userStr)

    // Permitir acesso a qualquer área com token válido
    // As verificações de permissões são feitas no backend
    // Isso permite sessões independentes (cliente + admin + revendedor simultaneamente)
    next()
    
    // Verificar token em background (não bloqueia navegação)
    ;(async () => {
      try {
        const axios = (await import('axios')).default
        const response = await axios.get('/auth/verify', {
          baseURL: import.meta.env.VITE_API_URL || 'http://localhost:3000',
          headers: {
            Authorization: `Bearer ${token}`
          },
          timeout: 1000 // Timeout de 1 segundo
        })

        if (!response.data.success) {
          // Token inválido, limpar dados da sessão atual e redirecionar
          const currentPath = router.currentRoute.value.path
          clearAuthData(currentPath)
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
    next('/admin/login')
  }
})

export default router
