import type { D1Database } from '@cloudflare/workers-types'
import type { UserRole } from '@crm/shared'

export type AuthUser = {
  sub: string
  tenantId: string | null
  name: string
  email: string
  role: UserRole
}

export type Env = {
  Bindings: {
    DB?: D1Database
    FRONT_URL?: string
    JWT_SECRET?: string
  }
  Variables: { user: AuthUser }
}
