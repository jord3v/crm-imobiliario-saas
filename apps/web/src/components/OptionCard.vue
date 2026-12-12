// Cartão de opção tocável com check (em vez de radio/pílula) — padrão Jorge.
<script setup lang="ts">
import { IconCheck } from '@tabler/icons-vue'
import { computed } from 'vue'

const props = defineProps<{
  modelValue: string | null | undefined
  value: string
  title: string
  description?: string
}>()
const emit = defineEmits<{ (e: 'update:modelValue', value: string): void }>()

const selected = computed(() => props.modelValue === props.value)
</script>

<template>
  <button
    type="button"
    class="option-card"
    :class="{ selected }"
    :aria-pressed="selected"
    @click="emit('update:modelValue', value)"
  >
    <span class="option-check"><IconCheck /></span>
    <span>
      <span class="option-title d-block">{{ title }}</span>
      <span v-if="description" class="option-desc d-block">{{ description }}</span>
    </span>
  </button>
</template>
