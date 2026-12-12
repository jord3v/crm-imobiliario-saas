import { Hono } from 'hono'
import { and, count, eq } from 'drizzle-orm'
import { loginInputSchema, setupInputSchema, type UserPublic } from '@crm/shared'
import {
  LOCKOUT_MINUTES,
  MAX_FAILED_ATTEMPTS,
  hashPassword,
  saltFromHash,
  signToken,
  verifyPasswordOrDummy,
} from '../auth.js'
import { db } from '../db/client.js'
import { tenants, users } from '../db/schema.js'
import type { Env } from '../env.js'
import { getAuthUser } from '../middleware.js'
import { newId, nowIso, parseBody, readJson, slugify } from '../utils.js'

export const authRoutes = new Hono<Env>()

type UserRow = typeof users.$inferSelect

export function publicUser(row: UserRow, tenantName?: string | null): UserPublic {
  return {
    id: row.id,
    tenantId: row.tenantId,
    tenantName: tenantName ?? null,
    name: row.name,
    email: row.email,
    role: row.role,
    active: row.active === 1,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

async function uniqueSlug(database: ReturnType<typeof db>, base: string) {
  let slug = base
  for (let i = 2; ; i++) {
    const [found] = await database
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.slug, slug))
      .limit(1)
    if (!found) return slug
    slug = `${base}-${i}`
  }
}

// Primeira imobiliária + administrador. Só quando ainda não há usuário.
authRoutes.post('/setup', async (c) => {
  const parsed = parseBody(c, setupInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  const database = db(c.env.DB!)
  const [{ value }] = await database.select({ value: count() }).from(users)
  if (value > 0)
    return c.json({ error: { message: 'Já existe um usuário cadastrado' } }, 403)

  const now = nowIso()
  const tenantId = newId()
  const slug = await uniqueSlug(database, slugify(parsed.data.tenantName))
  await database.insert(tenants).values({
    id: tenantId,
    name: parsed.data.tenantName,
    slug,
    status: 'trial',
    planId: null,
    createdAt: now,
    updatedAt: now,
  })
  const passwordHash = await hashPassword(parsed.data.password)
  const userId = newId()
  await database.insert(users).values({
    id: userId,
    tenantId,
    name: parsed.data.adminName,
    email: parsed.data.adminEmail,
    passwordHash,
    salt: saltFromHash(passwordHash),
    role: 'admin',
    active: 1,
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now,
  })
  return c.json(
    {
      data: {
        tenant: { id: tenantId, name: parsed.data.tenantName, slug },
        user: { id: userId, name: parsed.data.adminName, email: parsed.data.adminEmail },
      },
    },
    201,
  )
})

// Login só com e-mail + senha. Se o mesmo e-mail existir em mais de uma
// imobiliária (e a senha conferir em mais de uma), devolve 409 com a
// lista para o front mostrar o seletor. Falha é sempre 401 genérico.
authRoutes.post('/login', async (c) => {
  const parsed = parseBody(c, loginInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  if (!c.env.JWT_SECRET)
    return c.json({ error: { message: 'JWT_SECRET não configurado no servidor' } }, 500)
  const database = db(c.env.DB!)
  const { email, password, tenantSlug } = parsed.data

  let candidates = await database
    .select({ user: users, tenantName: tenants.name, tenantSlug: tenants.slug })
    .from(users)
    .leftJoin(tenants, eq(users.tenantId, tenants.id))
    .where(eq(users.email, email))
  if (tenantSlug)
    candidates = candidates.filter((row) => row.tenantSlug === tenantSlug)

  const generic = () =>
    c.json({ error: { message: 'E-mail ou senha inválidos' } }, 401)

  if (candidates.length === 0) {
    await verifyPasswordOrDummy(password, null)
    return generic()
  }

  const now = Date.now()
  const matches: typeof candidates = []
  for (const row of candidates) {
    const locked =
      row.user.lockedUntil !== null && new Date(row.user.lockedUntil).getTime() > now
    const ok = await verifyPasswordOrDummy(password, row.user.passwordHash)
    if (ok && row.user.active === 1 && !locked) {
      matches.push(row)
    } else if (!locked) {
      const attempts = row.user.failedAttempts + 1
      await database
        .update(users)
        .set({
          failedAttempts: attempts,
          lockedUntil:
            attempts >= MAX_FAILED_ATTEMPTS
              ? new Date(now + LOCKOUT_MINUTES * 60_000).toISOString()
              : row.user.lockedUntil,
          updatedAt: nowIso(),
        })
        .where(eq(users.id, row.user.id))
    }
  }

  if (matches.length === 0) return generic()
  if (matches.length > 1 && !tenantSlug) {
    return c.json(
      {
        error: { message: 'Escolha a imobiliária para entrar' },
        data: {
          tenants: matches
            .filter((row) => row.tenantSlug)
            .map((row) => ({ name: row.tenantName, slug: row.tenantSlug })),
        },
      },
      409,
    )
  }

  const chosen = matches[0]
  await database
    .update(users)
    .set({ failedAttempts: 0, lockedUntil: null, updatedAt: nowIso() })
    .where(eq(users.id, chosen.user.id))
  const token = await signToken(c.env.JWT_SECRET, {
    sub: chosen.user.id,
    tenantId: chosen.user.tenantId,
    name: chosen.user.name,
    email: chosen.user.email,
    role: chosen.user.role,
  })
  return c.json({
    data: { token, user: publicUser(chosen.user, chosen.tenantName) },
  })
})

authRoutes.get('/me', async (c) => {
  const auth = getAuthUser(c)
  const database = db(c.env.DB!)
  const [row] = await database
    .select({ user: users, tenant: tenants })
    .from(users)
    .leftJoin(tenants, eq(users.tenantId, tenants.id))
    .where(and(eq(users.id, auth.sub)))
    .limit(1)
  if (!row || row.user.active !== 1)
    return c.json({ error: { message: 'Não autenticado' } }, 401)
  return c.json({
    data: {
      user: publicUser(row.user, row.tenant?.name ?? null),
      tenant: row.tenant
        ? {
            id: row.tenant.id,
            name: row.tenant.name,
            slug: row.tenant.slug,
            status: row.tenant.status,
            planId: row.tenant.planId,
            createdAt: row.tenant.createdAt,
            updatedAt: row.tenant.updatedAt,
          }
        : null,
    },
  })
})
