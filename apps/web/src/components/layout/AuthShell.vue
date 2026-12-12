// Casca das telas públicas (login e primeiro acesso): painel lateral
// azul-marinho sólido só com a marca e uma linha; formulário em cartão
// branco à direita. No celular o painel vira um cabeçalho compacto.
<script setup lang="ts">
import BrandMark from '@/components/BrandMark.vue'

defineProps<{
  title: string
  subtitle: string
}>()
</script>

<template>
  <div class="auth-shell">
    <section class="auth-brand">
      <BrandMark large tagline="Gestão imobiliária" />
      <p class="auth-brand-line">
        Usuários, planos e a operação da sua imobiliária em um só lugar.
      </p>
    </section>

    <main class="auth-panel">
      <div class="auth-form-wrap">
        <h2 class="auth-title">{{ title }}</h2>
        <p class="auth-subtitle">{{ subtitle }}</p>
        <slot />
      </div>
    </main>
  </div>
</template>
