// Indicador de etapas dos formulários multi-etapas: abas de texto simples
// (padrão Jorge). Etapas já alcançadas são clicáveis; futuras, não.
// No mobile, mostra "Passo X de N" + barra de progresso.
<script setup lang="ts">
import { IconCheck } from '@tabler/icons-vue'

export interface StepperStep {
  id: string
  title: string
  hint?: string
}

const props = defineProps<{
  steps: StepperStep[]
  current: number
  /** Maior índice de etapa alcançado (navegação liberada até ele). */
  maxReached: number
}>()
const emit = defineEmits<{ (e: 'go', index: number): void }>()

function go(index: number): void {
  if (index <= props.maxReached && index !== props.current) emit('go', index)
}
</script>

<template>
  <div>
    <!-- Mobile: compacto -->
    <div class="d-sm-none">
      <p class="fw-medium mb-1">
        Passo {{ current + 1 }} de {{ steps.length }} — {{ steps[current]?.title }}
      </p>
      <p v-if="steps[current]?.hint" class="text-muted small mb-2">{{ steps[current]?.hint }}</p>
      <div class="progress">
        <div
          class="progress-bar"
          :style="{ width: `${((current + 1) / steps.length) * 100}%` }"
        />
      </div>
    </div>

    <!-- Desktop: abas de texto -->
    <ol class="step-tabs d-none d-sm-flex">
      <li v-for="(step, i) in steps" :key="step.id" :class="{ 'done-line': i < current }">
        <button
          type="button"
          class="step-tab"
          :class="{
            current: i === current,
            done: i < current || (i < maxReached && i !== current),
          }"
          :disabled="i > maxReached"
          @click="go(i)"
        >
          <span class="step-num">
            <IconCheck v-if="i < current || (i < maxReached && i !== current)" />
            <template v-else>{{ i + 1 }}</template>
          </span>
          {{ step.title }}
        </button>
      </li>
    </ol>
  </div>
</template>
