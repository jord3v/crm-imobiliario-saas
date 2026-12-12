// Cliente HTTP da API CRM Imobiliário (Hono + D1).
//
// Contrato assumido com a API (ver apps/api/src/db/schema.ts e
// packages/shared/src/index.ts). A API ainda não tem o src/index.ts
// implementado — as rotas abaixo seguem o padrão REST do CRM
// (jord3v/crm-imobiliario-vue) e precisam existir no back-end:
//
// - POST /api/auth/login   { email, password, tenantSlug? } -> { data: { token, user } }
//   Sem slug: com uma só conta entra direto; com a mesma conta em mais de
//   uma imobiliária, a API devolve 409 com { data: { tenants: [{ name, slug }] } }
//   e o front mostra um seletor de imobiliária (ver LoginView.vue). A senha é
//   sempre verificada antes de qualquer revelação; falha é sempre 401
//   genérico ("E-mail ou senha inválidos").
// - POST /api/auth/setup   { tenantName, tenantSlug?, adminName, adminEmail, password }
// - GET  /api/auth/me     -> { data: { user, tenant } }
// - GET  /api/reports/summary -> { data: { ... } } (campos opcionais, ver types)
// - CRUD /api/<resource>  GET ?page&perPage&search -> { data, total, page, perPage }
//                          (o parser aceita também { items } ou array puro)
//                          POST / GET /:id / PATCH /:id / DELETE /:id
//
// Base:
// - Em produção, VITE_API_URL aponta para https://api.exemplo.com.br.
// - Sem ela (dev), usa o caminho relativo /api: o Vite faz proxy para
//   http://localhost:3001 (ver vite.config.ts).
export const API_BASE = (import.meta.env.VITE_API_URL as string | undefined)?.replace(/\/$/, '') ?? ''

function url(path: string): string {
  return `${API_BASE}${path}`
}

export class ApiError extends Error {
  status: number
  /** Payload extra da API (ex.: no login 409, `{ tenants: [...] }`). */
  data?: unknown
  constructor(status: number, message: string, data?: unknown) {
    super(message)
    this.status = status
    this.data = data
  }
}

/** JWT guardado pela store de auth (localStorage, chave `crm_token`). */
export const TOKEN_KEY = 'crm_token'

export function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

export function saveToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token)
    else localStorage.removeItem(TOKEN_KEY)
  } catch {
    // armazenamento indisponível: segue sem persistir o token
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response
  const token = readToken()
  try {
    res = await fetch(url(path), {
      ...init,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(init?.headers ?? {}),
      },
    })
  } catch {
    throw new ApiError(
      0,
      API_BASE
        ? 'Não foi possível conectar à API. Verifique se a API está no ar e se VITE_API_URL está certa.'
        : 'Não foi possível conectar à API. Verifique se ela está rodando (npm run dev).',
    )
  }
  if (res.status === 401 && !path.startsWith('/api/auth/login')) {
    // Token ausente, inválido ou expirado: limpa a sessão e volta ao login.
    saveToken(null)
    if (window.location.pathname !== '/login' && window.location.pathname !== '/setup') {
      window.location.assign('/login')
    }
    throw new ApiError(401, 'Não autenticado')
  }
  if (!res.ok) {
    let message = `A API respondeu com erro ${res.status}.`
    let data: unknown
    try {
      const body = (await res.json()) as {
        error?: string | { message?: string }
        message?: string
        data?: unknown
      }
      // A API devolve { error: { message } }; antes o objeto era atribuído
      // direto e o banner mostrava "[object Object]".
      if (typeof body.error === 'string') message = body.error
      else if (body.error?.message) message = body.error.message
      else if (body.message) message = body.message
      data = body.data
    } catch {
      // mantém a mensagem genérica
    }
    throw new ApiError(res.status, message, data)
  }
  if (res.status === 204) return undefined as T
  const body = (await res.json()) as unknown
  // A API envolve payloads de objeto único em { data: ... }
  // (ex.: login -> { data: { token, user } }, /me -> { data: { user, tenant } }).
  // Listas voltam como { data: [...], total, page, perPage } — com data array —
  // e NÃO são desembrulhadas, para parseList continuar funcionando.
  if (body && typeof body === 'object' && !Array.isArray(body) && 'data' in body) {
    const data = (body as Record<string, unknown>).data
    if (!Array.isArray(data)) return data as T
  }
  return body as T
}

export interface PageResult<T> {
  data: T[]
  total: number
  page: number
  perPage: number
}

/** Aceita { data, total }, { items, total }, { data, meta: { total } } ou array puro. */
export function parseList<T>(body: unknown): PageResult<T> {
  if (Array.isArray(body)) {
    return { data: body as T[], total: body.length, page: 1, perPage: body.length || 20 }
  }
  const b = (body ?? {}) as Record<string, unknown>
  const data = ((b.data ?? b.items ?? []) as T[]).filter(Boolean)
  const meta = (b.meta ?? {}) as Record<string, unknown>
  const total =
    typeof b.total === 'number'
      ? b.total
      : typeof meta.total === 'number'
        ? meta.total
        : data.length
  const page = typeof b.page === 'number' ? b.page : 1
  const perPage = typeof b.perPage === 'number' ? b.perPage : 20
  return { data, total, page, perPage }
}

export interface ListParams {
  page?: number
  perPage?: number
  search?: string
}

export function listQuery(params: ListParams): string {
  const q = new URLSearchParams()
  if (params.page) q.set('page', String(params.page))
  if (params.perPage) q.set('perPage', String(params.perPage))
  if (params.search) q.set('search', params.search)
  const s = q.toString()
  return s ? `?${s}` : ''
}

export const api = {
  get<T>(path: string): Promise<T> {
    return request<T>(path)
  },
  post<T>(path: string, body: unknown): Promise<T> {
    return request<T>(path, { method: 'POST', body: JSON.stringify(body) })
  },
  patch<T>(path: string, body: unknown): Promise<T> {
    return request<T>(path, { method: 'PATCH', body: JSON.stringify(body) })
  },
  put<T>(path: string, body: unknown): Promise<T> {
    return request<T>(path, { method: 'PUT', body: JSON.stringify(body) })
  },
  del(path: string): Promise<void> {
    return request<void>(path, { method: 'DELETE' })
  },
  /** GET de lista com paginação/busca no servidor. */
  async list<T>(path: string, params: ListParams = {}): Promise<PageResult<T>> {
    const body = await request<unknown>(`${path}${listQuery(params)}`)
    return parseList<T>(body)
  },
}
