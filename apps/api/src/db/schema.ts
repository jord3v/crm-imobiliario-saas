import { index, integer, sqliteTable, text } from 'drizzle-orm/sqlite-core'

// Um único banco D1 multi-tenant: toda tabela de tenant tem tenant_id.
// O isolamento é aplicado na API a partir do JWT, nunca do cliente.

export const plans = sqliteTable('plans', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  slug: text('slug').notNull().unique(),
  maxUsers: integer('max_users'),
  priceCents: integer('price_cents').notNull().default(0),
  active: integer('active').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})

export const tenants = sqliteTable(
  'tenants',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    slug: text('slug').notNull().unique(),
    status: text('status', { enum: ['trial', 'active', 'suspended'] })
      .notNull()
      .default('trial'),
    planId: text('plan_id').references(() => plans.id),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('tenants_plan_idx').on(t.planId)],
)

export const users = sqliteTable(
  'users',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id').references(() => tenants.id),
    name: text('name').notNull(),
    email: text('email').notNull(),
    passwordHash: text('password_hash').notNull(),
    salt: text('salt').notNull().default(''),
    role: text('role', {
      enum: ['platform_admin', 'admin', 'corretor', 'assistente'],
    }).notNull(),
    active: integer('active').notNull().default(1),
    failedAttempts: integer('failed_attempts').notNull().default(0),
    lockedUntil: text('locked_until'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('users_tenant_idx').on(t.tenantId),
    index('users_email_idx').on(t.email),
  ],
)

// Sem FK de propósito: excluir usuário/imobiliária não pode travar na auditoria.
export const auditLogs = sqliteTable(
  'audit_logs',
  {
    id: text('id').primaryKey(),
    tenantId: text('tenant_id'),
    userId: text('user_id'),
    userName: text('user_name'),
    action: text('action').notNull(),
    entity: text('entity').notNull(),
    entityId: text('entity_id'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('audit_tenant_idx').on(t.tenantId), index('audit_created_idx').on(t.createdAt)],
)
