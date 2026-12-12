import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import type { UserRole } from '@crm/shared'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

declare module 'vue-router' {
  interface RouteMeta {
    roles?: UserRole[]
    public?: boolean
    /** Título mostrado na barra superior e na aba do navegador. */
    title?: string
  }
}

const ALL: UserRole[] = ['platform_admin', 'admin', 'corretor', 'assistente']
const ADMINS: UserRole[] = ['platform_admin', 'admin']
const PLATFORM: UserRole[] = ['platform_admin']

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', meta: { title: 'Entrar', public: true }, component: () => import('@/views/LoginView.vue') },
  { path: '/setup', name: 'setup', meta: { title: 'Primeiro acesso', public: true }, component: () => import('@/views/SetupView.vue') },
  { path: '/', name: 'dashboard', meta: { title: 'Painel', roles: ALL }, component: () => import('@/views/DashboardView.vue') },
  { path: '/users', name: 'users', meta: { title: 'Usuários', roles: ADMINS }, component: () => import('@/views/UsersView.vue') },
  { path: '/users/new', name: 'users-new', meta: { title: 'Novo usuário', roles: ADMINS }, component: () => import('@/views/UserFormView.vue') },
  { path: '/users/:id/edit', name: 'users-edit', meta: { title: 'Editar usuário', roles: ADMINS }, component: () => import('@/views/UserFormView.vue') },
  { path: '/tenants', name: 'tenants', meta: { title: 'Imobiliárias', roles: PLATFORM }, component: () => import('@/views/TenantsView.vue') },
  { path: '/tenants/new', name: 'tenants-new', meta: { title: 'Nova imobiliária', roles: PLATFORM }, component: () => import('@/views/TenantFormView.vue') },
  { path: '/tenants/:id/edit', name: 'tenants-edit', meta: { title: 'Editar imobiliária', roles: PLATFORM }, component: () => import('@/views/TenantFormView.vue') },
  { path: '/plans', name: 'plans', meta: { title: 'Planos', roles: PLATFORM }, component: () => import('@/views/PlansView.vue') },
  { path: '/plans/new', name: 'plans-new', meta: { title: 'Novo plano', roles: PLATFORM }, component: () => import('@/views/PlanFormView.vue') },
  { path: '/plans/:id/edit', name: 'plans-edit', meta: { title: 'Editar plano', roles: PLATFORM }, component: () => import('@/views/PlanFormView.vue') },
  { path: '/audit-logs', name: 'audit-logs', meta: { title: 'Auditoria', roles: ADMINS }, component: () => import('@/views/AuditView.vue') },
  { path: '/settings', name: 'settings', meta: { title: 'Configurações', roles: ALL }, component: () => import('@/views/SettingsView.vue') },
  { path: '/:pathMatch(.*)*', name: 'not-found', meta: { title: 'Página não encontrada', roles: ALL }, component: () => import('@/views/NotFoundView.vue') },
]

const router = createRouter({ history: createWebHistory(), routes })

router.beforeEach(async (to) => {
  const auth = useAuthStore()
  if (to.meta.public) {
    if (auth.isAuthenticated && (await auth.me())) return { name: 'dashboard' }
    return true
  }
  if (!auth.isAuthenticated || !(await auth.me())) return { name: 'login' }
  if (to.meta.roles && !auth.can(to.meta.roles)) {
    useToastStore().error('Seu perfil não tem acesso a esta página.')
    return { name: 'dashboard' }
  }
  return true
})

router.afterEach((to) => {
  document.title = to.meta.title ? `${to.meta.title} · CRM Imobiliário` : 'CRM Imobiliário'
})

export default router
