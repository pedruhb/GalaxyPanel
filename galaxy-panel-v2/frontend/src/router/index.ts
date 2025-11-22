import { createRouter, createWebHistory } from 'vue-router'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      redirect: '/dashboard'
    },
    {
      path: '/',
      component: () => import('@/layouts/AdminLayout.vue'),
      children: [
        {
          path: 'dashboard',
          name: 'Dashboard',
          component: () => import('@/views/Dashboard.vue'),
          meta: { title: 'Principal' }
        },
        {
          path: 'hotels',
          name: 'Hotels',
          meta: { title: 'Hotéis' },
          children: [
            {
              path: 'create',
              name: 'CreateHotel',
              component: () => import('@/views/hotels/CreateHotel.vue'),
              meta: { title: 'Criar Hotel' }
            },
            {
              path: 'list',
              name: 'HotelList',
              component: () => import('@/views/hotels/HotelList.vue'),
              meta: { title: 'Lista de Hotéis' }
            }
          ]
        },
        {
          path: '/cms',
          name: 'CMS',
          meta: { title: 'CMS' },
          children: [
            {
              path: 'create',
              name: 'CreateCMS',
              component: () => import('@/views/cms/CreateCMS.vue'),
              meta: { title: 'Adicionar CMS' }
            },
            {
              path: 'list',
              name: 'CMSList',
              component: () => import('@/views/cms/CMSList.vue'),
              meta: { title: 'Gerenciar CMS' }
            }
          ]
        },
        {
          path: '/resellers',
          name: 'Resellers',
          meta: { title: 'Revendedores' },
          children: [
            {
              path: 'plans',
              name: 'ResellerPlans',
              component: () => import('@/views/resellers/ResellerPlans.vue'),
              meta: { title: 'Planos de Revendedor' }
            },
            {
              path: 'accounts',
              name: 'ResellerAccounts',
              component: () => import('@/views/resellers/ResellerAccounts.vue'),
              meta: { title: 'Contas de Revendedor' }
            },
            {
              path: 'dashboard',
              name: 'ResellerDashboard',
              component: () => import('@/views/resellers/ResellerDashboard.vue'),
              meta: { title: 'Dashboard do Revendedor' }
            }
          ]
        },
        {
          path: '/moderation',
          name: 'Moderation',
          meta: { title: 'Moderação' },
          children: [
            {
              path: 'bans',
              name: 'ModerationBans',
              component: () => import('@/views/moderation/BansList.vue'),
              meta: { title: 'Lista de Bans' }
            },
            {
              path: 'mutes',
              name: 'ModerationMutes',
              component: () => import('@/views/moderation/MutesList.vue'),
              meta: { title: 'Lista de Mutes' }
            },
            {
              path: 'kicks',
              name: 'ModerationKicks',
              component: () => import('@/views/moderation/KicksList.vue'),
              meta: { title: 'Lista de Kicks' }
            }
          ]
        },
        {
          path: '/filters',
          name: 'Filters',
          component: () => import('@/views/filters/FiltersList.vue'),
          meta: { title: 'Filtros de Palavras' }
        },
        {
          path: '/users',
          name: 'Users',
          meta: { title: 'Gerenciamento de Usuários' },
          children: [
            {
              path: 'list',
              name: 'UserList',
              component: () => import('@/views/users/UserList.vue'),
              meta: { title: 'Lista de Usuários' }
            },
            {
              path: 'staff',
              name: 'StaffList',
              component: () => import('@/views/users/StaffList.vue'),
              meta: { title: 'Lista de Staff' }
            },
            {
              path: 'rooms',
              name: 'RoomList',
              component: () => import('@/views/users/RoomList.vue'),
              meta: { title: 'Lista de Quartos' }
            }
          ]
        },
            {
              path: '/mobis',
              name: 'Mobis',
              component: () => import('@/views/mobis/MobisList.vue'),
              meta: { title: 'Gerenciamento de Mobis' }
            },
            {
              path: '/audit',
              name: 'AuditLogs',
              component: () => import('@/views/admin/AuditLogs.vue'),
              meta: { title: 'Logs de Auditoria' }
            }
      ]
    },
    {
      path: '/login',
      name: 'Login',
      component: () => import('@/views/auth/Login.vue'),
      meta: { title: 'Login', layout: 'auth' }
    }
  ]
})

router.beforeEach((to, route) => {
  document.title = `${to.meta?.title || 'GalaxyPanel'} - GalaxyPanel Admin`
})

export default router
