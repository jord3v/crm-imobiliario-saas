// Estado vazio amigável (padrão Tabler `.empty`): nada inventado, só o
// convite para cadastrar o primeiro registro.
<script setup lang="ts">
import { IconInbox } from '@tabler/icons-vue'

defineProps<{
  title: string
  description?: string
  actionLabel?: string
}>()
const emit = defineEmits<{ (e: 'action'): void }>()
</script>

<template>
  <div class="empty">
    <div class="empty-img">
      <IconInbox style="width: 3rem; height: 3rem" class="text-muted" />
    </div>
    <p class="empty-title">{{ title }}</p>
    <p v-if="description" class="empty-subtitle text-secondary">{{ description }}</p>
    <div v-if="actionLabel" class="empty-action">
      <button class="btn btn-primary" type="button" @click="emit('action')">
        {{ actionLabel }}
      </button>
    </div>
  </div>
</template>
