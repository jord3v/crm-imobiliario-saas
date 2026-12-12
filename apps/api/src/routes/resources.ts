import { Hono } from 'hono'
import { and, asc, count, desc, eq, like, or } from 'drizzle-orm'
import {
  planInputSchema,
  tenantInputSchema,
  userInputSchema,
  type Plan,
  type Tenant,
} from '@crm/shared'
import { audit } from '../audit.js'
import { hashPassword, saltFromHash } from '../auth.js'
import { db, type Db } from '../db/client.js'
import { auditLogs, plans, tenants, users } from '../db/schema.js'
import type { Env } from '../env.js'
import { getAuthUser, requireRole } from '../middleware.js'
import { PlanLimitError, assertWithinUserLimit } from '../planLimits.js'
import {
  badRequest,
  newId,
  notFound,
  nowIso,
  pagination,
  parseBody,
  readJson,
  slugify,
} from '../utils.js'
import { publicUser } from './auth.js'

const planOut = (row: typeof plans.$inferSelect): Plan => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  maxUsers: row.maxUsers,
  priceCents: row.priceCents,
  active: row.active === 1,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

const tenantOut = (
  row: typeof tenants.$inferSelect,
  planName?: string | null,
): Tenant => ({
  id: row.id,
  name: row.name,
  slug: row.slug,
  status: row.status,
  planId: row.planId,
  planName: planName ?? null,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
})

async function uniqueTenantSlug(database: Db, base: string, ignoreId?: string) {
  let slug = base
  for (let i = 2; ; i++) {
    const [found] = await database
      .select({ id: tenants.id })
      .from(tenants)
      .where(eq(tenants.slug, slug))
      .limit(1)
    if (!found || found.id === ignoreId) return slug
    slug = `${base}-${i}`
  }
}

// ------------------------------------------------------------------ Planos
export const planRoutes = new Hono<Env>()
planRoutes.use('*', requireRole('platform_admin'))

planRoutes.get('/', async (c) => {
  const database = db(c.env.DB!)
  const { page, perPage, search, offset } = pagination(c)
  const where = search ? like(plans.name, `%${search}%`) : undefined
  const rows = await database
    .select()
    .from(plans)
    .where(where)
    .orderBy(asc(plans.priceCents))
    .limit(perPage)
    .offset(offset)
  const [{ value }] = await database.select({ value: count() }).from(plans).where(where)
  return c.json({ data: rows.map(planOut), total: value, page, perPage })
})

planRoutes.get('/:id', async (c) => {
  const database = db(c.env.DB!)
  const [row] = await database
    .select()
    .from(plans)
    .where(eq(plans.id, c.req.param('id')))
    .limit(1)
  if (!row) return notFound(c, 'Plano')
  return c.json({ data: planOut(row) })
})

