import type { Context } from 'hono'
import type { Db } from './db/client.js'
import { auditLogs } from './db/schema.js'
import type { Env } from './env.js'
import { getAuthUser } from './middleware.js'
import { newId, nowIso } from './utils.js'

export async function audit(
  c: Context<Env>,
  database: Db,
  action: 'create' | 'update' | 'delete',
  entity: string,
  entityId: string,
  tenantId?: string | null,
) {
  const user = getAuthUser(c)
  await database.insert(auditLogs).values({
    id: newId(),
    tenantId: tenantId === undefined ? user.tenantId : tenantId,
    userId: user.sub,
    userName: user.name,
    action,
    entity,
    entityId,
    createdAt: nowIso(),
  })
}
