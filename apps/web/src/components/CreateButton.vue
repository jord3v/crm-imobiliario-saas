// Botão único de criar registro: btn btn-primary, só texto, mesmo tamanho
// em todas as páginas, rótulo com gênero certo ("Novo usuário",
// "Nova imobiliária", "Novo plano").
<script setup lang="ts">
import { RouterLink } from 'vue-router'

defineProps<{ label: string; to: string }>()
</script>

<template>
  <RouterLink class="btn btn-primary" :to="to">{{ label }}</RouterLink>
</template>