planRoutes.post('/', async (c) => {
  const parsed = parseBody(c, planInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  const database = db(c.env.DB!)
  const [dupe] = await database
    .select({ id: plans.id })
    .from(plans)
    .where(eq(plans.slug, parsed.data.slug))
    .limit(1)
  if (dupe) return badRequest(c, 'Já existe um plano com este slug')
  const now = nowIso()
  const row = {
    id: newId(),
    name: parsed.data.name,
    slug: parsed.data.slug,
    maxUsers: parsed.data.maxUsers ?? null,
    priceCents: parsed.data.priceCents,
    active: parsed.data.active ? 1 : 0,
    createdAt: now,
    updatedAt: now,
  }
  await database.insert(plans).values(row)
  await audit(c, database, 'create', 'plans', row.id, null)
  return c.json({ data: planOut(row) }, 201)
})

planRoutes.patch('/:id', async (c) => {
  const parsed = parseBody(c, planInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  const database = db(c.env.DB!)
  const id = c.req.param('id')
  const [found] = await database.select().from(plans).where(eq(plans.id, id)).limit(1)
  if (!found) return notFound(c, 'Plano')
  const [dupe] = await database
    .select({ id: plans.id })
    .from(plans)
    .where(eq(plans.slug, parsed.data.slug))
    .limit(1)
  if (dupe && dupe.id !== id) return badRequest(c, 'Já existe um plano com este slug')
  const row = {
    ...found,
    name: parsed.data.name,
    slug: parsed.data.slug,
    maxUsers: parsed.data.maxUsers ?? null,
    priceCents: parsed.data.priceCents,
    active: parsed.data.active ? 1 : 0,
    updatedAt: nowIso(),
  }
  await database.update(plans).set(row).where(eq(plans.id, id))
  await audit(c, database, 'update', 'plans', id, null)
  return c.json({ data: planOut(row) })
})

planRoutes.delete('/:id', async (c) => {
  const database = db(c.env.DB!)
  const id = c.req.param('id')
  const [found] = await database.select().from(plans).where(eq(plans.id, id)).limit(1)
  if (!found) return notFound(c, 'Plano')
  const [{ value }] = await database
    .select({ value: count() })
    .from(tenants)
    .where(eq(tenants.planId, id))
  if (value > 0)
    return badRequest(
      c,
      'Este plano está atribuído a uma imobiliária. Troque o plano dela antes de excluir.',
    )
  await database.delete(plans).where(eq(plans.id, id))
  await audit(c, database, 'delete', 'plans', id, null)
  return c.json({ data: { ok: true } })
})

// ------------------------------------------------------------- Imobiliárias
export const tenantRoutes = new Hono<Env>()
tenantRoutes.use('*', requireRole('platform_admin'))

tenantRoutes.get('/', async (c) => {
  const database = db(c.env.DB!)
  const { page, perPage, search, offset } = pagination(c)
  const where = search ? like(tenants.name, `%${search}%`) : undefined
  const rows = await database
    .select({ tenant: tenants, planName: plans.name })
    .from(tenants)
    .leftJoin(plans, eq(tenants.planId, plans.id))
    .where(where)
    .orderBy(asc(tenants.name))
    .limit(perPage)
    .offset(offset)
  const [{ value }] = await database.select({ value: count() }).from(tenants).where(where)
  return c.json({
    data: rows.map((r) => tenantOut(r.tenant, r.planName)),
    total: value,
    page,
    perPage,
  })
})

tenantRoutes.get('/:id', async (c) => {
  const database = db(c.env.DB!)
  const [row] = await database
    .select({ tenant: tenants, planName: plans.name })
    .from(tenants)
    .leftJoin(plans, eq(tenants.planId, plans.id))
    .where(eq(tenants.id, c.req.param('id')))
    .limit(1)
  if (!row) return notFound(c, 'Imobiliária')
  return c.json({ data: tenantOut(row.tenant, row.planName) })
})

tenantRoutes.post('/', async (c) => {
  const parsed = parseBody(c, tenantInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  const database = db(c.env.DB!)
  if (parsed.data.planId) {
    const [plan] = await database
      .select({ id: plans.id })
      .from(plans)
      .where(eq(plans.id, parsed.data.planId))
      .limit(1)
    if (!plan) return badRequest(c, 'Plano não encontrado')
  }
  const now = nowIso()
  const row = {
    id: newId(),
    name: parsed.data.name,
    slug: await uniqueTenantSlug(database, parsed.data.slug ?? slugify(parsed.data.name)),
    status: parsed.data.status ?? 'trial',
    planId: parsed.data.planId ?? null,
    createdAt: now,
    updatedAt: now,
  }
  await database.insert(tenants).values(row)
  await audit(c, database, 'create', 'tenants', row.id, row.id)
  return c.json({ data: tenantOut(row) }, 201)
})

tenantRoutes.patch('/:id', async (c) => {
  const parsed = parseBody(c, tenantInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  const database = db(c.env.DB!)
  const id = c.req.param('id')
  const [found] = await database.select().from(tenants).where(eq(tenants.id, id)).limit(1)
  if (!found) return notFound(c, 'Imobiliária')
  if (parsed.data.planId) {
    const [plan] = await database
      .select({ id: plans.id })
      .from(plans)
      .where(eq(plans.id, parsed.data.planId))
      .limit(1)
    if (!plan) return badRequest(c, 'Plano não encontrado')
  }
  const row = {
    ...found,
    name: parsed.data.name,
    slug: await uniqueTenantSlug(
      database,
      parsed.data.slug ?? found.slug,
      id,
    ),
    status: parsed.data.status ?? 'trial',
    planId: parsed.data.planId ?? null,
    updatedAt: nowIso(),
  }
  await database.update(tenants).set(row).where(eq(tenants.id, id))
  await audit(c, database, 'update', 'tenants', id, id)
  return c.json({ data: tenantOut(row) })
})

tenantRoutes.delete('/:id', async (c) => {
  const database = db(c.env.DB!)
  const id = c.req.param('id')
  if (getAuthUser(c).tenantId === id)
    return badRequest(c, 'Você não pode excluir a sua própria imobiliária')
  const [found] = await database.select().from(tenants).where(eq(tenants.id, id)).limit(1)
  if (!found) return notFound(c, 'Imobiliária')
  // Sequencial (D1 sem transação interativa): auditoria, usuários, tenant.
  await database.delete(auditLogs).where(eq(auditLogs.tenantId, id))
  await database.delete(users).where(eq(users.tenantId, id))
  await database.delete(tenants).where(eq(tenants.id, id))
  await audit(c, database, 'delete', 'tenants', id, null)
  return c.json({ data: { ok: true } })
})

// ------------------------------------------------------------------ Usuários
export const userRoutes = new Hono<Env>()
userRoutes.use('*', requireRole('admin'))

/** Escopo: admin só enxerga a própria imobiliária; platform_admin, todas. */
function scopeTenant(c: Parameters<typeof getAuthUser>[0]) {
  const auth = getAuthUser(c)
  return auth.role === 'platform_admin' ? null : auth.tenantId
}

userRoutes.get('/', async (c) => {
  const database = db(c.env.DB!)
  const { page, perPage, search, offset } = pagination(c)
  const scope = scopeTenant(c)
  const conds = []
  if (scope) conds.push(eq(users.tenantId, scope))
  if (search)
    conds.push(or(like(users.name, `%${search}%`), like(users.email, `%${search}%`))!)
  const where = conds.length ? and(...conds) : undefined
  const rows = await database
    .select({ user: users, tenantName: tenants.name })
    .from(users)
    .leftJoin(tenants, eq(users.tenantId, tenants.id))
    .where(where)
    .orderBy(asc(users.name))
    .limit(perPage)
    .offset(offset)
  const [{ value }] = await database.select({ value: count() }).from(users).where(where)
  return c.json({
    data: rows.map((r) => publicUser(r.user, r.tenantName)),
    total: value,
    page,
    perPage,
  })
})

userRoutes.get('/:id', async (c) => {
  const database = db(c.env.DB!)
  const scope = scopeTenant(c)
  const [row] = await database
    .select({ user: users, tenantName: tenants.name })
    .from(users)
    .leftJoin(tenants, eq(users.tenantId, tenants.id))
    .where(eq(users.id, c.req.param('id')))
    .limit(1)
  if (!row || (scope && row.user.tenantId !== scope)) return notFound(c, 'Usuário')
  return c.json({ data: publicUser(row.user, row.tenantName) })
})

async function resolveTenantForWrite(
  c: Parameters<typeof getAuthUser>[0],
  database: Db,
  requested: string | null | undefined,
  role: string,
) {
  const auth = getAuthUser(c)
  if (auth.role !== 'platform_admin') {
    if (role === 'platform_admin')
      return { error: 'Só o administrador da plataforma pode criar esse perfil' }
    return { tenantId: auth.tenantId }
  }
  if (role === 'platform_admin') return { tenantId: requested ?? auth.tenantId }
  if (!requested) return { error: 'Selecione a imobiliária do usuário' }
  const [tenant] = await database
    .select({ id: tenants.id })
    .from(tenants)
    .where(eq(tenants.id, requested))
    .limit(1)
  if (!tenant) return { error: 'Imobiliária não encontrada' }
  return { tenantId: requested }
}

userRoutes.post('/', async (c) => {
  const parsed = parseBody(c, userInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  if (!parsed.data.password)
    return badRequest(c, 'Informe a senha do novo usuário (mínimo 8 caracteres)')
  const database = db(c.env.DB!)
  const resolved = await resolveTenantForWrite(
    c,
    database,
    parsed.data.tenantId,
    parsed.data.role,
  )
  if ('error' in resolved) return badRequest(c, resolved.error!)
  const tenantId = resolved.tenantId ?? null

  const dupes = await database
    .select({ id: users.id, tenantId: users.tenantId })
    .from(users)
    .where(eq(users.email, parsed.data.email))
  if (dupes.some((d) => d.tenantId === tenantId))
    return badRequest(c, 'Já existe um usuário com este e-mail nesta imobiliária')

  try {
    await assertWithinUserLimit(database, tenantId)
  } catch (e) {
    if (e instanceof PlanLimitError)
      return c.json({ error: { message: e.message } }, 403)
    throw e
  }

  const now = nowIso()
  const passwordHash = await hashPassword(parsed.data.password)
  const row = {
    id: newId(),
    tenantId,
    name: parsed.data.name,
    email: parsed.data.email,
    passwordHash,
    salt: saltFromHash(passwordHash),
    role: parsed.data.role,
    active: parsed.data.active ? 1 : 0,
    failedAttempts: 0,
    lockedUntil: null,
    createdAt: now,
    updatedAt: now,
  }
  await database.insert(users).values(row)
  await audit(c, database, 'create', 'users', row.id, tenantId)
  return c.json({ data: publicUser(row) }, 201)
})

userRoutes.patch('/:id', async (c) => {
  const parsed = parseBody(c, userInputSchema, await readJson(c))
  if ('error' in parsed) return parsed.error
  const database = db(c.env.DB!)
  const id = c.req.param('id')
  const scope = scopeTenant(c)
  const [found] = await database.select().from(users).where(eq(users.id, id)).limit(1)
  if (!found || (scope && found.tenantId !== scope)) return notFound(c, 'Usuário')
  const resolved = await resolveTenantForWrite(
    c,
    database,
    parsed.data.tenantId ?? found.tenantId,
    parsed.data.role,
  )
  if ('error' in resolved) return badRequest(c, resolved.error!)
  const tenantId = resolved.tenantId ?? null
  const dupes = await database
    .select({ id: users.id, tenantId: users.tenantId })
    .from(users)
    .where(eq(users.email, parsed.data.email))
  if (dupes.some((d) => d.id !== id && d.tenantId === tenantId))
    return badRequest(c, 'Já existe um usuário com este e-mail nesta imobiliária')

  const row = {
    ...found,
    tenantId,
    name: parsed.data.name,
    email: parsed.data.email,
    role: parsed.data.role,
    active: parsed.data.active ? 1 : 0,
    updatedAt: nowIso(),
    ...(parsed.data.password
      ? {
          passwordHash: await hashPassword(parsed.data.password),
          salt: '',
          failedAttempts: 0,
          lockedUntil: null,
        }
      : {}),
  }
  if (parsed.data.password) row.salt = saltFromHash(row.passwordHash)
  await database.update(users).set(row).where(eq(users.id, id))
  await audit(c, database, 'update', 'users', id, tenantId)
  return c.json({ data: publicUser(row) })
})

userRoutes.delete('/:id', async (c) => {
  const database = db(c.env.DB!)
  const id = c.req.param('id')
  if (getAuthUser(c).sub === id)
    return badRequest(c, 'Você não pode excluir o seu próprio usuário')
  const scope = scopeTenant(c)
  const [found] = await database.select().from(users).where(eq(users.id, id)).limit(1)
  if (!found || (scope && found.tenantId !== scope)) return notFound(c, 'Usuário')
  await database.delete(users).where(eq(users.id, id))
  await audit(c, database, 'delete', 'users', id, found.tenantId)
  return c.json({ data: { ok: true } })
})

// ----------------------------------------------------------------- Auditoria
export const auditRoutes = new Hono<Env>()
auditRoutes.use('*', requireRole('admin'))

auditRoutes.get('/', async (c) => {
  const database = db(c.env.DB!)
  const { page, perPage, offset } = pagination(c)
  const scope = scopeTenant(c)
  const where = scope ? eq(auditLogs.tenantId, scope) : undefined
  const rows = await database
    .select()
    .from(auditLogs)
    .where(where)
    .orderBy(desc(auditLogs.createdAt))
    .limit(perPage)
    .offset(offset)
  const [{ value }] = await database
    .select({ value: count() })
    .from(auditLogs)
    .where(where)
  return c.json({ data: rows, total: value, page, perPage })
})

// -------------------------------------------------------------------- Resumo
export const summaryRoutes = new Hono<Env>()
summaryRoutes.get('/', async (c) => {
  const auth = getAuthUser(c)
  const database = db(c.env.DB!)
  // Com tenant no JWT, conta os usuários da própria imobiliária (é o número
  // comparado ao limite do plano); platform_admin sem tenant vê o total.
  const scope = auth.tenantId
  const [{ value: userCount }] = await database
    .select({ value: count() })
    .from(users)
    .where(scope ? eq(users.tenantId, scope) : undefined)
  let tenantName: string | null = null
  let planName: string | null = null
  let maxUsers: number | null = null
  if (auth.tenantId) {
    const [row] = await database
      .select({ tenantName: tenants.name, planName: plans.name, maxUsers: plans.maxUsers })
      .from(tenants)
      .leftJoin(plans, eq(tenants.planId, plans.id))
      .where(eq(tenants.id, auth.tenantId))
      .limit(1)
    tenantName = row?.tenantName ?? null
    planName = row?.planName ?? null
    maxUsers = row?.maxUsers ?? null
  }
  const extra: Record<string, number> = {}
  if (auth.role === 'platform_admin') {
    const [{ value: t }] = await database.select({ value: count() }).from(tenants)
    const [{ value: p }] = await database.select({ value: count() }).from(plans)
    extra.tenants = t
    extra.plans = p
  }
  return c.json({
    data: { users: userCount, tenantName, planName, maxUsers, ...extra },
  })
})
