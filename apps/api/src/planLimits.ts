import { count, eq } from 'drizzle-orm'
import type { Db } from './db/client.js'
import { plans, tenants, users } from './db/schema.js'

export class PlanLimitError extends Error {}

/**
 * Limite de usuários do plano da imobiliária (tenants.plan_id).
 * Sem plano ou max_users nulo = ilimitado. Lança PlanLimitError (403).
 */
export async function assertWithinUserLimit(database: Db, tenantId: string | null) {
  if (!tenantId) return
  const [tenant] = await database
    .select({ planId: tenants.planId })
    .from(tenants)
    .where(eq(tenants.id, tenantId))
    .limit(1)
  if (!tenant?.planId) return
  const [plan] = await database
    .select()
    .from(plans)
    .where(eq(plans.id, tenant.planId))
    .limit(1)
  if (!plan || plan.maxUsers === null) return
  const [{ value }] = await database
    .select({ value: count() })
    .from(users)
    .where(eq(users.tenantId, tenantId))
  if (value >= plan.maxUsers) {
    throw new PlanLimitError(
      `Limite do plano atingido: esta imobiliária já tem ${value} de ${plan.maxUsers} usuários permitidos pelo plano ${plan.name}. Para cadastrar mais, mude o plano da imobiliária em Administração.`,
    )
  }
}
