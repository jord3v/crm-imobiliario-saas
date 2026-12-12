import { createRouter, createWebHistory, type RouteRecordRaw } from 'vue-router'
import type { UserRole } from '@crm/shared'
import { useAuthStore } from '@/stores/auth'
import { useToastStore } from '@/stores/toast'

declare module 'vue-router' {
  interface RouteMeta {
    roles?: UserRole[]
    public?: boolean
  }
}

const ALL: UserRole[] = ['platform_admin', 'admin', 'corretor', 'assistente']
const ADMINS: UserRole[] = ['platform_admin', 'admin']
const PLATFORM: UserRole[] = ['platform_admin']

const routes: RouteRecordRaw[] = [
  { path: '/login', name: 'login', meta: { public: true }, component: () => import('@/views/LoginView.vue') },
  { path: '/setup', name: 'setup', meta: { public: true }, component: () => import('@/views/SetupView.vue') },
  { path: '/', name: 'dashboard', meta: { roles: ALL }, component: () => import('@/views/DashboardView.vue') },
  { path: '/users', name: 'users', meta: { roles: ADMINS }, component: () => import('@/views/UsersView.vue') },
  { path: '/users/new', name: 'users-new', meta: { roles: ADMINS }, component: () => import('@/views/UserFormView.vue') },
  { path: '/users/:id/edit', name: 'users-edit', meta: { roles: ADMINS }, component: () => import('@/views/UserFormView.vue') },
  { path: '/tenants', name: 'tenants', meta: { roles: PLATFORM }, component: () => import('@/views/TenantsView.vue') },
  { path: '/tenants/new', name: 'tenants-new', meta: { roles: PLATFORM }, component: () => import('@/views/TenantFormView.vue') },
  { path: '/tenants/:id/edit', name: 'tenants-edit', meta: { roles: PLATFORM }, component: () => import('@/views/TenantFormView.vue') },
  { path: '/plans', name: 'plans', meta: { roles: PLATFORM }, component: () => import('@/views/PlansView.vue') },
  { path: '/plans/new', name: 'plans-new', meta: { roles: PLATFORM }, component: () => import('@/views/PlanFormView.vue') },
  { path: '/plans/:id/edit', name: 'plans-edit', meta: { roles: PLATFORM }, component: () => import('@/views/PlanFormView.vue') },
  { path: '/audit-logs', name: 'audit-logs', meta: { roles: ADMINS }, component: () => import('@/views/AuditView.vue') },
  { path: '/settings', name: 'settings', meta: { roles: ALL }, component: () => import('@/views/SettingsView.vue') },
  { path: '/:pathMatch(.*)*', name: 'not-found', meta: { roles: ALL }, component: () => import('@/views/NotFoundView.vue') },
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

export default router
