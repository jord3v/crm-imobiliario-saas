// Utilidades dos formulários: limpeza de valores vazios (para o Zod
// tratar como ausente) e conversão reais <-> centavos.
import { reactive, watch } from 'vue'
import type { z } from 'zod'

export function cleanValues(values: Record<string, unknown>): Record<string, unknown> {
  const out: Record<string, unknown> = {}
  for (const [k, v] of Object.entries(values)) {
    if (v === '' || v === null || v === undefined) continue
    out[k] = v
  }
  return out
}

/** '19,90' | '19.90' | 19.9 -> 1990 (centavos). */
export function moneyToCents(value: string | number | undefined | null): number | undefined {
  if (value === '' || value === null || value === undefined) return undefined
  const n = typeof value === 'number' ? value : Number(String(value).replace(',', '.'))
  if (!Number.isFinite(n)) return undefined
  return Math.round(n * 100)
}

/** 1990 -> '19.90'. */
export function centsToReais(cents: number | null | undefined): string {
  if (cents === null || cents === undefined) return ''
  return String(cents / 100)
}

/** Mensagem genérica quando a validação falha mas nenhum campo do
 * formulário corresponde ao problema — nunca deixar o formulário
 * parado em silêncio. */
export const VALIDATION_FALLBACK_MESSAGE =
  'Não foi possível validar os dados. Verifique os campos e tente novamente.'

/** Devolve a mensagem do primeiro problema do Zod cuja chave não está
 * entre as chaves mapeadas (campos visíveis do formulário), ou null. */
export function unmappedIssueMessage(issues: z.ZodIssue[], mappedKeys: Set<string>): string | null {
  for (const issue of issues) {
    const rawKey = String(issue.path[0] ?? '')
    if (rawKey && !mappedKeys.has(rawKey)) return issue.message
  }
  return null
}
export function scrollToFormError(): void {
  requestAnimationFrame(() => {
    document.querySelector('.alert-danger')?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
}

// ------------------------------------------------------------------
// Validação padronizada por campo (erro sob o campo, em português).
// O mapa `errors` guarda chave do campo -> mensagem do Zod. A mensagem
// genérica no topo do formulário fica só para erros que não são de um
// campo (falha de API ou de carregamento), nunca para validação.
// ------------------------------------------------------------------

/** Mapa reativo campo -> mensagem de erro do Zod. */
export function createFieldErrors(): Record<string, string> {
  return reactive<Record<string, string>>({})
}

/** Aplica os problemas do Zod no mapa de erros: só a PRIMEIRA mensagem
 * por campo (issue.path[0]); quando `allowed` é dado, só as chaves dele.
 * `keyMap` traduz a chave do schema para o id do input no formulário
 * (ex.: amountCents -> amount). Devolve a chave do primeiro campo
 * inválido (na ordem dos issues), já traduzida, ou null. */
export function applyIssues(
  errors: Record<string, string>,
  issues: z.ZodIssue[],
  allowed?: Set<string>,
  keyMap?: Record<string, string>,
): string | null {
  let first: string | null = null
  for (const issue of issues) {
    const rawKey = String(issue.path[0] ?? '')
    if (!rawKey) continue
    if (allowed && !allowed.has(rawKey)) continue
    const key = keyMap?.[rawKey] ?? rawKey
    if (!errors[key]) errors[key] = issue.message
    if (first === null) first = key
  }
  return first
}

/** Apaga os erros das chaves dadas, ou todos quando omitido. */
export function clearFieldErrors(errors: Record<string, string>, keys?: string[]): void {
  if (keys) {
    for (const key of keys) delete errors[key]
    return
  }
  for (const key of Object.keys(errors)) delete errors[key]
}

/** Observa o formulário e, quando o valor de um campo muda, apaga SÓ o
 * erro daquele campo (os demais continuam visíveis). Compara com um
 * retrato raso dos valores primitivos, para não limpar tudo a cada
 * edição. `extraClears` apaga erros extras quando uma chave muda
 * (ex.: { password: ['passwordConfirm'] }). */
export function watchFieldErrors(
  errors: Record<string, string>,
  form: Record<string, unknown>,
  extraClears?: Record<string, string[]>,
): void {
  const snapshot = new Map<string, unknown>()
  for (const [key, value] of Object.entries(form)) snapshot.set(key, value)
  watch(
    form,
    () => {
      for (const [key, value] of Object.entries(form)) {
        if (snapshot.get(key) !== value) {
          snapshot.set(key, value)
          delete errors[key]
          for (const extra of extraClears?.[key] ?? []) delete errors[extra]
        }
      }
    },
    { deep: true },
  )
}

/** Rola até o primeiro campo inválido e dá foco nele. Procura o elemento
 * pelo id (inputs/selects/textareas) ou pelo atributo data-field
 * (grupos de OptionCard, com tabindex="-1" no wrapper). */
export function focusFirstInvalid(key: string | null): void {
  if (!key) return
  requestAnimationFrame(() => {
    const el = document.getElementById(key) ?? document.querySelector(`[data-field="${key}"]`)
    if (!el) return
    ;(el as HTMLElement).scrollIntoView({ behavior: 'smooth', block: 'center' })
    ;(el as HTMLElement).focus({ preventScroll: true })
  })
}
