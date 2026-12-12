// Marca do produto: ícone de prédio em bloco azul em degradê + nome.
// Usada no login, no primeiro acesso e no topo da sidebar.
<script setup lang="ts">
import { IconBuildingSkyscraper } from '@tabler/icons-vue'

withDefaults(
  defineProps<{
    /** Mostra o nome ao lado do ícone. */
    wordmark?: boolean
    /** Ícone maior (tela de login). */
    large?: boolean
    /** Texto sob o nome (ex.: 'Gestão imobiliária'). */
    tagline?: string
  }>(),
  { wordmark: true, large: false, tagline: undefined },
)
</script>

<template>
  <span class="d-inline-flex align-items-center gap-3">
    <span class="brand-mark" :class="{ lg: large }"><IconBuildingSkyscraper /></span>
    <span v-if="wordmark" class="brand-wordmark">
      <span class="brand-name">CRM Imobiliário</span>
      <span v-if="tagline" class="brand-tagline">{{ tagline }}</span>
    </span>
  </span>
</template>
