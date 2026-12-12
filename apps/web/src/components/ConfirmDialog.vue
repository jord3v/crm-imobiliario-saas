// Diálogo de confirmação dentro do app (nunca window.confirm).
//
// Motivo: window.confirm() é dispensado automaticamente sem exibir nada em
// navegadores headless/automatizados e em alguns webviews — o clique em
// "Excluir" parecia não fazer nada. Este modal funciona em qualquer
// navegador, inclusive no celular.
<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'

const props = withDefaults(
  defineProps<{
    open: boolean
    title: string
    message: string
    confirmLabel?: string
    cancelLabel?: string
  }>(),
  { confirmLabel: 'Excluir', cancelLabel: 'Cancelar' },
)

const emit = defineEmits<{
  (e: 'confirm'): void
  (e: 'cancel'): void
}>()

function onKeydown(e: KeyboardEvent): void {
  if (e.key === 'Escape') emit('cancel')
}

onMounted(() => window.addEventListener('keydown', onKeydown))
onUnmounted(() => window.removeEventListener('keydown', onKeydown))
</script>

<template>
  <div v-if="open" class="modal modal-blur fade show" tabindex="-1" role="dialog" aria-modal="true" style="display: block">
    <div class="modal-dialog modal-sm modal-dialog-centered" role="document">
      <div class="modal-content">
        <div class="modal-header">
          <h5 class="modal-title">{{ title }}</h5>
          <button type="button" class="btn-close" aria-label="Fechar" @click="emit('cancel')" />
        </div>
        <div class="modal-body">
          <p class="mb-0">{{ message }}</p>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-outline" @click="emit('cancel')">{{ cancelLabel }}</button>
          <button type="button" class="btn btn-danger" @click="emit('confirm')">{{ confirmLabel }}</button>
        </div>
      </div>
    </div>
  </div>
  <div v-if="open" class="modal-backdrop fade show" @click="emit('cancel')" />
</template>
