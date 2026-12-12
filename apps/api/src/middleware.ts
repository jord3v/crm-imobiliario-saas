import { HTTPException } from 'hono/http-exception'
import type { Context, Next } from 'hono'
import type { UserRole } from '@crm/shared'
import type { AuthUser, Env } from './env.js'

export function getAuthUser(c: Context<Env>): AuthUser {
  const user = c.get('user')
  if (!user) throw new HTTPException(401, { message: 'Não autenticado' })
  return user
}

/** tenantId vem SÓ do JWT — nunca de body/query. */
export function tenantIdOr403(c: Context<Env>): string {
  const user = getAuthUser(c)
  if (!user.tenantId)
    throw new HTTPException(403, {
      message: 'Esta rota exige um usuário de imobiliária (com tenant)',
    })
  return user.tenantId
}

/**
 * RBAC. platform_admin é superconjunto: passa em qualquer papel, mas o
 * escopo de tenant do JWT continua valendo nas rotas. Rotas só da
 * plataforma declaram apenas 'platform_admin'.
 */
export function requireRole(...roles: UserRole[]) {
  return async (c: Context<Env>, next: Next) => {
    const user = getAuthUser(c)
    if (user.role === 'platform_admin' || roles.includes(user.role)) {
      await next()
      return
    }
    return c.json({ error: { message: 'Acesso restrito a este papel' } }, 403)
  }
}
