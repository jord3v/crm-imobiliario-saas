import { Hono } from 'hono'
import { cors } from 'hono/cors'
import { verify } from 'hono/jwt'
import type { Env } from './env.js'
import { authRoutes } from './routes/auth.js'
import {
  auditRoutes,
  planRoutes,
  summaryRoutes,
  tenantRoutes,
  userRoutes,
} from './routes/resources.js'

const app = new Hono<Env>()

app.use('*', async (c, next) => {
  await next()
  c.header('X-Content-Type-Options', 'nosniff')
  c.header('X-Frame-Options', 'DENY')
  c.header('Referrer-Policy', 'no-referrer')
})

// CORS: front configurado + localhost do desenvolvimento.
app.use(
  '*',
  cors({
    origin: (origin, c) => {
      const allowed = [
        c.env.FRONT_URL,
        'http://localhost:5173',
        'http://127.0.0.1:5173',
      ].filter(Boolean)
      return origin && allowed.includes(origin) ? origin : null
    },
    allowMethods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
    allowHeaders: ['Authorization', 'Content-Type'],
  }),
)

app.get('/health', (c) =>
  c.json({ ok: true, service: 'crm-imobiliario-saas-api', db: c.env.DB ? 'd1' : 'missing' }),
)
app.get('/api/health', (c) =>
  c.json({ ok: true, service: 'crm-imobiliario-saas-api', db: c.env.DB ? 'd1' : 'missing' }),
)

// JWT em tudo, exceto login/setup (públicos). /me exige token.
app.use('/api/*', async (c, next) => {
  const path = c.req.path
  if (path === '/api/auth/login' || path === '/api/auth/setup') return next()
  if (!c.env.JWT_SECRET)
    return c.json({ error: { message: 'JWT_SECRET não configurado no servidor' } }, 500)
  const header = c.req.header('Authorization') ?? ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : ''
  if (!token) return c.json({ error: { message: 'Não autenticado' } }, 401)
  try {
    const payload = await verify(token, c.env.JWT_SECRET, 'HS256')
    c.set('user', {
      sub: String(payload.sub),
      tenantId: (payload.tenantId as string | null) ?? null,
      name: String(payload.name ?? ''),
      email: String(payload.email ?? ''),
      role: payload.role as never,
    })
  } catch {
    return c.json({ error: { message: 'Não autenticado' } }, 401)
  }
  return next()
})

app.route('/api/auth', authRoutes)

app.route('/api/tenants', tenantRoutes)
app.route('/api/plans', planRoutes)
app.route('/api/users', userRoutes)
app.route('/api/audit-logs', auditRoutes)
app.route('/api/reports/summary', summaryRoutes)

app.notFound((c) => c.json({ error: { message: 'Rota não encontrada' } }, 404))
app.onError((err, c) => {
  const status = 'status' in err ? Number(err.status) : 500
  if (status >= 500) console.error(err)
  return c.json(
    { error: { message: status < 500 ? err.message : 'Erro interno do servidor' } },
    status as never,
  )
})

export default app
