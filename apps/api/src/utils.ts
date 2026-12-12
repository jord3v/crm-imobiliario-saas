import type { Context } from 'hono'
import type { z } from 'zod'
import type { Env } from './env.js'

export const nowIso = () => new Date().toISOString()
export const newId = () => crypto.randomUUID()

export function slugify(name: string): string {
  const slug = name
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
  return slug || 'imobiliaria'
}

export function parseBody<T>(c: Context<Env>, schema: z.ZodType<T>, body: unknown) {
  const result = schema.safeParse(body)
  if (!result.success) {
    const first = result.error.issues[0]
    const field = first?.path.join('.')
    return {
      error: c.json(
        {
          error: {
            message: field
              ? `Dados inválidos — ${field}: ${first.message}`
              : 'Dados inválidos',
          },
        },
        400,
      ),
    }
  }
  return { data: result.data }
}

export async function readJson(c: Context<Env>): Promise<unknown> {
  try {
    return await c.req.json()
  } catch {
    return {}
  }
}

export function pagination(c: Context<Env>) {
  const page = Math.max(1, Number(c.req.query('page') ?? 1) || 1)
  const perPage = Math.min(
    100,
    Math.max(1, Number(c.req.query('perPage') ?? c.req.query('per_page') ?? 20) || 20),
  )
  const search = (c.req.query('search') ?? '').trim()
  return { page, perPage, search, offset: (page - 1) * perPage }
}

export const notFound = (c: Context<Env>, label = 'Registro') =>
  c.json({ error: { message: `${label} não encontrado` } }, 404)
export const badRequest = (c: Context<Env>, message: string) =>
  c.json({ error: { message } }, 400)
