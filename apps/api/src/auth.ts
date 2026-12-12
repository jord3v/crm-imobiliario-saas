// ---------------------------------------------------------------------------
// Authentication — PBKDF2 (WebCrypto) + JWT HS256 (hono/jwt), adaptado do CRM Imobiliário
// (saas-imobiliárias/apps/api/src/auth.ts). Roda no Cloudflare Workers: nada
// de bcrypt/Node aqui. O segredo JWT vem de c.env.JWT_SECRET (Worker secret).
// Sem ele o login responde 500 — nunca há fallback fixo em produção.
// O hash fica em users.password_hash no formato `pbkdf2$100000$<salt>$<hash>`;
// users.salt guarda o mesmo salt (base64) por conveniência do schema.
// O hash/salt NUNCA sai da API.
// ---------------------------------------------------------------------------

import { sign } from 'hono/jwt'
import { LOCKOUT_MINUTES, MAX_FAILED_ATTEMPTS, type UserRole } from '@crm/shared'

export { LOCKOUT_MINUTES, MAX_FAILED_ATTEMPTS }

const ITERATIONS = 100_000
const SALT_SIZE = 16
const KEY_SIZE = 32

function toBase64(bytes: Uint8Array): string {
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

function fromBase64(s: string): Uint8Array {
  const bin = atob(s)
  const out = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i)
  return out
}

/** Hash no formato `pbkdf2$100000$<salt b64>$<hash b64>`. */
export async function hashPassword(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_SIZE))
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ])
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations: ITERATIONS, hash: 'SHA-256' },
    key,
    KEY_SIZE * 8,
  )
  return `pbkdf2$${ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(bits))}`
}

/** Extrai o salt (base64) de um hash no formato acima — para users.salt. */
export function saltFromHash(storedHash: string): string {
  const parts = storedHash.split('$')
  return parts.length === 4 ? parts[2] : ''
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false
  let diff = 0
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i]
  return diff === 0
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const parts = storedHash.split('$')
    if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false
    const iterations = Number(parts[1])
    const salt = fromBase64(parts[2])
    const expected = fromBase64(parts[3])
    if (!Number.isFinite(iterations) || iterations <= 0) return false
    const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
      'deriveBits',
    ])
    const bits = await crypto.subtle.deriveBits(
      { name: 'PBKDF2', salt: salt.buffer as ArrayBuffer, iterations, hash: 'SHA-256' },
      key,
      expected.length * 8,
    )
    return constantTimeEqual(new Uint8Array(bits), expected)
  } catch {
    return false
  }
}

/**
 * Hash PBKDF2 de uma senha que nunca é usada por uma conta real. O login
 * verifica contra ele quando o e-mail não existe, para que um e-mail errado
 * custe o mesmo tempo que uma senha errada (sem oráculo de tempo revelando
 * se a conta existe). O resultado é sempre descartado.
 */
const DUMMY_HASH = 'pbkdf2$100000$+fwGT8jlSv98h6Ai/vz49g==$Fql/HtQArnMVkDmTEjRRliMGlTLewwg/lBEwPdVyjVg='

/** Verifica contra `storedHash`, ou contra o hash dummy quando null. */
export async function verifyPasswordOrDummy(password: string, storedHash: string | null): Promise<boolean> {
  return verifyPassword(password, storedHash ?? DUMMY_HASH)
}

/** Expiração do JWT em segundos (8h). */
export function tokenExpiry(): number {
  return Math.floor(Date.now() / 1000) + 8 * 60 * 60
}

export type TokenPayloadInput = {
  sub: string
  tenantId: string | null
  name: string
  email: string
  role: UserRole
}

/** Assina o JWT HS256 (8h). Payload mínimo, sem dado sensível. */
export async function signToken(secret: string, payload: TokenPayloadInput): Promise<string> {
  return sign({ ...payload, exp: tokenExpiry() }, secret, 'HS256')
}
