<script setup lang="ts">
import { RouterLink } from 'vue-router'
import EmptyState from '@/components/EmptyState.vue'
import PageHeader from '@/components/layout/PageHeader.vue'
</script>

<template>
  <PageHeader title="Página não encontrada" />
  <div class="card">
    <EmptyState
      title="Esta página não existe"
      description="Confira o endereço ou volte para o painel."
    />
    <div class="card-body text-center">
      <RouterLink class="btn btn-primary" to="/">Voltar ao painel</RouterLink>
    </div>
  </div>
</template>
