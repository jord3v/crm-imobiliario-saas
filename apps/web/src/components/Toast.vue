// Toasts de confirmação no rodapé da tela (padrão Jorge): nomeiam o que
// foi feito e somem sozinhos após ~4s.
<script setup lang="ts">
import { IconAlertTriangle, IconCheck, IconInfoCircle } from '@tabler/icons-vue'
import { useToastStore } from '@/stores/toast'

const toast = useToastStore()
</script>

<template>
  <div class="toast-stack" aria-live="polite">
    <div
      v-for="item in toast.items"
      :key="item.id"
      class="alert alert-dismissible"
      :class="{
        'alert-success': item.kind === 'success',
        'alert-danger': item.kind === 'error',
        'alert-info': item.kind === 'info',
      }"
      role="alert"
    >
      <div class="d-flex">
        <div>
          <IconCheck v-if="item.kind === 'success'" class="alert-icon" />
          <IconAlertTriangle v-else-if="item.kind === 'error'" class="alert-icon" />
          <IconInfoCircle v-else class="alert-icon" />
        </div>
        <div>{{ item.message }}</div>
      </div>
      <button class="btn-close" type="button" aria-label="Fechar" @click="toast.dismiss(item.id)" />
    </div>
  </div>
</template>
