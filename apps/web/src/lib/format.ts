// Formatação pt-BR: dinheiro (centavos -> R$), datas e horas.

export function formatMoney(cents: number | null | undefined): string {
  if (cents === null || cents === undefined || Number.isNaN(cents)) return '—'
  return (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/** '2026-12-09' -> '09/12/2026'. */
export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  const d = value.slice(0, 10)
  const m = d.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  if (m) return `${m[3]}/${m[2]}/${m[1]}`
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return value
  return parsed.toLocaleDateString('pt-BR')
}

/** ISO datetime -> '09/12/2026 14:30'. */
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return '—'
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return formatDate(value)
  return parsed.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** '14:30' -> '14:30'. */
export function formatTime(value: string | null | undefined): string {
  return value ? value.slice(0, 5) : '—'
}

/** '2026-12' -> 'dez/2026'. */
export function formatMonth(value: string | null | undefined): string {
  if (!value) return '—'
  const m = value.match(/^(\d{4})-(\d{2})$/)
  if (!m) return value
  const months = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez']
  return `${months[Number(m[2]) - 1]}/${m[1]}`
}

/** '2026-12-09' (ou hoje, se vazio) no formato de input type=date. */
export function todayISO(): string {
  const d = new Date()
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

export function currentMonth(): string {
  return todayISO().slice(0, 7)
}

/** Iniciais para o avatar: 'Jorge Miguel' -> 'JM'; 'Imobiliária Central' -> 'IC'. */
export function initials(name: string | null | undefined): string {
  const parts = (name ?? '').trim().split(/\s+/).filter(Boolean)
  if (!parts.length) return '?'
  const first = parts[0][0] ?? ''
  const last = parts.length > 1 ? (parts[parts.length - 1][0] ?? '') : ''
  return (first + last).toUpperCase()
}
