// Tipos e schemas compartilhados entre front e API.
// Nomes em inglês no código/banco; textos da interface em pt-BR.
import { z } from 'zod'

// Mensagens de validação em pt-BR em todo o sistema.
z.setErrorMap((issue, ctx) => {
  switch (issue.code) {
    case z.ZodIssueCode.invalid_type:
      if (issue.received === 'undefined' || issue.received === 'null')
        return { message: 'Campo obrigatório' }
      return { message: 'Valor inválido' }
    case z.ZodIssueCode.too_small:
      if (issue.type === 'string')
        return {
          message:
            issue.minimum === 1
              ? 'Campo obrigatório'
              : `Informe ao menos ${issue.minimum} caracteres`,
        }
      return { message: `Valor mínimo: ${issue.minimum}` }
    case z.ZodIssueCode.too_big:
      if (issue.type === 'string')
        return { message: `Informe no máximo ${issue.maximum} caracteres` }
      return { message: `Valor máximo: ${issue.maximum}` }
    case z.ZodIssueCode.invalid_string:
      if (issue.validation === 'email') return { message: 'E-mail inválido' }
      if (issue.validation === 'datetime') return { message: 'Data e hora inválidas' }
      if (issue.validation === 'uuid') return { message: 'Identificador inválido' }
      return { message: 'Formato inválido' }
    case z.ZodIssueCode.invalid_enum_value:
      return { message: 'Selecione uma opção válida' }
    default:
      return { message: ctx.defaultError }
  }
})

export const MAX_FAILED_ATTEMPTS = 5
export const LOCKOUT_MINUTES = 15

export const USER_ROLES = ['platform_admin', 'admin', 'corretor', 'assistente'] as const
export type UserRole = (typeof USER_ROLES)[number]
export const USER_ROLE_LABEL: Record<UserRole, string> = {
  platform_admin: 'Administrador da plataforma',
  admin: 'Administrador',
  corretor: 'Corretor',
  assistente: 'Assistente',
}

export const TENANT_STATUSES = ['trial', 'active', 'suspended'] as const
export type TenantStatus = (typeof TENANT_STATUSES)[number]
export const TENANT_STATUS_LABEL: Record<TenantStatus, string> = {
  trial: 'Teste',
  active: 'Ativa',
  suspended: 'Suspensa',
}

export const idSchema = z.string().uuid()
export const emailSchema = z.string().trim().toLowerCase().email().max(200)

export const loginInputSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Informe a senha'),
  tenantSlug: z.string().trim().min(1).max(80).optional(),
})
export type LoginInput = z.infer<typeof loginInputSchema>

export const loginTenantsSchema = z.array(z.object({ name: z.string(), slug: z.string() }))
export type LoginTenant = z.infer<typeof loginTenantsSchema>[number]

export const setupInputSchema = z.object({
  tenantName: z.string().trim().min(2).max(160),
  adminName: z.string().trim().min(2).max(160),
  adminEmail: emailSchema,
  password: z.string().min(8, 'A senha precisa ter ao menos 8 caracteres').max(200),
})
export type SetupInput = z.infer<typeof setupInputSchema>

export const planInputSchema = z.object({
  name: z.string().trim().min(2).max(120),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use letras minúsculas, números e hífens')
    .max(80),
  maxUsers: z.number().int().positive().nullable().optional(),
  priceCents: z.number().int().min(0),
  active: z.boolean().default(true),
})
export type PlanInput = z.infer<typeof planInputSchema>
export interface Plan extends PlanInput {
  id: string
  maxUsers: number | null
  createdAt: string
  updatedAt: string
}

export const tenantInputSchema = z.object({
  name: z.string().trim().min(2).max(160),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use letras minúsculas, números e hífens')
    .max(80)
    .optional(),
  status: z.enum(TENANT_STATUSES).default('trial'),
  planId: idSchema.nullable().optional(),
})
export type TenantInput = z.infer<typeof tenantInputSchema>
export interface Tenant {
  id: string
  name: string
  slug: string
  status: TenantStatus
  planId: string | null
  planName?: string | null
  createdAt: string
  updatedAt: string
}

export const userInputSchema = z.object({
  tenantId: idSchema.nullable().optional(),
  name: z.string().trim().min(2).max(160),
  email: emailSchema,
  role: z.enum(USER_ROLES),
  password: z.string().min(8, 'A senha precisa ter ao menos 8 caracteres').max(200).optional(),
  active: z.boolean().default(true),
})
export type UserInput = z.infer<typeof userInputSchema>

export interface UserPublic {
  id: string
  tenantId: string | null
  tenantName?: string | null
  name: string
  email: string
  role: UserRole
  active: boolean
  createdAt: string
  updatedAt: string
}

export interface AuditLog {
  id: string
  tenantId: string | null
  userId: string | null
  userName?: string | null
  action: string
  entity: string
  entityId: string | null
  createdAt: string
}

export interface Summary {
  users: number
  tenants?: number
  plans?: number
  tenantName?: string | null
  planName?: string | null
  maxUsers?: number | null
}
