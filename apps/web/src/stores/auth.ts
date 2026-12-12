// Store de autenticação — token JWT em localStorage (`crm_token`) e o
// usuário logado. O token vai em `Authorization: Bearer` em cada chamada
// (ver lib/api.ts); com 401 a sessão é limpa e o usuário volta ao login.
import type { LoginInput, SetupInput, Tenant, UserPublic, UserRole } from '@crm/shared'
import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { api, readToken, saveToken } from '@/lib/api'

export interface AuthResponse {
  token: string
  user: UserPublic
  tenant?: Tenant | null
}

export interface MeResponse {
  user: UserPublic
  tenant?: Tenant | null
}

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(readToken())
  const user = ref<UserPublic | null>(null)
  const tenant = ref<Tenant | null>(null)
  const loading = ref(false)
  const error = ref<string | null>(null)

  const isAuthenticated = computed(() => token.value !== null)
  const role = computed<UserRole | null>(() => user.value?.role ?? null)
  const tenantId = computed<string | null>(() => user.value?.tenantId ?? null)
  const isPlatformAdmin = computed(() => role.value === 'platform_admin')

  function can(roles: UserRole[]): boolean {
    if (!role.value) return false
    // platform_admin é superconjunto: além da plataforma (/admin), mantém
    // acesso total aos módulos da própria imobiliária (tenant do JWT). Sem isto,
    // um platform_admin com imobiliária perderia o acesso aos módulos dela.
    if (role.value === 'platform_admin') return true
    return roles.includes(role.value)
  }

  async function login(input: LoginInput): Promise<void> {
    loading.value = true
    error.value = null
    try {
      const res = await api.post<AuthResponse>('/api/auth/login', input)
      token.value = res.token
      user.value = res.user
      tenant.value = res.tenant ?? null
      saveToken(res.token)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao entrar.'
      throw e
    } finally {
      loading.value = false
    }
  }

  async function setup(input: SetupInput): Promise<void> {
    loading.value = true
    error.value = null
    try {
      await api.post<{ user: UserPublic }>('/api/auth/setup', input)
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Falha ao criar a conta.'
      throw e
    } finally {
      loading.value = false
    }
  }

  /** Valida o token guardado e carrega o usuário (GET /api/auth/me). */
  async function me(): Promise<boolean> {
    if (!token.value) return false
    try {
      const res = await api.get<MeResponse>('/api/auth/me')
      user.value = res.user
      tenant.value = res.tenant ?? null
      return true
    } catch {
      token.value = null
      user.value = null
      tenant.value = null
      saveToken(null)
      return false
    }
  }

  async function logout(): Promise<void> {
    // Logout é local: o JWT expira sozinho (8h), sem revogação no servidor.
    token.value = null
    user.value = null
    tenant.value = null
    saveToken(null)
  }

  function clearLocalSession(): void {
    token.value = null
    user.value = null
    tenant.value = null
    saveToken(null)
  }

  return {
    token,
    user,
    tenant,
    loading,
    error,
    isAuthenticated,
    role,
    tenantId,
    isPlatformAdmin,
    can,
    login,
    setup,
    me,
    logout,
    clearLocalSession,
  }
})
