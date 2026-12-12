// Cabeçalho de página (padrão Tabler): título, subtítulo e ações à direita.
<script setup lang="ts">
defineProps<{
  title: string
  subtitle?: string
}>()
</script>

<template>
  <div class="page-header d-print-none">
    <div class="row align-items-center">
      <div class="col">
        <h2 class="page-title">{{ title }}</h2>
        <div v-if="subtitle" class="text-secondary mt-1">{{ subtitle }}</div>
      </div>
      <div class="col-auto ms-auto d-print-none">
        <div class="btn-list">
          <slot name="actions" />
        </div>
      </div>
    </div>
  </div>
</template>
