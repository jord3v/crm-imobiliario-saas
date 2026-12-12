// Toasts de confirmação no rodapé da tela, nomeando o que foi feito
// (padrão Jorge). Some sozinho após ~4s; erro fica um pouco mais.
import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface ToastItem {
  id: number
  message: string
  kind: 'success' | 'error' | 'info'
}

let nextId = 1

export const useToastStore = defineStore('toast', () => {
  const items = ref<ToastItem[]>([])

  function push(message: string, kind: ToastItem['kind'] = 'success', timeoutMs?: number): void {
    const id = nextId++
    items.value.push({ id, message, kind })
    window.setTimeout(() => dismiss(id), timeoutMs ?? (kind === 'error' ? 6000 : 4000))
  }

  function success(message: string): void {
    push(message, 'success')
  }

  function error(message: string): void {
    push(message, 'error')
  }

  function info(message: string): void {
    push(message, 'info')
  }

  function dismiss(id: number): void {
    items.value = items.value.filter((t) => t.id !== id)
  }

  return { items, push, success, error, info, dismiss }
})
